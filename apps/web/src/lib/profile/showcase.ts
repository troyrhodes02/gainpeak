import "server-only";
import { DomainError } from "@/lib/actions/result";
import type { Account } from "@/lib/data/account";
import {
  selfReadScope,
  type OwnerReadScope,
} from "@/lib/data/owner-read-scope";
import { newBestSetsWith } from "@/lib/progression/logged-exercise-list";
import type { ProfileVisibilityValue } from "@overload/shared/enums";
import type {
  ShowcaseDto,
  VisibilitySettingsDto,
} from "@overload/shared/contracts/visibility";
import {
  parseIsoDate,
  startOfDayInZone,
  todayIso,
  toIsoDate,
} from "@overload/shared/plan/calendar";
import {
  bestsWindow,
  blockWeek,
  categoriesShown,
  isShowcaseCategory,
  parseVisibility,
  pickRecentBests,
  projectShowcase,
  type ShowcaseCategory,
} from "@overload/shared/profile/showcase";
import { VISIBILITY_COPY } from "@overload/shared/profile/visibility-copy";

/**
 * Overload 2.0 C — the showcase's facts and the owner's own settings (spec
 * §6.3, §6.4, §8.3; README OD-16; RD-C-51, RD-C-53, RD-C-60).
 *
 * `showcaseFacts` is the ONE file in lib/profile whose reads may run on
 * another account's rows, and only through the `OwnerReadScope` it receives
 * (from `friendShowcase` in social-access.ts, after the grant; or from
 * `selfReadScope` for the owner's own preview). That scope is read-only at
 * runtime and in types. It reads only the three approved categories, builds
 * its answer field by field, never selects a weight, rep, gym, goal, session
 * or block name into it, resolves no plan and reads no Pro value (RD-C-18).
 * Everything is computed on read; nothing is stored.
 *
 * The visibility reads and writes are the acting account's own row, through
 * its scoped client. A visibility write never touches `privacyChosenAt`
 * (RD-C-60).
 */

const SETTINGS_SELECT = {
  recentBestsVisibility: true,
  workoutCountVisibility: true,
  currentBlockVisibility: true,
} as const;

const COLUMN = {
  recent_bests: "recentBestsVisibility",
  workout_count: "workoutCountVisibility",
  current_block: "currentBlockVisibility",
} as const satisfies Record<ShowcaseCategory, keyof typeof SETTINGS_SELECT>;

function toSettings(row: {
  recentBestsVisibility: ProfileVisibilityValue;
  workoutCountVisibility: ProfileVisibilityValue;
  currentBlockVisibility: ProfileVisibilityValue;
}): VisibilitySettingsDto {
  return {
    recentBests: row.recentBestsVisibility,
    workoutCount: row.workoutCountVisibility,
    currentBlock: row.currentBlockVisibility,
  };
}

/** The acting account's own visibility, all three categories. */
export async function getMyVisibility(
  account: Account,
): Promise<VisibilitySettingsDto> {
  const row = await account.db.profile.findUnique({
    where: { userId: account.userId },
    select: SETTINGS_SELECT,
  });
  if (!row)
    throw new DomainError("not_found", "Your profile isn't set up yet.");
  return toSettings(row);
}

/**
 * Absolute write of one category on the acting account's own row: the same
 * call twice leaves the same state. `privacyChosenAt` is never written here.
 */
export async function setVisibility(
  account: Account,
  category: ShowcaseCategory,
  visibility: ProfileVisibilityValue,
): Promise<VisibilitySettingsDto> {
  if (!isShowcaseCategory(category)) {
    throw new DomainError("not_found", "There's nothing here.");
  }
  const value = parseVisibility(visibility);
  if (!value) {
    throw new DomainError(
      "validation_error",
      VISIBILITY_COPY.invalidVisibility,
      {
        visibility: VISIBILITY_COPY.invalidVisibility,
      },
    );
  }
  const row = await account.db.profile.update({
    where: { userId: account.userId },
    data: { [COLUMN[category]]: value },
    select: SETTINGS_SELECT,
  });
  return toSettings(row);
}

/** What friends see (the You preview): the owner's own settings and facts. */
export async function getMyShowcase(account: Account): Promise<ShowcaseDto> {
  const categories = categoriesShown(await getMyVisibility(account));
  if (categories.size === 0) return {};
  const facts = await showcaseFacts(selfReadScope(account), categories);
  return projectShowcase(facts, categories);
}

/* ------------------------------------------------------------- the facts */

