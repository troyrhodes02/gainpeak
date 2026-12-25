/**
 * Overload 2.0 C — Granular Social Privacy (spec §7.3, §9). Built by
 * apps/web/src/lib/profile/showcase.ts and served by
 * apps/web/src/lib/api/mobile/visibility.ts. Wire conventions: ./wire.ts.
 * No type here carries an id, a weight, reps, a date, a gym, a block name or
 * a Pro value (pinned by social-privacy-guards.test.ts).
 */
import type { ProfileVisibilityValue } from "../enums";

/** `GET /me/visibility`, and the answer of `PUT /me/visibility/{category}`. */
export type VisibilitySettingsDto = {
  recentBests: ProfileVisibilityValue;
  workoutCount: ProfileVisibilityValue;
  currentBlock: ProfileVisibilityValue;
};

/** `PUT /me/visibility/{category}` body. Absolute; safe to retry. */
export type SetVisibilityRequestDto = { visibility: ProfileVisibilityValue };

/**
 * `GET /me/showcase` and `GET /people/{username}/showcase` (Overload 2.0 C).
 * A key is present only when its owner shows it to friends AND it has
 * something to show; `{}` otherwise. No id, weight, reps, date, gym or Pro
 * value exists in this type, and none may be added without a new privacy
 * review (pinned by social-privacy-guards.test.ts).
 */
export type ShowcaseDto = {
  /** 1–4 library lifts with the newest new bests, in name order (RD-C-121). Names only. */
  recentBests?: { exerciseName: string }[];
  /** Finished before the owner's today; ≥ 1. */
  workoutCount?: number;
  /** The active, started block's week. Never its name (OD-16). */
  currentBlock?: { week: number; weeks: number };
};
