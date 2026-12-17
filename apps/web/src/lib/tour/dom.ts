import type { TourAnchor, TourStep } from "./steps";
import { resolveTarget, type ResolvedTarget } from "./engine";

/**
 * Browser helpers for the onboarding tour (Onboarding Tour spec §13; R10).
 * A target is only ever an element the app really renders and the lifter can
 * really see at this width — never a guess.
 */

/**
 * Available = connected, has a box, is not visibility:hidden, and is not
 * inside an inert or hidden subtree (the dimmed workout under a missed-day
 * prompt is inert). A display:none ancestor (the rail below md, the menu
 * button at md+) leaves no box, so it is unavailable by the same rule.
 *
 * aria-hidden is deliberately NOT a reason: the tour's own modal dialog marks
 * everything outside it aria-hidden while it is open.
 */
export function isAvailable(el: Element): boolean {
  if (!el.isConnected) return false;
  if (el.closest("[inert],[hidden]")) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  return getComputedStyle(el).visibility !== "hidden";
}

/** The first available element carrying this anchor, or null. */
export function findAvailableAnchor(
  name: TourAnchor,
  doc: Document = document,
): HTMLElement | null {
  for (const el of doc.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)) {
    if (isAvailable(el)) return el;
  }
  return null;
}

export type FoundTarget = ResolvedTarget & { el: HTMLElement; note?: false };

/** A note step (Overload 2.0 A5, RD-A5-17): shown with no target at all. */
export type FoundNote = { note: true; body: string };

/** What a step shows once it is ready: a real target, or a note. */
export type Shown = FoundTarget | FoundNote;

/**
 * What the step shows right now, or null: the browser is on the step's route
 * and one of its targets is available (a note needs only the route).
 */
export function findNow(step: TourStep): Shown | null {
  if (window.location.pathname !== step.route) return null;
  if (step.kind === "note") return { note: true, body: step.body };
  // One scan per candidate: remember what the predicate found.
  const seen = new Map<TourAnchor, HTMLElement>();
  const found = resolveTarget(step, (a) => {
    const el = findAvailableAnchor(a);
    if (el) seen.set(a, el);
    return el !== null;
  });
  const el = found ? seen.get(found.anchor) : undefined;
  return found && el ? { ...found, el } : null;
}

/**
 * How often the wait looks again when nothing in the page has changed: a
 * safety net only (a CSS-only change, a route change with no DOM change).
 * Every DOM change and resize looks again on the next frame (GainPeak 2.0
 * E6, RD-E-80: target lookup follows the page, not a fixed timer).
 */
export const TOUR_FALLBACK_CHECK_MS = 250;

/** The next frame, or a macrotask where there are no frames (tests). */
function nextFrame(fn: () => void): () => void {
  if (typeof window.requestAnimationFrame === "function") {
    const id = window.requestAnimationFrame(fn);
    return () => window.cancelAnimationFrame(id);
  }
  const id = setTimeout(fn, 0);
  return () => clearTimeout(id);
}

/**
 * Resolves with the step's target as soon as the browser is on its route and
 * the target is available: checked at once, then on the next frame after any
 * DOM change or resize (and every TOUR_FALLBACK_CHECK_MS as a safety net,
 * on a timer, so a background tab with no frames still looks); at
 * `timeoutMs` it looks one last time and answers null only if the target
 * still isn't there, or at once when aborted, so a missing target is
 * skipped, never waited on forever.
 */
export function waitForTarget(
  step: TourStep,
  opts: { timeoutMs: number; signal: AbortSignal },
): Promise<Shown | null> {
  return new Promise((resolve) => {
    if (opts.signal.aborted) return resolve(null);
    const now = findNow(step);
    if (now) return resolve(now);

    let cancelFrame: (() => void) | null = null;
    let settled = false;
    const observer =
      typeof MutationObserver === "function"
        ? new MutationObserver(() => schedule())
        : null;
    // Timers, not frames: a background tab pauses frames, and neither the
    // safety net nor the deadline may depend on them (E6 review).
    const fallback = setInterval(() => checkNow(), TOUR_FALLBACK_CHECK_MS);
    // At the deadline, one last look: a target that is there is shown,
    // even if no frame ran to find it; null only if it isn't (or aborted).
    const deadline = setTimeout(() => {
      checkNow();
      done(null);
    }, opts.timeoutMs);
    const onAbort = () => done(null);

    function done(value: Shown | null) {
      if (settled) return;
      settled = true;
      cancelFrame?.();
      observer?.disconnect();
      clearInterval(fallback);
      clearTimeout(deadline);
      window.removeEventListener("resize", schedule);
      opts.signal.removeEventListener("abort", onAbort);
      resolve(value);
    }
    function check() {
      cancelFrame = null;
      if (settled) return;
      if (opts.signal.aborted) return done(null);
      const found = findNow(step);
      if (found) done(found);
    }
    /** Looks now, dropping any look already waiting for a frame. */
    function checkNow() {
      cancelFrame?.();
      check();
    }
    function schedule() {
      if (settled || cancelFrame) return;
      cancelFrame = nextFrame(check);
    }

    observer?.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "style", "hidden", "inert", "data-tour"],
    });
    window.addEventListener("resize", schedule);
    opts.signal.addEventListener("abort", onAbort);
  });
}
