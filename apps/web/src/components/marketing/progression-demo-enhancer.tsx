"use client";

import { useEffect, useRef } from "react";

/**
 * The progression demo's only script (GainPeak 2.0 phase F, F3; RD-F-36).
 * The demo itself is server-rendered and works through native radios and
 * CSS; this adds what CSS cannot:
 *
 * - a polite live region that, on a switch (never on first render), reads
 *   the chosen scenario's call, action and reason (each radio carries its
 *   sentence in `data-announcement`, written on the server);
 * - `data-demo-touched` on the demo after the first switch, which lets the
 *   result settle in on later switches (marketing.css; never on first
 *   render, never under Reduce Motion).
 *
 * It listens on the demo's root, so a choice made before hydration simply
 * stands: there is no state to reconcile.
 */
export function ProgressionDemoEnhancer() {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const live = ref.current;
    const root = live?.closest<HTMLElement>("[data-demo]");
    if (!live || !root) return;
    const onChange = (event: Event) => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || input.type !== "radio")
        return;
      live.textContent = input.dataset.announcement ?? "";
      root.setAttribute("data-demo-touched", "");
    };
    root.addEventListener("change", onChange);
    return () => root.removeEventListener("change", onChange);
  }, []);

  return <p ref={ref} aria-live="polite" className="sr-only" />;
}
