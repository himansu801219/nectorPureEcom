"use client";

let settled: Promise<void> | null = null;

/**
 * Resolves once the page has fully loaded and the browser has a quiet moment
 * (or after 1.5 s at most). Code that only adds polish (scroll animations,
 * Framer Motion's engine, the custom cursor) waits for this, so on a budget
 * phone the first screen is drawn and usable before that code is downloaded.
 */
export const pageSettled = () =>
  (settled ??= new Promise<void>((resolve) => {
    const idle = () =>
      window.requestIdleCallback ? window.requestIdleCallback(() => resolve(), { timeout: 1500 }) : window.setTimeout(resolve, 200);
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });
  }));
