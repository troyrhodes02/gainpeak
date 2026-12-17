import {
  DELOAD_CONSECUTIVE_SESSIONS,
  PROGRESS_CONSECUTIVE_SESSIONS,
  STALL_WINDOW_SESSIONS,
} from "@overload/shared/progression/config";
import {
  evaluateReactiveDecision,
  type Performance,
  type ReactiveState,
} from "@overload/shared/progression/engine";
import { progressLoadIn } from "@overload/shared/progression/loads-by-unit";
import { buildRecommendation } from "@overload/shared/progression/recommendation";
import type {
  ProgressionTag,
  RecommendationDto,
} from "@overload/shared/progression/types";
import { formatPrescription } from "@overload/shared/plan/rep-target";
import { formatWeightLbs } from "@overload/shared/logging/weight";
import { formatWeightWithUnit } from "@overload/shared/units/format";
import { LANDING_SECTIONS } from "@/lib/marketing/copy";

/**
 * LANDING-02, the landing's progression demonstration (GainPeak 2.0 phase F,
 * brief §5; concepts.md §5). Pure, server-side, and on SAMPLE DATA ONLY: a
 * predetermined lifter's Barbell Bench Press with three selectable recent
 * histories. Each verdict is not written down here: it is computed by the
 * real shared engine (`evaluateReactiveDecision`) and worded by the one
 * recommendation builder (`buildRecommendation`), with the read layer's
 * rules for the printed weight (the top working set of the latest counted
 * session; `progressLoadIn` for Progress; none for a deload). So the demo
 * can never claim a call the product would not make.
 *
 * It runs on the server when a concept page renders: no engine code ships to
 * the browser, and no visitor data is read — there is none. Every visible
 * figure is labelled as an example (`DEMO_LABEL`). The call is a Pro
 * capability (progression_insights); the demo says so in the landing's own
 * words (the Plans title). invariant-guards.test.ts pins this module as the
 * engine's one caller outside the read layer, and that it reads no account.
 */

export type DemoScenarioId = "progress" | "hold" | "deload";

/** One logged rep count, marked against the planned range. */
export type DemoRep = {
  reps: number;
  /** At or above the top of the range, below the minimum, or neither. */
  mark: "top" | "below" | null;
};

export type DemoSession = {
  /** "Week 1" … the latest is "Last time". */
  label: string;
  /** "185 lb": the load of every working set in this sample session. */
  weightLabel: string;
  reps: DemoRep[];
  /**
   * What read this session: `call` for the two-session rule; `trend` for an
   * earlier session the e1RM stall check also read (a Progress call is
   * checked across the last STALL_WINDOW_SESSIONS before it stands); null
   * when nothing read it.
   */
  readBy: "call" | "trend" | null;
};

export type DemoScenario = {
  id: DemoScenarioId;
  /** The picker's label. */
  label: string;
  /** One plain line under the label: what the sample history shows. */
  hint: string;
  sessions: DemoSession[];
  /** The engine's call. */
  state: ReactiveState;
  /** The visible tag, as the app draws it: none for a plain hold. */
  tag: ProgressionTag | null;
  recommendation: RecommendationDto;
  /**
   * When the e1RM stall check read sessions the rule did not, one plain
   * sentence saying so (concepts.md §5): the demo shows every session the
   * verdict depended on. Null otherwise.
   */
  trendNote: string | null;
  /**
   * The action split around its number, so the number can roll in the demo's
   * odometer: `before + value + after === recommendation.action`. `value` is
   * null when the action carries no number (a deload names no amount).
   */
  action: { before: string; value: string | null; after: string };
  /** The live region's sentence when this scenario is chosen. */
  announcement: string;
};

export type ProgressionDemoData = {
  exercise: string;
  /** "3 sets · 6–8 reps". */
  prescription: string;
  repMin: number;
  repMax: number;
  /** The sample label, shown on every presentation of the demo. */
  label: string;
  /** Free/Pro, in the landing's own words. */
  planNote: string;
  scenarios: DemoScenario[];
};

