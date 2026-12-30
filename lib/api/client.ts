const TUNNEL_URL = "https://api.uhc-ap.me/api";

export function getApiBaseUrl(): string {
  const envUrl = (process.env.NEXT_PUBLIC_API_URL || "").trim();

  if (envUrl && !envUrl.includes("trycloudflare.com")) {
    return envUrl.replace(/[\r\n]+/g, "").replace(/\/+$/, "");
  }

  return TUNNEL_URL;
}

export function getBackendBaseUrl(): string {
  return getApiBaseUrl().replace(/\/api\/?$/, "");
}

/** Read a cookie value by name from document.cookie */
function getCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const cookies = document.cookie.split(";");
  for (const cookie of cookies) {
    const trimmed = cookie.trim();
    if (trimmed.startsWith(`${name}=`)) {
      return decodeURIComponent(trimmed.substring(name.length + 1));
    }
  }
  return undefined;
}

export class ApiError extends Error {
  status: number;
  data: any;

  constructor(message: string, status: number, data?: any) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

/**
 * Pull a safe, user-facing message out of an unknown catch value.
 *
 * Several places in the app caught errors as `catch (err: any)` and read
 * `err?.message` off them — that bypasses TypeScript entirely, since a
 * `catch` binding's real type is `unknown`. This gives the same result
 * (an ApiError's or any Error's `.message`, falling back otherwise)
 * without the `any`.
 */
export function getErrorMessage(error: unknown, fallback = "Something went wrong."): string {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
}

export async function apiClient<T = any>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { params, headers, ...customConfig } = options;

  const baseUrl = getApiBaseUrl();
  let url = endpoint.startsWith("http")
    ? endpoint
    : `${baseUrl}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;

  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value));
      }
    });
    const queryString = searchParams.toString();
    if (queryString) {
      url += (url.includes("?") ? "&" : "?") + queryString;
    }
  }

  const defaultHeaders: Record<string, string> = {
    Accept: "application/json",
  };

  if (!(customConfig.body instanceof FormData)) {
    defaultHeaders["Content-Type"] = "application/json";
  }

  // Attach Sanctum Bearer token for cross-domain / mobile authentication
  let authToken: string | null = null;
  if (typeof window !== "undefined") {
    authToken = localStorage.getItem("uhc_auth_token");
    if (authToken) {
      defaultHeaders["Authorization"] = `Bearer ${authToken}`;
    }
  }

  // Attach XSRF-TOKEN for cookie-based mutating requests (POST, PATCH, PUT, DELETE)
  // Skip CSRF cookie prefetch when Bearer token is present (Bearer tokens are stateless & immune to CSRF)
  const method = (options.method || "GET").toUpperCase();
  if (!authToken && method !== "GET" && method !== "HEAD") {
    let xsrfToken = getCookie("XSRF-TOKEN");
    if (!xsrfToken && typeof window !== "undefined") {
      try {
        const backendBase = getBackendBaseUrl();
        await fetch(`${backendBase}/sanctum/csrf-cookie`, {
          credentials: "include",
        });
        xsrfToken = getCookie("XSRF-TOKEN");
      } catch {
        // Continue anyway; credentials may still carry session
      }
    }
    if (xsrfToken) {
      defaultHeaders["X-XSRF-TOKEN"] = xsrfToken;
    }
  }

  const config: RequestInit = {
    method,
    headers: {
      ...defaultHeaders,
      ...headers,
    },
    // When a Bearer token is present, omit cross-origin cookies to avoid mobile/Safari third-party cookie blocks.
    // Only send cookies when relying on session-based Sanctum authentication.
    credentials: customConfig.credentials ?? (authToken ? "same-origin" : "include"),
    signal: customConfig.signal ?? AbortSignal.timeout(12000),
    ...customConfig,
  };

  let response: Response;
  try {
    response = await fetch(url, config);
  } catch (networkError) {
    // Retry once on transient network hiccup with a shorter timeout
    try {
      response = await fetch(url, {
        ...config,
        signal: customConfig.signal ?? AbortSignal.timeout(8000),
      });
    } catch {
      // Network-level failure: server offline, tunnel down, DNS unreachable, CORS blocked
      const isOffline = typeof navigator !== "undefined" && !navigator.onLine;
      const friendlyMessage = isOffline
        ? "You appear to be offline. Please check your internet connection and try again."
        : "Could not connect to the server. Please check your connection or try again in a moment.";
      throw new ApiError(friendlyMessage, 0, { originalError: String(networkError) });
    }
  }

  if (response.status === 204) {
    return {} as T;
  }

  let data: any;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== "undefined") {
      try {
        localStorage.removeItem("uhc_logged_in");
        localStorage.removeItem("uhc_auth_token");
        // Also clear the mirrored cookie middleware.ts reads — this used to
        // only clear localStorage here, leaving the cookie behind whenever
        // this lowest-level 401 handler fired instead of a component-level
        // one, which left the app in a split logged-out-but-not-really state.
        document.cookie = "uhc_auth_token=; path=/; max-age=0; SameSite=Lax";
        if (
          !window.location.pathname.startsWith("/login") &&
          !window.location.pathname.startsWith("/register")
        ) {
          window.location.href = "/login";
        }
      } catch {}
    }
    // Laravel validation failures (422) typically omit `message` and return
    // `{ errors: { field: ["message"] } }` instead — flatten that into a
    // readable sentence rather than falling through to a generic message.
    const validationMessage =
      data?.errors && typeof data.errors === "object"
        ? Object.values(data.errors).flat().join(" ")
        : undefined;

    const errorMessage =
      data?.message ||
      data?.error ||
      validationMessage ||
      `Request failed with status ${response.status}`;
    throw new ApiError(errorMessage, response.status, data);
  }

  return data as T;
}

export const api = {
  get: <T = any>(endpoint: string, options?: RequestOptions) =>
    apiClient<T>(endpoint, { ...options, method: "GET" }),

  post: <T = any>(endpoint: string, body?: any, options?: RequestOptions) =>
    apiClient<T>(endpoint, {
      ...options,
      method: "POST",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  patch: <T = any>(endpoint: string, body?: any, options?: RequestOptions) =>
    apiClient<T>(endpoint, {
      ...options,
      method: "PATCH",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  put: <T = any>(endpoint: string, body?: any, options?: RequestOptions) =>
    apiClient<T>(endpoint, {
      ...options,
      method: "PUT",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  delete: <T = any>(endpoint: string, options?: RequestOptions) =>
    apiClient<T>(endpoint, { ...options, method: "DELETE" }),
};
