/**
 * Overload 2.0 C — Granular Social Privacy words (spec §7.1; design §6,
 * §10), shared so the web and the iPhone say the same thing. Each row's help
 * says exactly what a friend would see, and nothing here names another
 * person's settings beyond what they chose to show (design §6.4). No block
 * name, weight, reps or date is ever described as shown (README OD-16;
 * RD-C-65). Every string passes `assertIphoneWords` (A6).
 *
 * The shipped lines spec §7.1 rewrites (`PROFILE_COPY.privacyLine`,
 * `incomingNote`, the owner note, the no-friends body, `SETTINGS_COPY.privacyIntro`,
 * the tour's Friends step, Help and the release note) change in the PR that
 * ships each surface (RD-C-30), not here: the web's in C PR 2 (RD-C-78), the
 * iPhone's owner note in C PR 3, the tour, Help and the release note in C
 * PR 4.
 */
import type { ProfileVisibilityValue } from "../enums";
import { plural } from "../words";
import type { ShowcaseCategory } from "./showcase";

export const VISIBILITY_COPY = {
  // Settings → Profile & privacy → Shown to friends (design §6.1).
  sectionLabel: "Shown to friends",
  rows: {
    recent_bests: {
      title: "New best sets",
      help: "Lifts where you set a new best set in the 30 days before today. Lift names only, never weights or reps.",
    },
    workout_count: {
      title: "Workout count",
      help: "How many workouts you've finished, as one number. A workout you finish today counts from tomorrow.",
    },
    current_block: {
      title: "Current block week",
      help: "Which week of your active block you're in, like “Week 3 of 6”. Never its name, sessions or exercises.",
    },
  } satisfies Record<ShowcaseCategory, { title: string; help: string }>,
  /** The settings rows' order on screen (design §6.1). */
  rowOrder: [
    "recent_bests",
    "current_block",
    "workout_count",
  ] as readonly ShowcaseCategory[],
  onlyMe: "Only me",
  friends: "Friends",
  /** The segmented control's accessible name: "New best sets, shown to". */
  controlLabel: (title: string): string => `${title}, shown to`,
  saving: "Saving…",
  saved: "Saved",
  /** Written to the status region after a save (design §10): "New best sets: shown to friends. Saved." */
  savedSpoken: (title: string, visibility: ProfileVisibilityValue): string =>
    `${title}: ${visibility === "friends" ? "shown to friends" : "only me"}. Saved.`,
  saveFailed: "Couldn't save. Try again.",
  loadFailed: "Couldn't load what you show friends.",
  footer: {
    strong: "Only me until you change it.",
    rest: "Only your friends see what you turn on, never anyone else, and nothing beyond what each row says.",
  },
  seeWhatFriendsSee: "See what friends see",
  /** The API's answer to a value other than only_me or friends. */
  invalidVisibility: "Choose Only me or Friends.",

  // A friend's profile (design §6.2).
  /** "Shown by Jordan Lee": the name as typed, or @username (RD-C-45). */
  shownBy: (name: string): string => `Shown by ${name}`,
  newBestSet: "New best set",
  bestsWindow: "In the 30 days before today",
  /** A tile, read as one element (design §10): "New best set: Romanian Deadlift, in the 30 days before today". */
  bestSpoken: (exerciseName: string): string =>
    `New best set: ${exerciseName}, in the 30 days before today`,
  /** "Week 4 of 6": the block's week, never its name (OD-16). */
  blockWeek: (week: number, weeks: number): string =>
    `Week ${week} of ${weeks}`,
  currentBlock: "Current block",
  /** "Current block: week 4 of 6" (design §10). */
  blockSpoken: (week: number, weeks: number): string =>
    `Current block: week ${week} of ${weeks}`,
  /** "86 workouts", "1 workout". */
  workoutCount: (n: number): string => plural(n, "workout", "workouts"),
  finishedBeforeToday: "Finished before today",
  /** "86 workouts finished" (design §10). */
  countSpoken: (n: number): string =>
    `${plural(n, "workout", "workouts")} finished`,
  shownBecause: (name: string): { strong: string; rest: string } => ({
    strong: `Shown because ${name} chose to show it to friends.`,
    rest: "Nothing else about their training is shown.",
  }),
  friendLoadFailed: (name: string): string =>
    `Couldn't load what ${name} shows friends.`,

  // Your profile → What friends see (design §6.3).
  whatFriendsSee: "What friends see",
  change: "Change",
  nothingShown: {
    strong: "Friends see your name, username and bio.",
    rest: "Nothing about your training is shown.",
  },
  chooseWhatFriendsSee: "Choose what friends see",
  previewLoadFailed: "Couldn't load what friends see.",
} as const;
