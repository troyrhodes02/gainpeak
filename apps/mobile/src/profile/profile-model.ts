import type { AchievementDto } from "@overload/shared/contracts/profile";
import { icons } from "@overload/shared/design/icons";
import type { LoggedExerciseListItemDto } from "@overload/shared/contracts/exercise-history";
import type { SocialCountsDto } from "@overload/shared/contracts/social";
import { addMonths } from "@overload/shared/history/month";
import {
  exerciseHistoryHref,
  scopeFromHistoryHref,
} from "../exercise-history/history-model";

/**
 * Overload 2.0 B — your profile on the iPhone (spec §11; design §6.1–§6.5,
 * §6.11, §7): where each part opens, the badge's words and the small rules
 * the screen follows. Everything opened from You is pushed in the You
 * (`more`) stack, so Back returns to the profile (design §7).
 */

/** The three tabs, in order (design §6.1 item 4). */
export const PROFILE_TABS = ["highlights", "blocks", "workouts"] as const;
export type ProfileTab = (typeof PROFILE_TABS)[number];

/** The tab icons (icon map `highlights`, `blocks`, `workouts`; RD-B-44). */
export const PROFILE_TAB_ICON: Record<ProfileTab, string> = {
  highlights: icons.highlights.sf,
  blocks: icons.blocks.sf,
  workouts: icons.workouts.sf,
};

/** Where a part of You opens (design §6.1, §6.3–§6.5, §7; RD-B-23). */
export const PROFILE_HREF = {
  editProfile: "/more/profile-social",
  findFriends: "/more/people",
  accountDetails: "/more/profile",
  friends: "/more/friends",
  shared: "/more/shared-with-me",
  goalHistory: "/more/goal-history",
  help: "/more/help",
  settings: "/more/settings",
  allExercises: "/history?view=exercises",
} as const;

const enc = encodeURIComponent;

/** A block on its own screen, in the You stack (`more/block/[mesocycleId]`). */
export function profileBlockHref(mesocycleId: string): string {
  return `/more/block/${enc(mesocycleId)}`;
}

/** A finished workout's record, in the You stack. */
export function profileWorkoutHref(loggedSessionId: string): string {
  return `/more/logged/${enc(loggedSessionId)}`;
}

/** A Highlights tile: the lift's exercise page, in the You stack, at its gym. */
export function highlightHref(item: LoggedExerciseListItemDto): string {
  return exerciseHistoryHref(
    "more",
    item.exerciseId,
    scopeFromHistoryHref(item.historyHref),
  );
}

/**
 * History's calendar at a month (design §6.5 "Calendar"; RD-B-12), or at
 * this month (null), whose read History already shares. `nonce` makes each
 * tap a new link, so History moves to the month even when the last link
 * named the same one (RD-B-117).
 */
export function calendarHref(month: string | null, nonce?: string): string {
  const parts = ["view=calendar"];
  if (month) parts.push(`month=${enc(month)}`);
  if (nonce) parts.push(`link=${enc(nonce)}`);
  return `/history?${parts.join("&")}`;
}

let linkCount = 0;

/** A link's nonce: unique for this run of the app (RD-B-117). */
export function linkNonce(): string {
  linkCount += 1;
  return `${Date.now().toString(36)}-${linkCount}`;
}

/**
 * Where an achievement opens (design §6.3): the first workout's record, Goals
 * history for a reached goal, the block for a finished block. A workout
 * milestone opens nothing and has no chevron.
 */
export function achievementHref(a: AchievementDto): string | null {
  switch (a.kind) {
    case "first_workout":
      return profileWorkoutHref(a.loggedSessionId);
    case "goal_reached":
      return PROFILE_HREF.goalHistory;
    case "block_finished":
      return profileBlockHref(a.mesocycleId);
    case "workouts":
      return null;
  }
}

/** A stable key for an achievement row. */
export function achievementKey(a: AchievementDto): string {
  switch (a.kind) {
    case "first_workout":
      return `first-${a.loggedSessionId}`;
    case "workouts":
      return `workouts-${a.count}`;
    case "goal_reached":
      return `goal-${a.goalId}`;
    case "block_finished":
      return `block-${a.mesocycleId}`;
  }
}

/** Achievement rows shown before "Show all (N)" (design §6.3). */
export const ACHIEVEMENTS_SHOWN = 5;

/** The most a count badge shows. */
const BADGE_MAX = 99;

/** A badge's words: null at 0 (no badge), "99+" above 99 (RD-B-26). */
export function badgeText(n: number | null | undefined): string | null {
  if (typeof n !== "number" || !Number.isFinite(n) || n <= 0) return null;
  return n > BADGE_MAX ? `${BADGE_MAX}+` : String(Math.floor(n));
}

/**
 * The You tab's badge (spec §11.1, RD-B-26; design §3 "iPhone tab badge"):
 * incoming friend requests plus pending invitations from `GET
 * /social/counts`, hidden at 0 and while the counts are unknown, "99+" above
 * 99.
 */
export function youBadge(
  counts: SocialCountsDto | null | undefined,
): string | null {
  if (!counts) return null;
  return badgeText(
    (counts.incomingRequests ?? 0) + (counts.pendingInvitations ?? 0),
  );
}

/**
 * The most months the Workouts tab shows at once: this month and the eleven
 * before it, as on the web (RD-B-76). "Show {month}" stops there; every
 * month's Calendar opens History, which goes further back.
 */
export const PROFILE_WORKOUT_MONTHS_MAX = 12;

/** The earliest month the tab may show, given this month (RD-B-76). */
export function earliestWorkoutMonth(thisMonth: string): string {
  return addMonths(thisMonth, -(PROFILE_WORKOUT_MONTHS_MAX - 1));
}

/**
 * The `count` months before this one, newest first, at most to the cap
 * (RD-B-76, RD-B-112): always an unbroken run back from this month.
 */
export function earlierMonths(thisMonth: string, count: number): string[] {
  const n = Math.min(
    Math.max(0, Math.floor(count)),
    PROFILE_WORKOUT_MONTHS_MAX - 1,
  );
  const out: string[] = [];
  for (let i = 1; i <= n; i++) out.push(addMonths(thisMonth, -i));
  return out;
}

/** Items in rows of `columns`; the last row is padded with nulls. */
export function inRows<T>(
  items: readonly T[],
  columns: number,
): (T | null)[][] {
  const n = Math.max(1, Math.floor(columns));
  const rows: (T | null)[][] = [];
  for (let i = 0; i < items.length; i += n) {
    const row: (T | null)[] = items.slice(i, i + n);
    while (row.length < n) row.push(null);
    rows.push(row);
  }
  return rows;
}

/**
 * A read that has nothing to show and failed, or is waiting for a connection
 * (A6 RD-A6-80: a paused read is not "loading"). A read that has data keeps
 * showing it; a failed one is never shown as empty or as zeros (RD-B-32).
 */
export function readFailed(q: {
  data: unknown;
  isError: boolean;
  isPaused: boolean;
}): boolean {
  return q.data === undefined && (q.isError || q.isPaused);
}
