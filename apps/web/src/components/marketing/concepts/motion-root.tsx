"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The concept page's root (GainPeak 2.0 phase F, F2; concepts.md §1). It
 * renders `.lc` and, once hydrated, arms the one-time reveals: every
 * `[data-lc-reveal]` element already on screen is marked shown FIRST, then
 * the root takes `data-lc-armed` (which is what hides the rest, in
 * concepts.css, and only without Reduce Motion), and one
 * IntersectionObserver marks each of the rest shown as it enters. So
 * nothing on screen ever blinks, and with JavaScript off nothing is hidden.
 * Reduce Motion: never armed, so nothing is ever hidden. Keyboard focus
 * reveals too: a `focusin` inside a still-hidden element shows it (and every
 * hidden reveal around it) at once, so a focused control is never invisible.
 */
export function MotionRoot({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const items = [...root.querySelectorAll<HTMLElement>("[data-lc-reveal]")];
    const fold = window.innerHeight;
    const pending = items.filter((el) => {
      // On screen or already scrolled past (a restored scroll position):
      // shown now, never hidden.
      if (el.getBoundingClientRect().top < fold) {
        el.setAttribute("data-lc-in", "");
        return false;
      }
      return true;
    });
    if (pending.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-lc-in", "");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    for (const el of pending) observer.observe(el);
    const onFocusIn = (event: FocusEvent) => {
      let el =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>("[data-lc-reveal]")
          : null;
      while (el && root.contains(el)) {
        if (!el.hasAttribute("data-lc-in")) {
          el.setAttribute("data-lc-in", "");
          observer.unobserve(el);
        }
        el = el.parentElement?.closest<HTMLElement>("[data-lc-reveal]") ?? null;
      }
    };
    root.addEventListener("focusin", onFocusIn);
    root.setAttribute("data-lc-armed", "");
    return () => {
      root.removeEventListener("focusin", onFocusIn);
      observer.disconnect();
    };
  }, []);

  return (
    <div ref={ref} className={cn("lc", className)}>
      {children}
    </div>
  );
}
