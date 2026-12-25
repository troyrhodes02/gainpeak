/**
 * Exercise History & PR Intelligence — the page's data contracts (spec §13).
 * Declared in a pure module so client islands (the trend chart) can import
 * them without pulling in the server-only read layer (history-queries.ts).
 */
import type { Capability } from "../billing/plans";
import type { PageMeta } from "../pagination/pager";
import type { SessionCallKind } from "./history";
import type { ProgressionTag, RecommendationDto } from "./types";
import type { LoadByUnitDto, WeightDto } from "../contracts/units";

export type { SessionCallKind } from "./history";

/** `global` for a gym-consistent exercise; a gym id, or `none`, for a machine. */
export type HistoryScopeDto = { key: string; label: string; archived: boolean };

export type SessionRowDto = {
  loggedExerciseId: string;
  loggedSessionId: string;
  dateIso: string;
  dateLabel: string;
  /** Set only for a gym-consistent exercise (a machine's scope is its gym). */
  gymName: string | null;
  gymArchived: boolean;
  /** `weight` (Weight Units, A4c §11.3): both units and the entered unit; unit-aware reads only. */
  workingSets: {
    weightLbs: number | null;
    weight?: WeightDto | null;
    reps: number;
    rir: number | null;
  }[];
  extraSets: {
    weightLbs: number | null;
    weight?: WeightDto | null;
    reps: number;
  }[];
  plannedSets: number;
  /** The planned exercise's name when a swap put this one in its place. */
  swappedFromName: string | null;
  /**
   * The workout this session belonged to ("Push"); null when it had none
   * (Prescription-Aware Intelligence). Its `call` was judged on that
   * workout's own comparable history.
   */
  sessionName: string | null;
  call: SessionCallKind;
};

export type RecordSetDto = {
  weightLbs: number;
  /** Weight Units (A4c §11.3): the weight in both units and its entered unit. Unit-aware reads only. */
  weight?: WeightDto;
  reps: number;
  dateIso: string;
  dateLabel: string;
};

export type ExerciseRecordsDto =
  | {
      kind: "loaded";
      bestSet: RecordSetDto;
      /**
       * Rounded estimate of the best set. Null when withheld on a Free account
       * (the e1RM estimate is Pro; the plain best set stays Free). Plans, Billing.
       */
      bestE1rm: number | null;
      /**
       * Weight Units (A4c §11.3): `bestE1rm` in each unit; null exactly when
       * `bestE1rm` is withheld. Unit-aware reads only.
       */
      bestE1rmByUnit?: LoadByUnitDto | null;
      heaviest: RecordSetDto;
      /**
       * The rep-record frontier. Null when withheld on a Free account (it is
       * Pro: `exercise_history_intelligence`, spec RD-1). Plans, Billing.
       */
      repRecords: RecordSetDto[] | null;
    }
  | {
      kind: "bodyweight";
      mostReps: { reps: number; dateIso: string; dateLabel: string };
    };

export type TrendPointDto = {
  dateIso: string;
  dateLabel: string;
  value: number;
  /**
   * Weight Units (A4c §11.3): `value` in each unit (e1RM and weight trends);
   * null on the reps trend. Unit-aware reads only.
   */
  valueByUnit?: LoadByUnitDto | null;
  scheduledDeload: boolean;
  /** The working sets behind the point, in the response's display unit. */
  setsLabel: string;
  /**
   * Speculative e1RM projected from this session's reported RIR (OVE-80), or
   * null when no set that session could project (no RIR, or 4+). Set only on
   * the e1RM trend; always null on the weight and reps trends. Presentation
   * only — never stored, never read by the engine, goals, or baselines.
   */
  projected?: number | null;
  /** Weight Units (A4c §11.3): `projected` in each unit (e1RM trend, unit-aware reads). */
  projectedByUnit?: LoadByUnitDto | null;
};

export type TrendDto = {
  points: TrendPointDto[];
  /** The latest point outside a scheduled-deload week (R29). */
  latest: number | null;
  /** Weight Units (A4c §11.3): `latest` in each unit; null on the reps trend. Unit-aware reads only. */
  latestByUnit?: LoadByUnitDto | null;
};

export type HistoryNextDto =
  | {
      kind: "call";
      tag: ProgressionTag | null;
      recommendation: RecommendationDto | null;
      insufficientNote: string | null;
    }
  | { kind: "no_gym" };

/**
 * "Next time" for one recurring workout of this exercise (Prescription-Aware
 * Intelligence §7.5): the call its card would give next.
 */
export type HistoryWorkoutNextDto = {
  sessionName: string;
  repRange: { min: number; max: number };
  next: HistoryNextDto;
};

export type ExerciseHistoryDto = {
  exerciseId: string;
  gymVariable: boolean;
  externalLoad: boolean;
  hasHistory: boolean;
  /** Machine/cable scopes, most recent first, "No gym recorded" last; [] otherwise. */
  scopes: HistoryScopeDto[];
  selectedScope: HistoryScopeDto | null;
  /**
   * The single call when the exercise has one recurring workout in scope;
   * null when it has two or more (each is in `nextByWorkout`), so an older
   * reader never shows one exercise-wide call that contradicts them.
   */
  next: HistoryNextDto | null;
  /** One entry per recurring workout (see HistoryWorkoutNextDto). */
  nextByWorkout: HistoryWorkoutNextDto[];
  records: ExerciseRecordsDto | null;
  trend: {
    e1rm: TrendDto | null;
    weight: TrendDto | null;
    reps: TrendDto | null;
  };
  sessions: {
    rows: SessionRowDto[];
    total: number;
    showingAll: boolean;
    /**
     * GainPeak 2.0 E5a (RD-E-70, RD-E-74): present only when the request
     * asked for a page (`sessionsPage`): `rows` is then that page, newest
     * first, and this says which. Absent from the legacy read (the recent
     * ten, or every session with `sessions=all`), so installed builds read
     * exactly what they always did.
     */
    page?: PageMeta;
  };
  /**
   * Plans, Billing: the Pro capability withheld on a Free account (null for
   * Pro, and null on Free when nothing was withheld — no history, or not
   * enough of it). Non-null means the page renders one upgrade note; the
   * Free-visible sessions, goals, reps trend, and heaviest/best-set records
   * still render.
   */
  locked: Capability | null;
};
