/**
 * Overload 2.0 A4 — History → Exercises and the History words both clients
 * share (spec §6.3, §11). Pure and client-safe: the meta line of a logged
 * lift, search, sort, a History row's meta line and week label, and the
 * words. Every value it reads came from the server (the logged-exercise list
 * and the History week); nothing here decides Pro or computes a record.
 */
import type {
  LoggedExerciseCall,
  LoggedExerciseListItemDto,
} from "../contracts/exercise-history";
import type { HistoryRowFactsDto, HistoryWeekView } from "../contracts/history";
import type { WeekDayState } from "../contracts/logging";
import { addDays, formatMonthDay } from "../plan/calendar";
import type { WeightDto } from "../contracts/units";
import { setWeightIn } from "../units/dto";
import {
  formatStoredWeight,
  formatStoredWeightWithUnit,
} from "../units/format";
import type { WeightUnit } from "../units/weight-unit";
import type { ProgressionTag } from "./types";

export type LoggedExerciseSort = "recent" | "az";

/** History's segments, in order (RD-A4-1). */
export const HISTORY_SEGMENTS = [
  { key: "workouts", label: "Workouts" },
  { key: "calendar", label: "Calendar" },
  { key: "exercises", label: "Exercises" },
] as const;

export type HistorySegment = (typeof HISTORY_SEGMENTS)[number]["key"];

/** History's own words (design.md §6 H1; the shipped iPhone empty words). */
export const HISTORY_COPY = {
  title: "History",
  segmentsLabel: "History view",
  searchLabel: "Search exercises",
  thisWeek: "This week",
  lastWeek: "Last week",
  betweenBlocks: "Between blocks",
  plannedToday: "Planned today",
  neverTitle: "No workouts yet.",
  neverBody:
    "Finish your first workout and it shows up here, week by week, for as long as you train.",
  emptyWeek: "Nothing logged this week.",
  emptyActiveWeek: "No training scheduled this week.",
  failed: "History didn't load.",
  failedBody: "Check your connection and try again.",
  earlierFailed: "Couldn't load the earlier week.",
  earlierBlocks: "Earlier blocks",
  chooseWorkout: "Choose a workout to see what you lifted.",
  retry: "Retry",
} as const;

/** History → Exercises (design.md §6 H3). */
export const LOGGED_EXERCISES_COPY = {
  searchPlaceholder: "Search exercises you've logged",
  searchLabel: "Search exercises you've logged",
  emptyTitle: "No lifts logged yet.",
  emptyBody: "Log a workout and every lift shows up here.",
  noMatch: (query: string) => `No logged exercise matches “${query}”.`,
  clearSearch: "Clear search",
  failed: "Exercises didn't load.",
  /** A newer app on an older server (spec §9): the endpoint answers 404. */
  unavailable: "Exercises aren't available yet. Update later or try again.",
  archived: "Archived",
  sortLabels: { recent: "Recent", az: "A–Z" } as const,
  sortMenuLabel: (sort: LoggedExerciseSort) =>
    `Sort: ${sort === "recent" ? "Recent" : "A to Z"}`,
  count: (n: number, sort: LoggedExerciseSort) =>
    `${n} ${n === 1 ? "exercise" : "exercises"} · ${
      sort === "recent" ? "most recent first" : "A to Z"
    }`,
  proNoteTitle: "Calls are part of Pro.",
  proNoteBody:
    "See whether to progress, hold, or deload each lift, based on your training history.",
} as const;

/** The New best set words (spec §11). The card itself never says best. */
export const NEW_BEST_COPY = {
  tag: "New best",
  cardTag: "New best set",
  makeCard: "Make a progress card",
  previous: (set: string, date: string) => `Your best was ${set} on ${date}`,
  spoken: "new best set",
} as const;

/** "185 × 8", or "12 reps" for a bodyweight set; in `unit` (pounds by default). */
export function formatBestSet(
  set: {
    weightLbs: number | null;
    weight?: WeightDto | null;
    reps: number;
  },
  unit: WeightUnit = "lb",
): string {
  const weight = setWeightIn(set, unit);
  return weight === null
    ? `${set.reps} reps`
    : `${formatStoredWeight(weight)} × ${set.reps}`;
}

/**
 * A logged lift's meta line (RD-A4-3; design.md §6 H3): the best set for a
 * loaded lift, the stored working weight at the last gym for a machine (else
 * its best set there), most reps for a bodyweight lift, and always the last
 * date. A lift with no finished working set yet reads "Last Dec 9".
 */