export const DEMO_LABEL = "Example — sample numbers, not your data";

/** The sample: a free-weight lift, so one history serves every gym. */
export const DEMO_EXERCISE = {
  name: "Barbell Bench Press",
  plannedSets: 3,
  repMin: 6,
  repMax: 8,
} as const;

/** Weekly sample sessions, oldest first (no scheduled deload week among them). */
const DATES = ["2026-11-24", "2026-12-01", "2026-12-08"] as const;

type SampleSession = { weightLbs: number; reps: readonly number[] };

export const DEMO_SAMPLES: Record<
  DemoScenarioId,
  { label: string; hint: string; sessions: readonly SampleSession[] }
> = {
  progress: {
    label: "Progress",
    hint: "All sets at the top, twice",
    sessions: [
      { weightLbs: 180, reps: [8, 8, 8] },
      { weightLbs: 185, reps: [8, 8, 8] },
      { weightLbs: 185, reps: [8, 8, 8] },
    ],
  },
  hold: {
    label: "Hold",
    hint: "At the top once",
    sessions: [
      { weightLbs: 180, reps: [8, 8, 8] },
      { weightLbs: 185, reps: [8, 7, 7] },
      { weightLbs: 185, reps: [8, 8, 8] },
    ],
  },
  deload: {
    label: "Deload",
    hint: "Below the range, twice",
    sessions: [
      { weightLbs: 185, reps: [8, 8, 7] },
      { weightLbs: 185, reps: [6, 5, 5] },
      { weightLbs: 185, reps: [6, 5, 4] },
    ],
  },
};

export const DEMO_ORDER: readonly DemoScenarioId[] = [
  "progress",
  "hold",
  "deload",
];

/** The sample sessions as the engine's performances (complete, finished). */
export function samplePerformances(
  sessions: readonly SampleSession[],
): Performance[] {
  return sessions.map((s, i) => ({
    loggedExerciseId: `sample-${i + 1}`,
    dateIso: DATES[i] ?? DATES[DATES.length - 1],
    week: i + 1,
    scheduledDeload: false,
    gymId: null,
    complete: true,
    finished: true,
    repMin: DEMO_EXERCISE.repMin,
    repMax: DEMO_EXERCISE.repMax,
    workingSets: s.reps.map((reps, n) => ({
      setNumber: n + 1,
      weightLbs: s.weightLbs,
      reps,
      rir: null,
    })),
  }));
}

/** The app's tag for a call (the read layer's `toTag`): none for a hold. */
function tagFor(state: ReactiveState): ProgressionTag | null {
  return state === "progress" || state === "deload" || state === "stalled"
    ? state
    : null;
}

/** The call and its words for one sample history, from the real engine. */
export function evaluateSample(sessions: readonly SampleSession[]) {
  const perfs = samplePerformances(sessions);
  const decision = evaluateReactiveDecision(perfs);
  const top = decision.latestTopLoadLbs;
  const progressLoad =
    decision.state === "progress" && top !== null
      ? progressLoadIn({ lbs: top, kg: null }, "lb")
      : null;
  // As the read layer: a hold prints the working weight it judged; Progress
  // prints the suggestion; a deload and a reassess print none (R7, RD-5).
  const workingWeight =
    (decision.state === "hold" || decision.state === "stalled") &&
    decision.evidence.kind !== "reassess"
      ? top
      : null;
  const recommendation = buildRecommendation({
    scheduledDeload: false,
    state: decision.state,
    rirEffect: decision.rirEffect,
    evidence: decision.evidence,
    externalLoad: true,
    workingWeightLbs: workingWeight,
    progressLoadLbs: progressLoad,
    unit: "lb",
    gymName: null,
    latestIsLastTime: true,
    referenceIso: perfs[perfs.length - 1]?.dateIso ?? "",
    when: "next",
  });
  return {
    decision,
    recommendation,
    printedWeight: progressLoad ?? workingWeight,
  };
}

