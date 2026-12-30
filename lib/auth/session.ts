"use client";

const TOKEN_KEY = "uhc_auth_token";
const LOGGED_IN_KEY = "uhc_logged_in";

/**
 * Sets (or clears) the session in both places the app reads it from:
 * localStorage (used by lib/api/client.ts for the Authorization header) and
 * a same-named cookie (used by middleware.ts, which runs server-side and
 * has no access to localStorage at all).
 *
 * This used to be hand-rolled at 4+ call sites (login, signup, biometrics,
 * and 4 separate logout/401 cleanup spots in app-shell.tsx) — all slightly
 * different, and all setting the cookie with `; Secure`, which browsers
 * silently refuse to set over plain http. That meant the cookie middleware
 * depends on worked in production (real HTTPS) but never got set at all in
 * local dev (http://localhost), making auth look "flaky" depending on which
 * environment you were testing in. This checks the actual page protocol and
 * only adds `Secure` when it's genuinely HTTPS.
 */
export function setAuthToken(token: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOGGED_IN_KEY, "true");
  localStorage.setItem(TOKEN_KEY, token);
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${TOKEN_KEY}=${token}; path=/; max-age=31536000; SameSite=Lax${secure}`;
}

export function clearAuthToken(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(LOGGED_IN_KEY);
  localStorage.removeItem(TOKEN_KEY);
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${TOKEN_KEY}=; path=/; max-age=0; SameSite=Lax${secure}`;
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}