export function loggedExerciseMeta(
  item: Pick<
    LoggedExerciseListItemDto,
    "kind" | "lastIso" | "bestSet" | "machine"
  >,
  todayIso: string,
  unit: WeightUnit = "lb",
): string {
  const date = formatMonthDay(item.lastIso, todayIso);
  const tail = ` · last ${date}`;
  const best = item.bestSet;
  if (item.kind === "machine") {
    const gym = item.machine?.gymName ?? null;
    // The stored machine working weight is a canonical pound value (a
    // median), so in kilograms it is always the shared conversion
    // (GainPeak RD-E-103).
    const working = item.machine
      ? setWeightIn(
          {
            weightLbs: item.machine.workingWeightLbs,
            weight: item.machine.workingWeight,
          },
          unit,
        )
      : null;
    if (working !== null && gym !== null) {
      return `${formatStoredWeightWithUnit(working, unit)} at ${gym}${tail}`;
    }
    if (best && best.weightLbs !== null) {
      return `Best ${formatBestSet(best, unit)}${gym ? ` at ${gym}` : ""}${tail}`;
    }
    return `Last ${date}`;
  }
  if (item.kind === "bodyweight") {
    return best ? `Most reps ${best.reps}${tail}` : `Last ${date}`;
  }
  return best && best.weightLbs !== null
    ? `Best ${formatBestSet(best, unit)}${tail}`
    : `Last ${date}`;
}

