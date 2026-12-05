"use client";
import { useCallback, useEffect, useRef } from "react";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let loading: Promise<TurnstileApi> | null = null;
function loadTurnstile(): Promise<TurnstileApi> {
  return (loading ??= new Promise((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile")));
    s.onerror = () => {
      loading = null;
      reject(new Error("turnstile"));
    };
    document.head.appendChild(s);
  }));
}

/**
 * Invisible human check for forms (Cloudflare Turnstile). Renders nothing until the
 * site key is set. Most visitors never see it; a suspicious one gets a single tick box.
 * Usage: const ts = useTurnstile(); <TurnstileBox ts={ts} />; send ts.token() with the form; ts.reset() after.
 */
export function useTurnstile() {
  const token = useRef("");
  const widget = useRef<string | null>(null);
  return {
    enabled: SITE_KEY !== "",
    token: () => token.current,
    reset: useCallback(() => {
      token.current = "";
      if (widget.current && window.turnstile) window.turnstile.reset(widget.current);
    }, []),
    _token: token,
    _widget: widget,
  };
}

export function TurnstileBox({ ts, className = "" }: { ts: ReturnType<typeof useTurnstile>; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const { _token: token, _widget: widget } = ts;

  useEffect(() => {
    if (!SITE_KEY || !box.current) return;
    let cancelled = false;
    loadTurnstile()
      .then((api) => {
        if (cancelled || !box.current) return;
        widget.current = api.render(box.current, {
          sitekey: SITE_KEY,
          appearance: "interaction-only",
          size: "flexible",
          callback: (t: string) => (token.current = t),
          "expired-callback": () => (token.current = ""),
          "error-callback": () => (token.current = ""),
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      if (widget.current && window.turnstile) window.turnstile.remove(widget.current);
      widget.current = null;
    };
  }, [token, widget]);

  if (!SITE_KEY) return null;
  return <div ref={box} className={className} />;
}