/**
 * Finished before the owner's today (RD-C-51): `completedAt` before the
 * start of today in the owner's zone, or, when `completedAt` is null,
 * `performedOn` before it. `performedOn` is written as the trained date's
 * UTC midnight, so its bound is the EARLIER of the zone's start of today and
 * today's UTC midnight (RD-C-67): a row dated today never counts, in any zone.
 */
function finishedBefore(clock: Clock) {
  return {
    OR: [
      { completedAt: { lt: clock.startOfToday } },
      { completedAt: null, performedOn: { lt: clock.performedBefore } },
    ],
  };
}

type Clock = { todayIso: string; startOfToday: Date; performedBefore: Date };

async function recentBests(
  scope: OwnerReadScope,
  clock: Clock,
): Promise<{ exerciseName: string }[]> {
  const { fromIso, toIso } = bestsWindow(clock.todayIso);
  const workouts = await scope.db.loggedSession.findMany({
    where: {
      status: "complete",
      scheduledFor: {
        gte: parseIsoDate(fromIso) as Date,
        lte: parseIsoDate(toIso) as Date,
      },
      ...finishedBefore(clock),
    },
    select: { id: true },
  });
  if (workouts.length === 0) return [];
  const bests = await newBestSetsWith(
    scope.db,
    workouts.map((w) => w.id),
    {
      finishedBefore: clock.startOfToday,
      performedBefore: clock.performedBefore,
    },
  );
  const loggedExerciseIds = [...bests.values()].flatMap((m) => [...m.keys()]);
  if (loggedExerciseIds.length === 0) return [];
  // RD-C-58: the lift behind each new best, by one scoped read; the new-best
  // facts themselves (weights, reps) are never read into the answer.
  const rows = await scope.db.loggedExercise.findMany({
    where: { id: { in: loggedExerciseIds } },
    select: {
      exerciseId: true,
      loggedSession: { select: { scheduledFor: true } },
      exercise: { select: { name: true, isCustom: true } },
    },
  });
  // Library lifts only (RD-C-7): a custom exercise's free-text name can name
  // a gym or a person. `isCustom` is false exactly when the exercise has no
  // owner (database check, 9_account_ownership_2_enforce).
  return pickRecentBests(
    rows
      .filter((r) => r.exercise.isCustom === false)
      .map((r) => ({
        exerciseName: r.exercise.name,
        dateIso: toIsoDate(r.loggedSession.scheduledFor),
      })),
  );
}

async function workoutCount(
  scope: OwnerReadScope,
  clock: Clock,
): Promise<number> {
  return scope.db.loggedSession.count({
    where: {
      status: "complete",
      scheduledFor: { lt: parseIsoDate(clock.todayIso) as Date },
      ...finishedBefore(clock),
    },
  });
}

async function currentBlock(
  scope: OwnerReadScope,
  clock: Clock,
): Promise<{ week: number; weeks: number } | null> {
  // Only these two fields: the block's name is never read (RD-C-65).
  const block = await scope.db.mesocycle.findFirst({
    where: { status: "active" },
    select: { startDate: true, lengthWeeks: true },
  });
  if (!block || !block.startDate) return null;
  const week = blockWeek(
    toIsoDate(block.startDate),
    block.lengthWeeks,
    clock.todayIso,
  );
  return week === null ? null : { week, weeks: block.lengthWeeks };
}

/**
 * The owner's facts for the given categories (spec §6.3), read only through
 * the owner read scope, in the owner's time zone. Only the asked categories
 * run; each is in the answer only when it has something to show.
 */
export async function showcaseFacts(
  scope: OwnerReadScope,
  categories: ReadonlySet<ShowcaseCategory>,
): Promise<ShowcaseDto> {
  const today = todayIso(scope.timeZone);
  const startOfToday = startOfDayInZone(today, scope.timeZone);
  const todayUtcMidnight = parseIsoDate(today) as Date;
  const clock: Clock = {
    todayIso: today,
    startOfToday,
    performedBefore:
      todayUtcMidnight < startOfToday ? todayUtcMidnight : startOfToday,
  };
  const [bests, count, block] = await Promise.all([
    categories.has("recent_bests") ? recentBests(scope, clock) : null,
    categories.has("workout_count") ? workoutCount(scope, clock) : null,
    categories.has("current_block") ? currentBlock(scope, clock) : null,
  ]);
  const out: ShowcaseDto = {};
  if (bests && bests.length > 0)
    out.recentBests = bests.map((b) => ({ exerciseName: b.exerciseName }));
  if (count !== null && count >= 1) out.workoutCount = count;
  if (block) out.currentBlock = { week: block.week, weeks: block.weeks };
  return out;
}