/** Split an action around its printed number (for the odometer). */
export function splitAction(
  action: string,
  value: number | null,
): DemoScenario["action"] {
  if (value === null) return { before: action, value: null, after: "" };
  const number = formatWeightLbs(value);
  const at = action.indexOf(formatWeightWithUnit(value, "lb"));
  if (at < 0) return { before: action, value: null, after: "" };
  return {
    before: action.slice(0, at),
    value: number,
    after: action.slice(at + number.length),
  };
}

function scenario(id: DemoScenarioId): DemoScenario {
  const sample = DEMO_SAMPLES[id];
  const { decision, recommendation, printedWeight } = evaluateSample(
    sample.sessions,
  );
  if (!recommendation) {
    throw new Error(`The ${id} sample has too little history for a call`);
  }
  const window = Math.max(
    PROGRESS_CONSECUTIVE_SESSIONS,
    DELOAD_CONSECUTIVE_SESSIONS,
  );
  const last = sample.sessions.length - 1;
  // The engine's stall gate (engine.ts): a raw Progress (and so a final
  // Progress or Stalled call) on a loaded lift with a full window compares
  // the e1RM of the window's first and last sessions.
  const trendChecked =
    (decision.state === "progress" || decision.state === "stalled") &&
    sample.sessions.length >= STALL_WINDOW_SESSIONS;
  const label = (i: number) => (i === last ? "Last time" : `Week ${i + 1}`);
  const readBy = (i: number): DemoSession["readBy"] =>
    i > last - window
      ? "call"
      : trendChecked && i > last - STALL_WINDOW_SESSIONS
        ? "trend"
        : null;
  const trendLabels = sample.sessions
    .map((_, i) => (readBy(i) === "trend" ? label(i) : null))
    .filter((x): x is string => x !== null);
  const trendNote =
    trendLabels.length === 0
      ? null
      : decision.state === "progress"
        ? `The trend check also reads ${trendLabels.join(" and ")}: the estimated one-rep max rose across the last ${STALL_WINDOW_SESSIONS} sessions, so this is not a stall.`
        : `The trend check also reads ${trendLabels.join(" and ")}: the estimated one-rep max did not rise across the last ${STALL_WINDOW_SESSIONS} sessions.`;
  const sessions: DemoSession[] = sample.sessions.map((s, i) => ({
    label: label(i),
    weightLabel: formatWeightWithUnit(s.weightLbs, "lb"),
    readBy: readBy(i),
    reps: s.reps.map((reps) => ({
      reps,
      mark:
        reps >= DEMO_EXERCISE.repMax
          ? "top"
          : reps < DEMO_EXERCISE.repMin
            ? "below"
            : null,
    })),
  }));
  return {
    id,
    label: sample.label,
    hint: sample.hint,
    sessions,
    state: decision.state,
    tag: tagFor(decision.state),
    recommendation,
    trendNote,
    action: splitAction(recommendation.action, printedWeight),
    announcement: `Example: ${sample.label}. ${recommendation.action}. Why: ${recommendation.evidence}.${trendNote ? ` ${trendNote}` : ""}`,
  };
}

/** The demo's three scenarios, computed now by the real engine. */
export function buildProgressionDemo(): ProgressionDemoData {
  return {
    exercise: DEMO_EXERCISE.name,
    prescription: formatPrescription({
      plannedSets: DEMO_EXERCISE.plannedSets,
      targetRepMin: DEMO_EXERCISE.repMin,
      targetRepMax: DEMO_EXERCISE.repMax,
    }),
    repMin: DEMO_EXERCISE.repMin,
    repMax: DEMO_EXERCISE.repMax,
    label: DEMO_LABEL,
    planNote: LANDING_SECTIONS.plans.title,
    scenarios: DEMO_ORDER.map(scenario),
  };
}
