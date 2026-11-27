"use client";

import { useCallback, useEffect, useState } from "react";
import { authApi, type MeResponse } from "@/services/api";

export function useAuth() {
  const [data, setData] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authApi.me();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load session");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    await authApi.logout();
    setData({ user: null, appMode: data?.appMode ?? "demo" });
  }, [data?.appMode]);

  return {
    user: data?.user ?? null,
    workerProfile: data?.workerProfile ?? null,
    employerProfile: data?.employerProfile ?? null,
    appMode: data?.appMode ?? "demo",
    loading,
    error,
    refresh,
    logout,
  };
}
