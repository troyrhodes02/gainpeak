"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  HISTORY_WEEK_PAGER_COPY,
  type HistoryWeekPagerLabel,
} from "@overload/shared/progression/logged-exercise-list";
import { cn } from "@/lib/utils";

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/**
 * The History week pager (Overload 2.0 phase F, UX-06; design.md §2, spec
 * RD-F-1..RD-F-16, preview.tsx): `‹  Week 3 of 6  ›` with the date range and
 * block under the label, and a compact This week under that when another
 * week is shown. It replaces Earlier week / Back to this week / Later week;
 * the paging itself is unchanged: every control is a plain link (`?week=`)
 * the server page built, so it works without JavaScript, the back button
 * walks the weeks, and a week is bookmarkable.
 *
 * - Previous week and Next week are 44 × 44 icon-only chevrons (the map's
 *   `pagePrevious` / `pageNext`) in `textSecondary`, named for screen
 *   readers. At a bound the chevron stays in place, disabled in `inputEdge`
 *   (the 3:1 control-outline token: plainly there, plainly dimmer; never
 *   opacity) with `aria-disabled`, not focusable (RD-F-4, RD-F-14).
 * - The label sits between the chevrons inside the `Weeks` landmark
 *   (RD-F-12), as the week section's heading (`headingId`) and a polite
 *   live region. Its spoken form is the whole phrase ("Week 3 of 6, This
 *   week, Dec 7 – 13, Strength Block 2"); the visible title and detail are
 *   hidden from screen readers so nothing is read twice (RD-F-2, RD-F-16).
 * - The detail stays on one line: the range never shortens, the block
 *   context ends in an ellipsis (RD-F-13); its full words are in `title`.
 * - Layout: one `44 | label | 44` grid row whose three direct children are
 *   Previous, the label and Next (no subgrid), with This week centred under
 *   the row.
 * - Focus (RD-F-15): the pager is not remounted between weeks, so a chevron
 *   that stays a link keeps focus. When the control that moved the week is
 *   gone (This week, or a chevron that reached its bound) and focus fell to
 *   the page, focus moves to the week's heading.
 */
export function WeekPager({
  label,
  headingId,
  previousHref,
  nextHref,
  thisWeekHref,
}: {
  label: HistoryWeekPagerLabel;
  /** The week section's heading id (`aria-labelledby`). */
  headingId: string;
  /** The week before (null at the earliest week). */
  previousHref: string | null;
  /** The week after (null at this week, or at the last week allowed). */
  nextHref: string | null;
  /** Back to this week (null when this week is shown). */
  thisWeekHref: string | null;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  // A pager link was activated; the next week shown checks where focus is.
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    const active = document.activeElement;
    if (active === null || active === document.body) {
      heading.current?.focus();
    }
  }, [label.spoken]);

  return (
    <nav
      aria-label={HISTORY_WEEK_PAGER_COPY.label}
      onClickCapture={(e) => {
        if ((e.target as Element).closest("a[href]")) moved.current = true;
      }}
      className="grid"
    >
      <div
        data-week-pager-row
        className="grid grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-1"
      >
        <Chevron dir="prev" href={previousHref} />
        <div
          aria-live="polite"
          aria-atomic="true"
          className="min-w-0 text-center"
        >
          <h2
            ref={heading}
            id={headingId}
            tabIndex={-1}
            className="rounded-control text-[17px] leading-[22px] font-medium tracking-[-0.01em] text-balance text-foreground tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span aria-hidden>{label.title}</span>
            <span className="sr-only">{label.spoken}</span>
          </h2>
          <p
            aria-hidden
            title={label.detail}
            className="mt-0.5 flex min-w-0 justify-center text-[13.5px] leading-[18px] whitespace-nowrap text-text-secondary tabular-nums"
          >
            {label.range ? (
              <span className="shrink-0">{label.range}</span>
            ) : null}
            {label.range && label.context ? (
              <span className="shrink-0 px-[0.3em]">·</span>
            ) : null}
            {label.context ? (
              <span className="min-w-0 truncate">{label.context}</span>
            ) : null}
          </p>
        </div>
        <Chevron dir="next" href={nextHref} />
      </div>
      {thisWeekHref ? (
        <Link
          href={thisWeekHref}
          aria-label={HISTORY_WEEK_PAGER_COPY.backToThisWeek}
          className={cn(
            "inline-flex min-h-11 items-center justify-self-center rounded-full px-3 text-[14px] leading-5 font-medium text-accent-text hover:bg-accent-soft",
            focus,
          )}
        >
          {HISTORY_WEEK_PAGER_COPY.thisWeek}
        </Link>
      ) : null}
    </nav>
  );
}

function Chevron({ dir, href }: { dir: "prev" | "next"; href: string | null }) {
  const Icon = dir === "prev" ? ChevronLeft : ChevronRight;
  const name =
    dir === "prev"
      ? HISTORY_WEEK_PAGER_COPY.previousWeek
      : HISTORY_WEEK_PAGER_COPY.nextWeek;
  const shape =
    "inline-flex size-11 shrink-0 items-center justify-center rounded-full";
  const icon = <Icon aria-hidden strokeWidth={1.75} className="size-[22px]" />;
  if (!href) {
    return (
      <span
        role="link"
        aria-disabled="true"
        aria-label={name}
        data-week-pager={dir}
        className={cn(shape, "cursor-default text-input-edge")}
      >
        {icon}
      </span>
    );
  }
  return (
    <Link
      href={href}
      aria-label={name}
      rel={dir === "prev" ? "prev" : "next"}
      data-week-pager={dir}
      className={cn(
        shape,
        "text-text-secondary hover:bg-surface-raised hover:text-foreground",
        focus,
      )}
    >
      {icon}
    </Link>
  );
}
