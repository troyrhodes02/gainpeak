"use client";

import { useEffect, useRef } from "react";

/**
 * After a page change (design.md §10.1): move focus to the list's heading so
 * keyboard and screen-reader users start at the new items, and bring the
 * list's top into view. Nothing happens on first render: only when `page`
 * (or the filter `key`) changes while the list stays on screen. The heading
 * needs `tabIndex={-1}`. Scrolling honours Reduce Motion (instant).
 */
export function PageFocus({
  targetId,
  page,
  filterKey = "",
}: {
  targetId: string;
  page: number;
  filterKey?: string;
}) {
  const seen = useRef(`${page}|${filterKey}`);
  useEffect(() => {
    const now = `${page}|${filterKey}`;
    if (now === seen.current) return;
    seen.current = now;
    const el = document.getElementById(targetId);
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "start", behavior: "auto" });
  }, [targetId, page, filterKey]);
  return null;
}
