import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  PAGER_COPY,
  pageLabel,
  pageRangeLabel,
  pageSlots,
  showsPager,
  type PageMeta,
} from "@overload/shared/pagination/pager";
import { cn } from "@/lib/utils";

/**
 * The pager (GainPeak 2.0 E5a; design.md §10.1, RD-E-70; preview.tsx §1):
 * `‹ 1 … 3 [4] 5 … 7 ›` under a list, outside its card. Every page is a
 * plain link (`hrefFor`), so paging works without JavaScript, the back button
 * walks the pages, and a page is bookmarkable; the next page REPLACES the
 * list, never appends to it. Hidden with one page.
 *
 * Layout follows the space it has, not the viewport (a container query), so
 * a 380 px desktop list column gets the phone layout:
 * - narrow: Previous and Next are 44 × 44 icon-only chevrons at the edges,
 *   the numbers between, and "Page 2 of 7" under them (the polite live
 *   region);
 * - from 34 rem: "Showing 11–20 of 64" on the left, then the chevrons with
 *   their words around the numbers ("Page 2 of 7" stays for screen readers).
 *
 * The current page is a flat `primary` circle with `onAccent` text and
 * `aria-current="page"` (no glow, OD-15); others are quiet `text` with the
 * `surfaceRaised` hover. Previous and Next at the ends are disabled in
 * `edgeStrong`, never by opacity. Every target is 44 px; focus shows the
 * shared ring.
 */
export function Pagination({
  meta,
  hrefFor,
  label = PAGER_COPY.label,
  className,
}: {
  meta: PageMeta;
  /** The URL of a page (keeps the list's other parameters). */
  hrefFor: (page: number) => string;
  /** The landmark's name when a screen has two pagers ("Sessions pages"). */
  label?: string;
  className?: string;
}) {
  if (!showsPager(meta)) return null;
  const { page, totalPages } = meta;
  const spoken = pageLabel(page, totalPages);
  const focus =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

  const edge = (dir: "prev" | "next") => {
    const target = dir === "prev" ? page - 1 : page + 1;
    const disabled = target < 1 || target > totalPages;
    const Icon = dir === "prev" ? ChevronLeft : ChevronRight;
    const word = dir === "prev" ? PAGER_COPY.previous : PAGER_COPY.next;
    const aria = dir === "prev" ? PAGER_COPY.previousPage : PAGER_COPY.nextPage;
    const body = (
      <>
        {dir === "prev" ? (
          <Icon
            aria-hidden
            strokeWidth={1.75}
            className="size-[22px] @[34rem]:size-[18px]"
          />
        ) : null}
        <span className="hidden @[34rem]:inline">{word}</span>
        {dir === "next" ? (
          <Icon
            aria-hidden
            strokeWidth={1.75}
            className="size-[22px] @[34rem]:size-[18px]"
          />
        ) : null}
      </>
    );
    const shape = cn(
      "inline-flex size-11 shrink-0 items-center justify-center gap-1 rounded-full text-[14px] leading-5 font-medium @[34rem]:w-auto",
      dir === "prev"
        ? "@[34rem]:pr-3 @[34rem]:pl-1.5"
        : "@[34rem]:pr-1.5 @[34rem]:pl-3",
    );
    if (disabled) {
      return (
        <span
          role="link"
          aria-disabled="true"
          aria-label={aria}
          className={cn(shape, "cursor-default text-edge-strong")}
        >
          {body}
        </span>
      );
    }
    return (
      <Link
        href={hrefFor(target)}
        aria-label={aria}
        rel={dir === "prev" ? "prev" : "next"}
        className={cn(
          shape,
          "text-text-secondary hover:bg-surface-raised hover:text-foreground",
          focus,
        )}
      >
        {body}
      </Link>
    );
  };

  return (
    <nav aria-label={label} className={cn("@container mt-3", className)}>
      <div className="flex items-center justify-between @[34rem]:justify-end @[34rem]:gap-2">
        <span className="hidden flex-1 text-[13.5px] leading-[18px] text-text-secondary tabular-nums @[34rem]:inline">
          {pageRangeLabel(meta)}
        </span>
        {edge("prev")}
        <ol className="flex items-center">
          {pageSlots(page, totalPages).map((s) =>
            s.kind === "gap" ? (
              <li
                key={s.key}
                aria-hidden
                className="w-3.5 text-center text-text-secondary"
              >
                …
              </li>
            ) : (
              <li key={s.page}>
                <Link
                  href={hrefFor(s.page)}
                  aria-label={PAGER_COPY.page(s.page)}
                  aria-current={s.current ? "page" : undefined}
                  className={cn(
                    "inline-flex size-11 items-center justify-center rounded-full text-[15px] leading-5 tabular-nums",
                    s.current
                      ? "bg-primary font-semibold text-primary-foreground"
                      : "font-medium text-foreground hover:bg-surface-raised",
                    focus,
                  )}
                >
                  {s.page}
                </Link>
              </li>
            ),
          )}
        </ol>
        {edge("next")}
      </div>
      <p
        aria-live="polite"
        className="mt-0.5 text-center text-[13.5px] leading-[18px] text-text-secondary tabular-nums @[34rem]:sr-only"
      >
        {spoken}
      </p>
    </nav>
  );
}