/** Lower case without accents, for matching names as typed. */
function fold(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/**
 * Search on the client (RD-A4-5): a case- and accent-insensitive substring
 * match on the name. An empty query returns every lift, in order.
 */
export function filterLoggedExercises<T extends { name: string }>(
  items: readonly T[],
  query: string,
): T[] {
  const q = fold(query);
  if (q === "") return items.slice();
  return items.filter((i) => fold(i.name).includes(q));
}

/**
 * Sort on the client (RD-A4-5), stable: `recent` is the newest `lastIso`
 * first (ties keep the server's order, which names them A to Z); `az` is the
 * name with `localeCompare` at base sensitivity.
 */
export function sortLoggedExercises<
  T extends { name: string; lastIso: string },
>(items: readonly T[], sort: LoggedExerciseSort): T[] {
  const indexed = items.map((item, i) => ({ item, i }));
  indexed.sort((a, b) => {
    if (sort === "az") {
      const c = a.item.name.localeCompare(b.item.name, undefined, {
        sensitivity: "base",
      });
      if (c !== 0) return c;
    } else if (a.item.lastIso !== b.item.lastIso) {
      return a.item.lastIso < b.item.lastIso ? 1 : -1;
    }
    return a.i - b.i;
  });
  return indexed.map((x) => x.item);
}

/** A list call as the engine's tag (a plain hold renders nothing). */
export function listCallTag(
  call: LoggedExerciseCall | undefined,
): ProgressionTag | null {
  if (call === "progress" || call === "deload") return call;
  if (call === "hold_flat") return "stalled";
  return null;
}

/** "Romanian Deadlift, Best 225 × 8 · last Dec 4, new best set, Archived". */
export function loggedExerciseSpoken(
  item: LoggedExerciseListItemDto,
  meta: string,
  call: LoggedExerciseCall | undefined,
): string {
  const parts = [item.name, meta.replace(/ · /g, ", ")];
  if (item.newBest) parts.push(NEW_BEST_COPY.spoken);
  const tag = listCallTag(call);
  if (tag === "progress") parts.push("Progress");
  if (tag === "deload") parts.push("Deload");
  if (tag === "stalled") parts.push("Hold, trend flat");
  if (item.isArchived) parts.push(LOGGED_EXERCISES_COPY.archived);
  return parts.join(", ");
}

/** "Nov 23 – 29", "Nov 30 – Dec 6", with the year when it isn't this year's. */
export function shortWeekRange(
  weekStart: string,
  weekEnd: string,
  todayIso: string,
): string {
  const sameMonth = weekStart.slice(0, 7) === weekEnd.slice(0, 7);
  const thisYear = weekEnd.slice(0, 4) === todayIso.slice(0, 4);
  if (sameMonth) {
    const start = formatMonthDay(weekStart, weekStart);
    const day = Number(weekEnd.slice(8, 10));
    return `${start} – ${day}${thisYear ? "" : `, ${weekEnd.slice(0, 4)}`}`;
  }
  const crossesYear = weekStart.slice(0, 4) !== weekEnd.slice(0, 4);
  const start = formatMonthDay(
    weekStart,
    crossesYear || !thisYear ? "0000-01-01" : weekStart,
  );
  return `${start} – ${formatMonthDay(weekEnd, todayIso)}`;
}

/** A week's section label: This week, Last week, or its range (design H1). */
export function historyWeekLabel(
  week: { weekStart: string; weekEnd: string; thisWeekStart: string },
  todayIso: string,
): string {
  if (week.weekStart === week.thisWeekStart) return HISTORY_COPY.thisWeek;
  if (week.weekStart === addDays(week.thisWeekStart, -7)) {
    return HISTORY_COPY.lastWeek;
  }
  return shortWeekRange(week.weekStart, week.weekEnd, todayIso);
}

/**
 * The History week pager's words (Overload 2.0 phase F, UX-06; spec
 * RD-F-1..RD-F-6): icon-only chevrons named Previous week and Next week, and
 * a compact This week that returns to the current week (its spoken name says
 * where it goes).
 */
export const HISTORY_WEEK_PAGER_COPY = {
  /** The navigation landmark's name. */
  label: "Weeks",
  previousWeek: "Previous week",
  nextWeek: "Next week",
  thisWeek: "This week",
  backToThisWeek: "Back to this week",
} as const;

/** The pager's centred label: a title, one detail line, and what is spoken. */
export type HistoryWeekPagerLabel = {
  /** "Week 3 of 6" in the active block; else "This week", "Last week" or the range. */
  title: string;
  /** "Dec 7 – 13 · Strength Block", "Nov 30 – Dec 6 · Between blocks", "Hypertrophy Base". */
  detail: string;
  /**
   * The detail's two parts, so a client can keep it on one line with only
   * the block context shortened (RD-F-13): the date range (null when the
   * title already is the range) and the block context (the block name, the
   * blocks' names, or Between blocks).
   */
  range: string | null;
  context: string;
  /** Everything, as one phrase, for screen readers (title first). */
  spoken: string;
};

/**
 * The pager's label (UX-06, spec RD-F-2): a week of the active block is
 * "Week N of M" over its date range and block name; any other week is This
 * week, Last week or its date range, over the blocks whose work it holds (or
 * Between blocks). The detail line leads with the range so a long block name
 * is what an ellipsis shortens (the clients keep it on one line, RD-F-13). The relative words (This week, Last week)
 * are always spoken, even when the title is "Week N of M".
 */
export function historyWeekPagerLabel(
  week: {
    weekStart: string;
    weekEnd: string;
    thisWeekStart: string;
    view: HistoryWeekView;
  },
  todayIso: string,
): HistoryWeekPagerLabel {
  const range = shortWeekRange(week.weekStart, week.weekEnd, todayIso);
  const relative =
    week.weekStart === week.thisWeekStart
      ? HISTORY_COPY.thisWeek
      : week.weekStart === addDays(week.thisWeekStart, -7)
        ? HISTORY_COPY.lastWeek
        : null;
  const join = (parts: (string | null)[], sep: string) =>
    parts.filter((p): p is string => p !== null && p !== "").join(sep);
  if (week.view.kind === "active") {
    const title = `Week ${week.view.weekNumber} of ${week.view.lengthWeeks}`;
    return {
      title,
      detail: join([range, week.view.blockName], " · "),
      range,
      context: week.view.blockName,
      spoken: join([title, relative, range, week.view.blockName], ", "),
    };
  }
  const context =
    week.view.blocks.length === 0
      ? HISTORY_COPY.betweenBlocks
      : week.view.blocks.map((b) => b.name).join(", ");
  const title = relative ?? range;
  return {
    title,
    detail: join([relative ? range : null, context], " · "),
    range: relative ? range : null,
    context,
    spoken: join([title, relative ? range : null, context], ", "),
  };
}

/** The block line under a week's label (design H1). */
export function historyBlockLine(view: HistoryWeekView): string {
  if (view.kind === "active") {
    return `${view.blockName} · Week ${view.weekNumber} of ${view.lengthWeeks}`;
  }
  if (view.blocks.length === 0) return HISTORY_COPY.betweenBlocks;
  return view.blocks.map((b) => b.name).join(", ");
}

/**
 * A workout row's meta line (design H1): "Gym · 9 sets" for a logged
 * workout, "Planned today" for today's planned workout, nothing otherwise
 * (the state chip says it). Without facts (an older server) a logged row has
 * no meta line.
 */
export function historyRowMeta(row: {
  state: WeekDayState;
  facts: HistoryRowFactsDto | undefined;
  isToday: boolean;
}): string | null {
  if (row.facts) {
    const n = row.facts.workingSetCount;
    const parts = [
      row.facts.gymName,
      n > 0 ? `${n} ${n === 1 ? "set" : "sets"}` : null,
    ].filter((p): p is string => p !== null && p !== "");
    return parts.length > 0 ? parts.join(" · ") : null;
  }
  if (row.state === "upcoming" && row.isToday) return HISTORY_COPY.plannedToday;
  return null;
}

/** A row's trailing chip: Done shows nothing (design H1); today's plan neither. */
export function historyRowChip(
  state: WeekDayState,
  isToday: boolean,
): WeekDayState | null {
  if (state === "complete") return null;
  if (state === "upcoming" && isToday) return null;
  return state;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const SPOKEN_DAY = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

/** A History row's date column: "Fri" over "4" (design H1). */
export function dateColumnParts(iso: string): { weekday: string; day: string } {
  const d = new Date(`${iso}T00:00:00Z`);
  return { weekday: WEEKDAYS[d.getUTCDay()], day: String(d.getUTCDate()) };
}

/** "Friday, December 4", for a row's spoken sentence (design.md §17). */
export function spokenDay(iso: string): string {
  return SPOKEN_DAY.format(new Date(`${iso}T00:00:00Z`));
}
