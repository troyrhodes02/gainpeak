/**
 * The App Store screenshot package (GAIN-384): the sequence, the copy and the
 * output geometry. Pure data and pure checks, so the unit test reads them
 * (tests/unit/appstore-shots.test.ts). Operator tooling only: never imported
 * by `src/`, nothing here ships in the app or the website.
 *
 * Every frame is a genuine native capture from the iOS simulator (capture.ts)
 * placed, unaltered apart from uniform scaling, under a headline (compose.ts).
 * Nothing in the app's interface is drawn, edited or retouched.
 */

/** App Store Connect, iPhone 6.3" (Dynamic Island, medium): one size for all. */
export const OUTPUT = { width: 1206, height: 2622 } as const;

/** The simulator whose native screenshot is exactly OUTPUT (iPhone 18 Pro). */
export const CAPTURE_DEVICE = "iPhone 18 Pro";

export type Appearance = "light" | "dark";

export type Shot = {
  /** Upload order, 1-based. */
  order: number;
  /** File stem: raw/<id>.png in, <order>-<id>.png out. */
  id: string;
  /** One line, ideally; at most two at the composed size. */
  headline: string;
  /** One short supporting sentence; it may wrap to two balanced lines. */
  subline: string;
  /** The app's appearance in the capture, and the frame's background. */
  appearance: Appearance;
  /** What the capture shows, for the contact sheet and the README. */
  screen: string;
};

export const SHOTS: readonly Shot[] = [
  {
    order: 1,
    id: "today",
    headline: "Know what to lift today.",
    subline: "Training recommendations based on your own logged sets.",
    appearance: "light",
    screen: "Today: Upper A with its calls (progress, deload, hold)",
  },
  {
    order: 2,
    id: "call",
    headline: "Progress, hold or deload.",
    subline: "A recommendation for each lift, with the reason why.",
    appearance: "dark",
    screen: "Exercise history: Next time and the call's evidence",
  },
  {
    order: 3,
    id: "workout",
    headline: "Make every set count.",
    subline: "Log weight, reps and effort with less typing.",
    appearance: "light",
    screen: "The workout: the call, a logged set and the next set",
  },
  {
    order: 4,
    id: "plan",
    headline: "Your training. Your plan.",
    subline: "Build your own blocks, sessions and deload weeks.",
    appearance: "dark",
    screen: "Plan: Strength Block 2, week 4 of 6, and its sessions",
  },
  {
    order: 5,
    id: "trend",
    headline: "See how far you've come.",
    subline: "An estimated 1RM trend for every lift you log.",
    appearance: "light",
    screen: "Exercise history: the estimated 1RM trend",
  },
  {
    order: 6,
    id: "goals",
    headline: "Reach your potential.",
    subline: "Target a weight and reps. See how close you are.",
    appearance: "dark",
    screen: "Goals: three lift targets with their progress",
  },
];

/**
 * Claims the copy must never make (product boundaries in CLAUDE.md: no
 * program generation, no AI coach, no medical or guaranteed-result claims).
 */
export const FORBIDDEN_COPY: readonly RegExp[] = [
  /\bAI\b/i,
  /\bcoach/i,
  /\bgenerat/i,
  /\bprogram(s|me)? for you\b/i,
  /\bguarantee/i,
  /\bbest\b/i,
  /#1|number one/i,
  /\bfree\b/i,
  /\bmedical\b|\binjur/i,
];

/** Problems with the sequence; empty when it is fit to compose. */
export function sequenceProblems(shots: readonly Shot[]): string[] {
  const problems: string[] = [];
  if (shots.length < 6 || shots.length > 8)
    problems.push(`expected 6 to 8 shots, found ${shots.length}`);
  shots.forEach((s, i) => {
    if (s.order !== i + 1)
      problems.push(`${s.id}: order ${s.order} ≠ ${i + 1}`);
    if (!/^[a-z][a-z-]*$/.test(s.id)) problems.push(`${s.id}: bad id`);
    if (s.headline.length > 30)
      problems.push(`${s.id}: headline over 30 characters`);
    if (s.subline.length > 60)
      problems.push(`${s.id}: subline over 60 characters`);
    for (const re of FORBIDDEN_COPY)
      if (re.test(s.headline) || re.test(s.subline))
        problems.push(`${s.id}: copy matches ${re}`);
  });
  if (new Set(shots.map((s) => s.id)).size !== shots.length)
    problems.push("duplicate ids");
  return problems;
}

/** The output file name for a shot. */
export function outputName(shot: Shot): string {
  return `${String(shot.order).padStart(2, "0")}-${shot.id}.png`;
}

/** Reads a PNG's width and height from its IHDR chunk. */
export function pngSize(bytes: Uint8Array): { width: number; height: number } {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (!sig.every((b, i) => bytes[i] === b)) throw new Error("not a PNG");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

/** PNG colour type (IHDR byte 25): 2 = RGB, 6 = RGBA. */
export function pngColorType(bytes: Uint8Array): number {
  return bytes[25];
}
