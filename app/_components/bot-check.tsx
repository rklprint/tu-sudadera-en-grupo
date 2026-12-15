"use client";
import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";
type Turnstile = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
  reset: (id: string) => void;
};
export function BotCheck({
  siteKey,
  onToken,
  resetKey = 0,
}: {
  siteKey: string;
  onToken: (token: string) => void;
  resetKey?: number;
}) {
  const root = useRef<HTMLDivElement>(null),
    id = useRef<string | null>(null),
    callback = useRef(onToken);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    callback.current = onToken;
  }, [onToken]);
  const api = useCallback(
    () => (window as Window & { turnstile?: Turnstile }).turnstile,
    [],
  );
  useEffect(() => {
    const turnstile = api();
    if (!ready || !turnstile || !root.current) return;
    id.current = turnstile.render(root.current, {
      sitekey: siteKey,
      action: "consultation",
      callback: (t: string) => callback.current(t),
      "expired-callback": () => callback.current(""),
      "error-callback": () => callback.current(""),
    });
    return () => {
      if (id.current) turnstile.remove(id.current);
      id.current = null;
    };
  }, [ready, siteKey, api]);
  useEffect(() => {
    if (resetKey && id.current) {
      api()?.reset(id.current);
      callback.current("");
    }
  }, [resetKey, api]);
  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setReady(true)}
      />
      <div ref={root} aria-label="Comprobación de seguridad" />
    </>
  );
}
