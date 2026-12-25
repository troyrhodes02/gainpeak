/**
 * Overload 2.0 C — the showcase's pure rules (spec §6.3, §7.2; README OD-16;
 * RD-C-1, RD-C-7 to RD-C-10, RD-C-65). Shared so the server, the web and the
 * iPhone agree on the three categories, the path segments that name them,
 * and the shape a friend may receive. Nothing here reads data or decides who
 * may see it: `friendShowcase` (apps/web/src/lib/data/social-access.ts) is
 * the only code that decides, and `showcaseFacts` the only code that reads.
 */
import { PROFILE_VISIBILITIES, type ProfileVisibilityValue } from "../enums";
import type {
  ShowcaseDto,
  VisibilitySettingsDto,
} from "../contracts/visibility";
import { addDays, mesocycleWeekForDate } from "../plan/calendar";

/** The three categories the owner approved (README OD-16). Adding one is a new pitch and both reviews. */
export const SHOWCASE_CATEGORIES = [
  "recent_bests",
  "workout_count",
  "current_block",
] as const;
export type ShowcaseCategory = (typeof SHOWCASE_CATEGORIES)[number];

/** At most this many lift names (RD-C-7). */
export const SHOWCASE_BESTS_MAX = 4;
/** New best sets in this many whole days, ending yesterday (RD-C-7, RD-C-51). */
export const SHOWCASE_BESTS_WINDOW_DAYS = 30;

const SEGMENTS: Readonly<Record<string, ShowcaseCategory>> = {
  "recent-bests": "recent_bests",
  "workout-count": "workout_count",
  "current-block": "current_block",
};

/** The `PUT /me/visibility/{category}` segment for a category. */
export function pathOfCategory(category: ShowcaseCategory): string {
  return category.replace(/_/g, "-");
}

/** "recent-bests" → "recent_bests"; anything else (an unknown segment) → null. */
export function categoryFromPath(segment: string): ShowcaseCategory | null {
  return Object.prototype.hasOwnProperty.call(SEGMENTS, segment)
    ? SEGMENTS[segment]
    : null;
}

export function isShowcaseCategory(value: unknown): value is ShowcaseCategory {
  return (
    typeof value === "string" &&
    (SHOWCASE_CATEGORIES as readonly string[]).includes(value)
  );
}

/** `only_me` or `friends`; anything else (including "public") → null. */
export function parseVisibility(raw: unknown): ProfileVisibilityValue | null {
  return typeof raw === "string" &&
    (PROFILE_VISIBILITIES as readonly string[]).includes(raw)
    ? (raw as ProfileVisibilityValue)
    : null;
}

/** The settings key that holds each category. */
export const SETTINGS_KEY: Readonly<
  Record<ShowcaseCategory, keyof VisibilitySettingsDto>
> = {
  recent_bests: "recentBests",
  workout_count: "workoutCount",
  current_block: "currentBlock",
};

/** The categories a lifter shows to friends. */
export function categoriesShown(
  settings: VisibilitySettingsDto,
): Set<ShowcaseCategory> {
  return new Set(
    SHOWCASE_CATEGORIES.filter((c) => settings[SETTINGS_KEY[c]] === "friends"),
  );
}

export function isShowcaseEmpty(s: ShowcaseDto): boolean {
  return (
    (s.recentBests?.length ?? 0) === 0 &&
    s.workoutCount === undefined &&
    s.currentBlock === undefined
  );
}

/**
 * §6.3 steps 5–7, pure over {exerciseName, dateIso}: one entry per lift,
 * dated by its latest new best; the four newest (newest first, then name,
 * locale-independent `<`), returned in name order, as names only. The
 * answer's order says nothing about which lift's best is newer (security
 * review 2 S2, RD-C-121).
 */
function byName(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function pickRecentBests(
  rows: readonly { exerciseName: string; dateIso: string }[],
): { exerciseName: string }[] {
  const latest = new Map<string, string>();
  for (const r of rows) {
    const seen = latest.get(r.exerciseName);
    if (seen === undefined || r.dateIso > seen)
      latest.set(r.exerciseName, r.dateIso);
  }
  return [...latest]
    .sort(([na, da], [nb, db]) =>
      da !== db ? (da < db ? 1 : -1) : na < nb ? -1 : na > nb ? 1 : 0,
    )
    .slice(0, SHOWCASE_BESTS_MAX)
    .map(([exerciseName]) => exerciseName)
    .sort(byName)
    .map((exerciseName) => ({ exerciseName }));
}

/** The window [today − 30, today − 1] as ISO dates (30 whole days, ending yesterday). */
export function bestsWindow(todayIso: string): {
  fromIso: string;
  toIso: string;
} {
  return {
    fromIso: addDays(todayIso, -SHOWCASE_BESTS_WINDOW_DAYS),
    toIso: addDays(todayIso, -1),
  };
}

/** The block's week on `todayIso`, clamped to 1…lengthWeeks; null before the start date. */
export function blockWeek(
  startIso: string,
  lengthWeeks: number,
  todayIso: string,
): number | null {
  const week = mesocycleWeekForDate(startIso, todayIso);
  if (week === null || !Number.isInteger(lengthWeeks) || lengthWeeks < 1)
    return null;
  return Math.min(Math.max(week, 1), lengthWeeks);
}

/**
 * The answer a friend may receive, built again field by field through a key
 * allowlist (spec §8.4 step 7): only the given categories, only their
 * fields, and a category only when it has something to show (RD-C-10).
 */
export function projectShowcase(
  facts: ShowcaseDto,
  categories: ReadonlySet<ShowcaseCategory>,
): ShowcaseDto {
  const out: ShowcaseDto = {};
  if (categories.has("recent_bests") && Array.isArray(facts.recentBests)) {
    const names = facts.recentBests
      .slice(0, SHOWCASE_BESTS_MAX)
      .map((b) => b.exerciseName)
      .filter((n): n is string => typeof n === "string" && n.length > 0);
    if (names.length > 0)
      out.recentBests = names.map((exerciseName) => ({ exerciseName }));
  }
  if (
    categories.has("workout_count") &&
    typeof facts.workoutCount === "number" &&
    Number.isInteger(facts.workoutCount) &&
    facts.workoutCount >= 1
  ) {
    out.workoutCount = facts.workoutCount;
  }
  const block = facts.currentBlock;
  if (
    categories.has("current_block") &&
    block &&
    Number.isInteger(block.week) &&
    Number.isInteger(block.weeks) &&
    block.week >= 1 &&
    block.week <= block.weeks
  ) {
    out.currentBlock = { week: block.week, weeks: block.weeks };
  }
  return out;
}
