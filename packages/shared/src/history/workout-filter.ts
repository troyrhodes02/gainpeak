import { formatMonthDay } from "../plan/calendar";
import { parsePositiveInt } from "../pagination/pager";
import { plural } from "../words";

/**
 * History → Workouts: the month and year filters of the all-time workout
 * archive (GainPeak 2.0 E5a; RD-E-71, RD-E-73). Pure and shared by the
 * server's paged read, the mobile API and both clients, so a filter means
 * the same dates and says the same words everywhere.
 *
 * A workout's date is the day it was trained in the account's own calendar
 * (`LoggedSession.performedOn`, written from the account's "today" in its
 * IANA zone and stored at UTC midnight), so a month is a plain range of
 * calendar dates: a workout started at 23:30 on March 31 in Los Angeles is
 * dated March 31, never April 1, whatever the server's zone.
 */

/** `year` is a calendar year; `month` is 1–12. Null means "all". */
export type WorkoutFilter = { year: number | null; month: number | null };

export const NO_WORKOUT_FILTER: WorkoutFilter = { year: null, month: null };

/** The earliest and latest years a filter may name (sanity bounds only). */
export const FILTER_MIN_YEAR = 1970;
export const FILTER_MAX_YEAR = 9999;

/** `?year=2026` as a year, or null for anything else. */
export function parseFilterYear(raw: unknown): number | null {
  const n = parsePositiveInt(raw);
  return n !== null && n >= FILTER_MIN_YEAR && n <= FILTER_MAX_YEAR ? n : null;
}

/** `?month=11` (or `03`) as 1–12, or null for anything else. */
export function parseFilterMonth(raw: unknown): number | null {
  if (typeof raw !== "string") return null;
  const v = raw.trim();
  if (!/^(0?[1-9]|1[0-2])$/.test(v)) return null;
  return Number(v);
}

/** Whether a filter is on (Clear shows only then; design.md §10.2). */
export function isFiltered(f: WorkoutFilter): boolean {
  return f.year !== null || f.month !== null;
}

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

/** "March 2025", "March", "2025", or "" with no filter. */
export function filterLabel(f: WorkoutFilter): string {
  const month = f.month !== null ? MONTH_NAMES[f.month - 1] : null;
  return [month, f.year !== null ? String(f.year) : null]
    .filter((p): p is string => p !== null)
    .join(" ");
}

const pad = (n: number, w = 2) => String(n).padStart(w, "0");

/** The first date of a month: (2025, 3) → "2025-03-01". */
export function monthStartIso(year: number, month: number): string {
  return `${pad(year, 4)}-${pad(month)}-01`;
}

/** The first date AFTER a month: (2025, 12) → "2026-01-01". */
export function nextMonthStartIso(year: number, month: number): string {
  return month === 12
    ? monthStartIso(year + 1, 1)
    : monthStartIso(year, month + 1);
}

/** A half-open range of calendar dates: from ≤ date < to. */
export type DateRange = { from: string; to: string };

/**
 * The date ranges a filter covers. A year is one range; a year and a month
 * one; a month alone is that month in every year from `span.minYear` to
 * `span.maxYear` (the account's first and last workout years), so the query
 * stays a short list of ranges (one per year trained). No filter: null (all).
 * A month alone with no span (nothing logged) covers nothing.
 */
export function filterRanges(
  f: WorkoutFilter,
  span: { minYear: number; maxYear: number } | null,
): DateRange[] | null {
  if (f.year !== null && f.month !== null) {
    return [
      {
        from: monthStartIso(f.year, f.month),
        to: nextMonthStartIso(f.year, f.month),
      },
    ];
  }
  if (f.year !== null) {
    return [
      { from: monthStartIso(f.year, 1), to: monthStartIso(f.year + 1, 1) },
    ];
  }
  if (f.month !== null) {
    if (!span) return [];
    const out: DateRange[] = [];
    for (let y = span.maxYear; y >= span.minYear; y--) {
      out.push({
        from: monthStartIso(y, f.month),
        to: nextMonthStartIso(y, f.month),
      });
    }
    return out;
  }
  return null;
}

/** History → Workouts' own words (design.md §10.2). */
export const WORKOUT_ARCHIVE_COPY = {
  heading: "All workouts",
  year: "Year",
  month: "Month",
  allYears: "All years",
  allMonths: "All months",
  clear: "Clear",
  clearFilters: "Clear filters",
  /** "No workouts in March 2025." (or "in 2025.", "in March."). */
  emptyFiltered: (f: WorkoutFilter) => `No workouts in ${filterLabel(f)}.`,
  failed: "Workouts didn't load.",
  retry: "Retry",
  unfinished: "Unfinished",
  /** A started workout dated today (the account's day): still going. */
  inProgress: "In progress",
  /**
   * A week that failed to load offers a way back (iPhone). The week pager's
   * own words are `HISTORY_WEEK_PAGER_COPY` (phase F, UX-06).
   */
  backToThisWeek: "Back to this week",
} as const;

/** A row's date: "Dec 7" this year, "Dec 7, 2024" otherwise. */
export function archiveDateLabel(dateIso: string, todayIso: string): string {
  return formatMonthDay(dateIso, todayIso);
}

/**
 * A row's trailing state: "12 sets" for a finished workout; for a started
 * one, "In progress" on the account's today and "Unfinished" on an earlier
 * day (it was left without Finish). `todayIso` is the account's today.
 */
export function archiveSetsLabel(
  row: {
    state: "complete" | "in_progress";
    dateIso: string;
    workingSetCount: number;
  },
  todayIso: string,
): string {
  if (row.state === "in_progress") {
    return row.dateIso === todayIso
      ? WORKOUT_ARCHIVE_COPY.inProgress
      : WORKOUT_ARCHIVE_COPY.unfinished;
  }
  return plural(row.workingSetCount, "set", "sets");
}

/** A row's second line: "Northside Strength · 12 sets". */
export function archiveRowMeta(row: {
  gymName: string | null;
  workingSetCount: number;
}): string | null {
  const parts = [
    row.gymName,
    row.workingSetCount > 0 ? plural(row.workingSetCount, "set", "sets") : null,
  ].filter((p): p is string => p !== null && p !== "");
  return parts.length > 0 ? parts.join(" · ") : null;
}

/**
 * The query string of a History → Workouts state (web URLs and the mobile
 * API share it): only what is set, page omitted on page 1.
 */
export function workoutArchiveQuery(state: {
  year: number | null;
  month: number | null;
  page?: number | null;
}): string {
  const q: string[] = [];
  if (state.year !== null) q.push(`year=${state.year}`);
  if (state.month !== null) q.push(`month=${state.month}`);
  if (state.page && state.page > 1) q.push(`page=${state.page}`);
  return q.join("&");
}
