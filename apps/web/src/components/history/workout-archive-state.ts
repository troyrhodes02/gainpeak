import {
  parseFilterMonth,
  parseFilterYear,
  workoutArchiveQuery,
  type WorkoutFilter,
} from "@overload/shared/history/workout-filter";
import { parsePositiveInt } from "@overload/shared/pagination/pager";

/**
 * History → Workouts' state in the URL (GainPeak 2.0 E5a; design.md §10.2,
 * RD-E-70): `?year=2026&month=11&page=2`, with the week view's own `week`
 * beside it. A plain module (no "use client"), so the server pages and the
 * filter island build the same URLs. Lenient, as every web URL here: a value
 * that isn't one is ignored (page 1, no filter), never an error page.
 */

/** The list's heading id: paging scrolls and focuses here. */
export const ARCHIVE_ANCHOR = "all-workouts";

export type ArchiveState = WorkoutFilter & { page: number };

const first = (v: unknown) => (Array.isArray(v) ? v[0] : v);

/** The archive's state from a page's search params. */
export function readArchiveState(sp: Record<string, unknown>): ArchiveState {
  const rawMonth = first(sp.month);
  // `month=2026-11` (RD-E-70's form) is also understood: year and month.
  const ym =
    typeof rawMonth === "string"
      ? /^(\d{4})-(\d{2})$/.exec(rawMonth.trim())
      : null;
  const year = ym ? parseFilterYear(ym[1]) : parseFilterYear(first(sp.year));
  const month = ym ? parseFilterMonth(ym[2]) : parseFilterMonth(rawMonth);
  return {
    year: ym && month === null ? null : year,
    month,
    page: parsePositiveInt(first(sp.page)) ?? 1,
  };
}

/**
 * `/history?…` for an archive state and a week (null: this week), landing on
 * the list (`#all-workouts`) when it moves the list.
 */
export function historyHref(
  state: { year: number | null; month: number | null; page?: number | null },
  week: string | null,
  opts: { anchor?: boolean } = {},
): string {
  const q = [week ? `week=${week}` : null, workoutArchiveQuery(state) || null]
    .filter(Boolean)
    .join("&");
  return `/history${q ? `?${q}` : ""}${opts.anchor ? `#${ARCHIVE_ANCHOR}` : ""}`;
}

/** A workout opened from the archive, with the way back to the same page. */
export function workoutFromListHref(
  loggedSessionId: string,
  state: ArchiveState,
): string {
  const q = workoutArchiveQuery(state);
  return `/history/${loggedSessionId}?from=list${q ? `&${q}` : ""}`;
}
