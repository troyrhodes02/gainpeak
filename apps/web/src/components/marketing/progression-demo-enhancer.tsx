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
 *   render, never under Reduce Motion);
 * - "Show the sets" keeps its open or closed state across scenarios: each
 *   scenario's panel has its own disclosure, so a toggle is copied to the
 *   others (`toggle` does not bubble, so it is caught on the way down).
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
    const onToggle = (event: Event) => {
      const sets = event.target;
      if (!(sets instanceof HTMLDetailsElement)) return;
      if (!sets.hasAttribute("data-demo-sets")) return;
      for (const other of root.querySelectorAll<HTMLDetailsElement>(
        "details[data-demo-sets]",
      )) {
        if (other !== sets && other.open !== sets.open) other.open = sets.open;
      }
    };
    root.addEventListener("change", onChange);
    root.addEventListener("toggle", onToggle, true);
    return () => {
      root.removeEventListener("change", onChange);
      root.removeEventListener("toggle", onToggle, true);
    };
  }, []);

  return <p ref={ref} aria-live="polite" className="sr-only" />;
}
