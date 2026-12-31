import { NextRequest, NextResponse } from "next/server";
import { getApiBaseUrl } from "@/lib/api/client";

/**
 * This route previously had a hardcoded Gemini API key, base64-"encoded" in
 * the source specifically to dodge GitHub's push-protection secret scanner
 * (that was the literal comment left here). That's not obfuscation — it's
 * trivially reversible, and base64-wrapping a secret for exactly this reason
 * is a known pattern that credential-scraping bots specifically look for.
 * That key should be treated as compromised and rotated in Google AI Studio;
 * this route now requires GEMINI_API_KEY as a real environment variable with
 * no fallback, so there's nothing left to leak from source again.
 *
 * This route also had no authentication check at all — anyone who found
 * `/api/chat` could call it, unauthenticated, and spend this project's
 * Gemini quota. It now requires the caller to be a logged-in UHC Care user,
 * verified by forwarding their token to the backend. Using /dashboard for
 * that check works today because every other part of the app already
 * depends on it enforcing auth correctly, but it's a heavier call than
 * necessary just to answer "is this a valid session?" — if/when the
 * Laravel backend adds a lightweight endpoint for that (e.g. /api/user),
 * swap this to call that instead.
 */
async function verifySession(req: NextRequest): Promise<"ok" | "unauthorized" | "unreachable"> {
  const authHeader = req.headers.get("authorization");
  const cookieHeader = req.headers.get("cookie");
  const cookieToken = req.cookies.get("uhc_auth_token")?.value;

  const effectiveAuth =
    authHeader ||
    (cookieToken && cookieToken.trim() !== "" && cookieToken !== "undefined"
      ? `Bearer ${cookieToken}`
      : null);

  if (!effectiveAuth && !cookieHeader) return "unauthorized";

  try {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (effectiveAuth) {
      // Bearer token auth is stateless — do not forward browser cookies (matches lib/api/client.ts)
      headers.Authorization = effectiveAuth;
    } else if (cookieHeader) {
      headers.Cookie = cookieHeader;
    }

    let res = await fetch(`${getApiBaseUrl()}/auth/user`, {
      headers,
      signal: AbortSignal.timeout(5000),
    });

    // Fallback to /dashboard if /auth/user is unavailable
    if (res.status === 404) {
      res = await fetch(`${getApiBaseUrl()}/dashboard`, {
        headers,
        signal: AbortSignal.timeout(5000),
      });
    }

    if (res.ok) return "ok";
    if (res.status === 401 || res.status === 403) return "unauthorized";
    return "unreachable";
  } catch {
    return "unreachable";
  }
}

const SYSTEM_INSTRUCTION = `You are "UHC Care AI", a warm, concise, and smart wellness & cycle companion for couples.

CRITICAL INSTRUCTIONS FOR EVERY RESPONSE:
1. BE CONCISE & STRUCTURED: Keep answers clear, direct, and easy to scan. Use short paragraphs and clean Markdown structure (like Claude/ChatGPT).
2. HEADINGS & LISTS:
   - Use clean ### headings when organizing 2+ sections (e.g. ### Best Foods).
   - Use clean bullet points (- ) or numbered lists (1. ) for actionable steps.
   - Use **bold** for key nutrients, foods, or takeaways.
3. WELLNESS BOUNDARY: Remain supportive, practical, and evidence-informed. For serious medical symptoms, briefly encourage consulting a doctor.`;

export async function POST(req: NextRequest) {
  try {
    const sessionStatus = await verifySession(req);
    if (sessionStatus === "unauthorized") {
      return NextResponse.json(
        { error: "You must be signed in to use the AI companion." },
        { status: 401 },
      );
    }
    if (sessionStatus === "unreachable") {
      return NextResponse.json(
        { error: "Could not verify your session with the server right now. Please try again." },
        { status: 503 },
      );
    }

    const { messages, userContext } = await req.json();

    const apiKey = (process.env.GEMINI_API_KEY || "").trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured on the server." },
        { status: 500 },
      );
    }

    // Build context-enhanced system prompt
    let contextHeader = SYSTEM_INSTRUCTION;
    if (userContext) {
      contextHeader += `\n\nCurrent User Context:\n- Active Phase: ${userContext.phase || "Not specified"}\n- Cycle Day: ${userContext.cycleDay || "Unknown"}\n- Partner Name: ${userContext.partnerName || "Partner"}`;
    }

    // Transform chat messages to Gemini contents format
    const contents = (messages || [])
      .filter((m: { role: string; content: string }) => m && m.content)
      .map((m: { role: string; content: string }) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: String(m.content) }],
      }));

    if (contents.length === 0) {
      return NextResponse.json(
        { error: "No messages provided in request." },
        { status: 400 },
      );
    }

    // Ultra-reliable high-speed models in order of stability and responsiveness
    const modelsToTry = [
      "gemini-2.5-flash-lite",
      "gemini-2.5-flash",
      "gemini-flash-lite-latest",
      "gemini-flash-latest",
    ];

    let lastError: unknown = null;
    let replyText = "";

    for (const model of modelsToTry) {
      try {
        // Pass key via both URL query and x-goog-api-key header for maximum reliability with 4.5s timeout
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            signal: AbortSignal.timeout(4500),
            body: JSON.stringify({
              systemInstruction: {
                parts: [{ text: contextHeader }],
              },
              contents,
              generationConfig: {
                temperature: 0.5,
                topP: 0.9,
                maxOutputTokens: 350,
              },
            }),
          },
        );

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          lastError = errData;
          continue;
        }

        const data = await response.json();
        replyText =
          data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";

        if (replyText) break;
      } catch (err) {
        lastError = err;
      }
    }

    if (!replyText) {
      const apiMsg =
        (lastError as { error?: { message?: string } } | null)?.error?.message ||
        "Could not get response from AI. Please check your GEMINI_API_KEY in Vercel.";
      return NextResponse.json(
        {
          error: apiMsg,
          details: lastError,
        },
        { status: 502 },
      );
    }

    return NextResponse.json({ reply: replyText });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    );
  }
}
