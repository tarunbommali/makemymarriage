"use client";

import { useCallback, useEffect, useRef } from "react";

export function useSessionRecheck(onSession: (userId: string | null) => void, enabled = true) {
  const request = useRef<AbortController | null>(null);

  const recheck = useCallback(async () => {
    if (!enabled || request.current) return;

    const controller = new AbortController();
    request.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 10_000);
    try {
      const response = await fetch("/api/auth/me", { cache: "no-store", signal: controller.signal });
      if (controller.signal.aborted) return;
      if (response.status === 401) {
        onSession(null);
      } else if (response.ok) {
        const { data } = await response.json();
        if (!controller.signal.aborted && typeof data?.user?.id === "string") onSession(data.user.id);
      }
    } catch {
      // A network or server failure leaves the current session state intact.
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) request.current = null;
    }
  }, [enabled, onSession]);

  useEffect(() => {
    if (!enabled) return;

    function recheckVisibleTab() {
      if (document.visibilityState === "visible") void recheck();
    }

    function recheckRestoredTab(event: PageTransitionEvent) {
      if (event.persisted) recheckVisibleTab();
    }

    window.addEventListener("focus", recheckVisibleTab);
    document.addEventListener("visibilitychange", recheckVisibleTab);
    window.addEventListener("pageshow", recheckRestoredTab);
    return () => {
      window.removeEventListener("focus", recheckVisibleTab);
      document.removeEventListener("visibilitychange", recheckVisibleTab);
      window.removeEventListener("pageshow", recheckRestoredTab);
      request.current?.abort();
      request.current = null;
    };
  }, [enabled, recheck]);

  return recheck;
}

export function SessionRecheck({ userId }: { userId: string }) {
  const onSession = useCallback((activeUserId: string | null) => {
    if (activeUserId !== userId) window.location.replace(activeUserId ? "/welcome" : "/login");
  }, [userId]);

  useSessionRecheck(onSession);
  return null;
}
