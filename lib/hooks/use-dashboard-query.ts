"use client";

import * as React from "react";
import { useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { dashboardApi, type DashboardData } from "@/lib/api/dashboard";
import { ApiError } from "@/lib/api/client";
import { getAuthToken, clearAuthToken } from "@/lib/auth/session";

/**
 * The "Mandatory Authentication Guard" — check for a token on mount, gate
 * the dashboard query on having one, and redirect to /login both if there
 * was never a token and if the query later comes back 401 — used to be
 * copy-pasted identically into both `AppShell` and `DashboardShell` (word
 * for word, including the same `any`-typed 401 checks). Both now share this
 * hook instead, so the same fix only has to happen once in the future.
 */
export function useDashboardQuery(): UseQueryResult<DashboardData, Error> & {
  authChecked: boolean;
  authToken: string | null;
} {
  const queryClient = useQueryClient();
  const [authToken, setAuthToken] = React.useState<string | null>(null);
  const [authChecked, setAuthChecked] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const token = getAuthToken();
    if (!token || token.trim() === "" || token === "undefined" || token === "null") {
      clearAuthToken();
      window.location.replace("/login?session=expired");
    } else {
      setAuthToken(token);
      setAuthChecked(true);
    }
  }, []);

  const query = useQuery({
    queryKey: ["dashboard"],
    queryFn: dashboardApi.getDashboard,
    staleTime: 1000 * 60 * 2, // 2 minutes fresh cache for instant navigation
    gcTime: 1000 * 60 * 15,
    refetchOnWindowFocus: false,
    enabled: Boolean(authChecked && authToken),
    retry: (failureCount, error) => {
      if (error instanceof ApiError && error.status === 401) return false;
      return failureCount < 1;
    },
  });

  const isAuthError = query.error instanceof ApiError && query.error.status === 401;

  React.useEffect(() => {
    if (!isAuthError) return;
    if (typeof window !== "undefined") {
      clearAuthToken();
      window.location.replace("/login?session=expired");
    }
    queryClient.clear();
  }, [isAuthError, queryClient]);

  return { ...query, authChecked, authToken };
}
