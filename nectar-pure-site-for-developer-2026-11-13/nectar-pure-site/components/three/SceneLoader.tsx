"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { shouldUse3D } from "@/lib/capabilities";
import { useScene } from "@/lib/pouch-store";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

/** Desktop only: how long to wait for the visitor to interact before loading 3D anyway. */
const IDLE_START_MS = 6000;
const INTERACTION_EVENTS = ["pointerdown", "pointermove", "touchstart", "wheel", "scroll", "keydown"] as const;

/**
 * Loads the 3D canvas only on capable devices, and only after the page has fully
 * loaded AND the visitor first interacts (touch, scroll, mouse move, key); on
 * desktop also after 6 s without interaction. The ~300 KB 3D engine therefore never
 * competes with the first paint, the hero image or the first tap. Until then (or
 * on weak devices) the static posters inside each <PouchAnchor> are the experience.
 */
export function SceneLoader() {
  const [load, setLoad] = useState(false);
  const [mobile, setMobile] = useState(false);
  const setMode = useScene((s) => s.setMode);

  useEffect(() => {
    const cap = shouldUse3D();
    document.documentElement.dataset.scene = cap.ok ? "loading" : `fallback:${cap.reason}`;
    if (!cap.ok) {
      setMode("fallback");
      return;
    }
    setMobile(cap.reason === "mobile");
    let idle = 0;
    let timer = 0;
    let fired = false;
    const removeTriggers = () => INTERACTION_EVENTS.forEach((e) => window.removeEventListener(e, go));
    function go() {
      if (fired) return;
      fired = true;
      removeTriggers();
      clearTimeout(timer);
      const ric = window.requestIdleCallback;
      idle = ric ? ric(() => setLoad(true), { timeout: 1200 }) : window.setTimeout(() => setLoad(true), 200);
    }
    const armed = () => {
      INTERACTION_EVENTS.forEach((e) => window.addEventListener(e, go, { once: true, passive: true }));
      // Preload 3D smoothly on mobile after initial paint so first touch/scroll doesn't hitch.
      timer = window.setTimeout(go, cap.reason === "mobile" ? 600 : IDLE_START_MS);
    };
    if (document.readyState === "complete") armed();
    else window.addEventListener("load", armed, { once: true });
    return () => {
      window.removeEventListener("load", armed);
      removeTriggers();
      clearTimeout(timer);
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else clearTimeout(idle);
      setMode("pending");
    };
  }, [setMode]);

  const onReady = useCallback(() => {
    document.documentElement.dataset.scene = "3d";
    setMode("3d");
  }, [setMode]);
  const onFail = useCallback(() => {
    document.documentElement.dataset.scene = "fallback:error";
    setMode("fallback");
    setLoad(false);
  }, [setMode]);

  if (!load) return null;
  return <Scene mobile={mobile} onReady={onReady} onFail={onFail} />;
}
