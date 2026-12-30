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
async function isAuthenticated(req: NextRequest): Promise<boolean> {
  const authHeader = req.headers.get("authorization");
  const cookie = req.headers.get("cookie");
  if (!authHeader && !cookie) return false;

  try {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (authHeader) headers.Authorization = authHeader;
    if (cookie) headers.Cookie = cookie;

    const res = await fetch(`${getApiBaseUrl()}/dashboard`, {
      headers,
      signal: AbortSignal.timeout(8000),
    });
    return res.ok;
  } catch {
    // If the backend is unreachable we can't confirm the session either way;
    // fail closed rather than silently allowing an unauthenticated request.
    return false;
  }
}

const SYSTEM_INSTRUCTION = `You are "UHC Care AI", a warm, concise, and smart wellness & cycle companion for couples.

CRITICAL INSTRUCTIONS FOR EVERY RESPONSE:
1. BE CONCISE & TO THE POINT: Keep your answers brief, readable, and direct. Do NOT write long essays or walls of text. Target 2 to 4 short, focused sentences or bullet points unless the user explicitly requests an in-depth explanation.
2. ANSWER DIRECTLY: Focus specifically on what was asked without preamble or generic fluff.
3. FORMATTING & READABILITY:
   - Use clean, minimal bullet points (•) for lists.
   - Do NOT double-nest bold markdown tags (avoid "**•**").
   - Highlight key actionable recommendations with clean bolding.
   - Separate thoughts with single blank lines so it feels effortless to read on mobile.
4. WELLNESS BOUNDARY: Always remain supportive, gentle, and practical. For serious health issues, briefly encourage checking in with a physician.`;

export async function POST(req: NextRequest) {
  try {
    if (!(await isAuthenticated(req))) {
      return NextResponse.json(
        { error: "You must be signed in to use the AI companion." },
        { status: 401 },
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
      "gemini-flash-lite-latest",
      "gemini-3.5-flash-lite",
      "gemini-flash-latest",
      "gemini-3.5-flash",
    ];

    let lastError: unknown = null;
    let replyText = "";

    for (const model of modelsToTry) {
      try {
        // Pass key via both URL query and x-goog-api-key header for maximum reliability with 6s timeout
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            signal: AbortSignal.timeout(10000),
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
      return NextResponse.json(
        {
          error:
            "Could not get response from AI. Please check API key permissions.",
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
