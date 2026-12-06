"use client";

import { useCallback, useEffect, useState } from "react";

export const COOLDOWN_MS = 30_000;

export function useCooldown(key: string) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const refresh = () => {
      const until = Number(localStorage.getItem(key) || "0");
      setSeconds(Math.max(0, Math.ceil((until - Date.now()) / 1000)));
    };
    refresh();
    const timer = window.setInterval(refresh, 250);
    window.addEventListener("storage", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("storage", refresh); };
  }, [key]);
  const start = useCallback((duration = 30) => {
    const safe = Math.max(1, Math.ceil(duration));
    localStorage.setItem(key, String(Date.now() + safe * 1000));
    setSeconds(safe);
  }, [key]);
  return { seconds, start };
}

export async function postAuth(path: string, body: Record<string, unknown> = {}) {
  const response = await fetch("/api/auth/" + path, {
    method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) return {
    error: { code: result.code || result.error?.code, status: response.status },
    retryAfter: Number(response.headers.get("X-Retry-After") || "30"),
  };
  return { error: null, retryAfter: 30 };
}
