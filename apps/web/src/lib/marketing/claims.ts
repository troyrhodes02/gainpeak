/**
 * The landing's claim ledger (Overload 2.0 D, spec §7; RD-D-63). Pure data.
 *
 * Every sentence on the landing that asserts something about the product
 * carries one or more of these ids (`claims` in `lib/marketing/copy.ts`).
 * Each row records its release dependency: what must ship to Production with
 * the landing for the claim to stay true there.
 *
 * - `shipped`: true on Production today.
 * - `2.0`: true with the Overload 2.0 web release.
 * - `2.0 + 9x` / `2.0 + 9z`: true with 2.0 and that migration.
 *
 * Every row that is not `shipped` has a typed fallback, which the runbook's
 * release step 1 applies in the release branch if a slice is held back:
 * reword the sentence, remove it, or hold the landing with the slices it
 * cannot be separated from (`inseparable`). `tests/unit/marketing-claims.test.ts`
 * keeps this file and the copy in step.
 */

export type ClaimId = `C${number}`;

export type ClaimDependency = "shipped" | "2.0" | "2.0 + 9x" | "2.0 + 9z";

export type ClaimFallback =
  | { kind: "reword"; text: string }
  | { kind: "remove" }
  | {
      kind: "inseparable";
      slices: readonly ("A1" | "A2" | "A3" | "A4" | "A6")[];
    };

export type ClaimRow = {
  id: ClaimId;
  dependency: ClaimDependency;
  /** Required for every row that is not "shipped" (RD-D-63). */
  fallback: ClaimFallback | null;
};

export const CLAIM_LEDGER: readonly ClaimRow[] = [
  // Hero (and the effort band, E7): Overload reads each set against your plan and makes the call.
  { id: "C1", dependency: "shipped", fallback: null },
  // Hero: the captures show the Layered Today.
  {
    id: "C2",
    dependency: "2.0",
    fallback: { kind: "inseparable", slices: ["A1", "A2", "A3"] },
  },
  // Today: the block's week, the deload week, the workout that's up.
  {
    id: "C3",
    dependency: "2.0",
    fallback: { kind: "inseparable", slices: ["A1", "A2", "A3"] },
  },
  // Today: the Progress Spotlight, best set on Free, trend and call with Pro.
  {
    id: "C4",
    dependency: "2.0",
    fallback: { kind: "inseparable", slices: ["A1", "A2", "A3"] },
  },
  // The call: the weight to try and the sets that earned it; hold and deload explained.
  { id: "C5", dependency: "shipped", fallback: null },
  // The call: Overload never changes your plan or your weights.
  { id: "C6", dependency: "shipped", fallback: null },
  // The log: weight and reps in the exercise card, last time beside them.
  {
    id: "C7",
    dependency: "2.0",
    fallback: { kind: "inseparable", slices: ["A1", "A2", "A3"] },
  },
  // The log: add an exercise to today's workout without changing the plan (A3b).
  { id: "C8", dependency: "2.0 + 9x", fallback: { kind: "remove" } },
  // The log: fix a finished workout; nothing changes until you save (RD-D-49).
  { id: "C9", dependency: "shipped", fallback: null },
  // Per gym: machine and cable weights per gym.
  { id: "C10", dependency: "shipped", fallback: null },
  // Friends: send a workout or a block; a copy, never weights, reps or history.
  { id: "C11", dependency: "shipped", fallback: null },
  // Friends: progress cards from a reached goal or a new best set (A4's shortcut).
  {
    id: "C12",
    dependency: "2.0",
    fallback: {
      kind: "reword",
      text: "Turn a reached goal or a finished workout into a progress card and share it where you like.",
    },
  },
  // Friends: the privacy line's title (C's "Shown to friends").
  {
    id: "C13",
    dependency: "2.0 + 9z",
    fallback: {
      kind: "reword",
      text: "Your training stays private. You choose what to share, and with whom.",
    },
  },
  // Friends: the privacy line's sub-line (C's three opt-in items).
  { id: "C14", dependency: "2.0 + 9z", fallback: { kind: "remove" } },
  // Help: search, how-tos, tours, the ? in a workout (A5).
  { id: "C15", dependency: "2.0", fallback: { kind: "remove" } },
  // The boundary: won't write your program, coach you, or run ads.
  { id: "C16", dependency: "shipped", fallback: null },
  // The boundary: private by default.
  { id: "C17", dependency: "shipped", fallback: null },
  // Plans: the Free list.
  { id: "C18", dependency: "shipped", fallback: null },
  // Plans: the Pro lines from capabilities, no import.
  { id: "C19", dependency: "shipped", fallback: null },
  // Plans: the availability line from the server's billing state.
  { id: "C20", dependency: "shipped", fallback: null },
  // Platforms: any modern browser, phone or desk.
  { id: "C21", dependency: "shipped", fallback: null },
  // Platforms: a private TestFlight beta for invited testers, not on the App Store.
  { id: "C22", dependency: "shipped", fallback: null },
  // Platforms: one account in both.
  { id: "C23", dependency: "shipped", fallback: null },
  // Platforms: your Free or Pro plan and billing are managed on the website.
  { id: "C24", dependency: "shipped", fallback: null },
  // Closing: keeps every set; on Pro, the call on your plan at your gym.
  { id: "C25", dependency: "shipped", fallback: null },
];
