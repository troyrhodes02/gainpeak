import {
  MAX_PAGE_SIZE,
  parsePositiveInt,
} from "@overload/shared/pagination/pager";
import {
  parseFilterMonth,
  parseFilterYear,
  type WorkoutFilter,
} from "@overload/shared/history/workout-filter";
import { ApiFailure } from "./errors";

/**
 * The mobile API's paging and filter parameters (GainPeak 2.0 E5a; RD-E-70,
 * RD-E-74). Strict where the web is lenient: a value that is present but
 * malformed — not a whole number from 1, a page size above MAX_PAGE_SIZE, a
 * month outside 1–12, a year outside 1970–9999 — is a 400
 * `validation_error` naming the parameter, because a client that sends one
 * has a bug worth seeing. A page past the last is NOT an error: the read
 * clamps it to the last page and the answer's `page` says so (the list may
 * have shrunk since the client counted it). An absent parameter is absent.
 */

function bad(name: string, message: string): ApiFailure {
  return new ApiFailure("validation_error", message, { [name]: message });
}

/** A positive page number (or size) parameter, or null when absent. */
export function pageParam(
  params: URLSearchParams,
  name: string,
): number | null {
  const raw = params.get(name);
  if (raw === null) return null;
  const n = parsePositiveInt(raw);
  if (n === null) throw bad(name, "Use a whole number from 1.");
  return n;
}

/** `pageSize`, at most MAX_PAGE_SIZE, or null when absent. */
export function pageSizeParam(
  params: URLSearchParams,
  name = "pageSize",
): number | null {
  const n = pageParam(params, name);
  if (n !== null && n > MAX_PAGE_SIZE) {
    throw bad(name, `Use a page size from 1 to ${MAX_PAGE_SIZE}.`);
  }
  return n;
}

/** `year` and `month` (History → Workouts), each null when absent. */
export function workoutFilterParams(params: URLSearchParams): WorkoutFilter {
  const rawYear = params.get("year");
  const rawMonth = params.get("month");
  const year = rawYear === null ? null : parseFilterYear(rawYear);
  if (rawYear !== null && year === null) {
    throw bad("year", "Use a four-digit year.");
  }
  const month = rawMonth === null ? null : parseFilterMonth(rawMonth);
  if (rawMonth !== null && month === null) {
    throw bad("month", "Use a month from 1 to 12.");
  }
  return { year, month };
}

/**
 * Whether a request asks for the paged answer (GainPeak 2.0 E5b; RD-E-77):
 * any of `names` is present, even malformed (which then 400s). An endpoint
 * with a legacy shape answers it unchanged when none is, so installed builds
 * (which never send them) keep working.
 */
export function wantsPage(params: URLSearchParams, names: readonly string[]) {
  return names.some((n) => params.has(n));
}

/** The longest search term the Friends list takes (RD-E-79). */
export const FRIENDS_QUERY_MAX = 64;

/**
 * `q` (the Friends search), trimmed with a leading `@` dropped (a username
 * typed as a handle), then checked: "" when absent; 400 when still longer
 * than 64 characters.
 */
export function searchParam(params: URLSearchParams, name = "q"): string {
  const raw = params.get(name);
  if (raw === null) return "";
  const q = raw.trim().replace(/^@/, "").trim();
  if (q.length > FRIENDS_QUERY_MAX) {
    throw bad(name, `Use at most ${FRIENDS_QUERY_MAX} characters.`);
  }
  return q;
}
