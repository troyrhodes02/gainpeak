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
 * RD-F-1..RD-F-7, preview.tsx): `‹  Week 3 of 6  ›` with the date range and
 * block under the label, and a compact This week under that when another
 * week is shown. It replaces Earlier week / Back to this week / Later week;
 * the paging itself is unchanged: every control is a plain link (`?week=`)
 * the server page built, so it works without JavaScript, the back button
 * walks the weeks, and a week is bookmarkable.
 *
 * - Previous week and Next week are 44 × 44 icon-only chevrons (the map's
 *   `pagePrevious` / `pageNext`) in `textSecondary`, named for screen
 *   readers. At a bound the chevron stays in place, disabled in
 *   `edgeStrong` (never by opacity) with `aria-disabled`, not focusable,
 *   exactly as the list pager does (RD-E-70).
 * - The label is the week section's heading (`headingId`) and a polite live
 *   region, so a screen reader hears the new week after a chevron moves it
 *   (the pager is not remounted between weeks, so focus stays on the
 *   chevron; only a chevron that reaches its bound, and so stops being a
 *   link, gives focus back to the page, as the list pager does).
 * - The detail line wraps to at most two lines, then ends in an ellipsis;
 *   the full words stay in `title` and in the heading's region.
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
  return (
    <nav aria-label={HISTORY_WEEK_PAGER_COPY.label} className="grid">
      <div className="grid grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-1">
        <Chevron dir="prev" href={previousHref} />
        <div
          aria-live="polite"
          aria-atomic="true"
          className="min-w-0 text-center"
        >
          <h2
            id={headingId}
            className="text-[17px] leading-[22px] font-medium tracking-[-0.01em] text-balance text-foreground tabular-nums"
          >
            {label.title}
          </h2>
          {label.detail ? (
            <p
              title={label.detail}
              className="mt-0.5 line-clamp-2 text-[13.5px] leading-[18px] text-balance text-text-secondary tabular-nums"
            >
              {label.detail}
            </p>
          ) : null}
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
        className={cn(shape, "cursor-default text-edge-strong")}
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
