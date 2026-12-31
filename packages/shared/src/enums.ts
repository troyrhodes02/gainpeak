/**
 * The enum registry (Pitch 21b; mobile audit D-6). Prisma's schema is the
 * authority for every enum's values; the shared package cannot import Prisma,
 * so each enum a client needs is written here once, as an `as const` tuple
 * plus its union type. A web test (apps/web/tests/unit/enum-parity.test.ts)
 * checks every tuple against `Prisma.$Enums` and fails when Prisma gains an
 * enum that is in neither this registry nor its list of web-only enums.
 *
 * Tuples that already had a home in a domain module are re-exported from it
 * (one definition each); the rest are defined here.
 */
import { APPEARANCES } from "./appearance/appearance";
import { EQUIPMENT_TYPES, MUSCLE_GROUPS } from "./exercises/taxonomy";
import { FEEDBACK_CATEGORIES } from "./feedback/validation";
import { SPLIT_TYPES } from "./plan/presets";
import { WEIGHT_UNITS } from "./units/weight-unit";

export { APPEARANCES, type Appearance } from "./appearance/appearance";
export {
  EQUIPMENT_TYPES,
  MUSCLE_GROUPS,
  type EquipmentValue,
  type MuscleGroupValue,
} from "./exercises/taxonomy";
export {
  FEEDBACK_CATEGORIES,
  type FeedbackCategoryValue,
} from "./feedback/validation";
export { SPLIT_TYPES, type SplitTypeValue } from "./plan/presets";
export { WEIGHT_UNITS, type WeightUnit } from "./units/weight-unit";

export const MESOCYCLE_STATUSES = ["draft", "active", "archived"] as const;
export type MesocycleStatusValue = (typeof MESOCYCLE_STATUSES)[number];

export const GOAL_STATUSES = ["active", "archived"] as const;
export type GoalStatusValue = (typeof GOAL_STATUSES)[number];

export const GOAL_ARCHIVE_REASONS = ["completed", "manual"] as const;
export type GoalArchiveReasonValue = (typeof GOAL_ARCHIVE_REASONS)[number];

export const LOGGED_SESSION_STATUSES = ["in_progress", "complete"] as const;
export type LoggedSessionStatusValue = (typeof LOGGED_SESSION_STATUSES)[number];

/** What a logged workout records: a planned occurrence, or a Wing-It workout (Pitch 25). */
export const LOGGED_SESSION_KINDS = ["planned", "wing_it"] as const;
export type LoggedSessionKindValue = (typeof LOGGED_SESSION_KINDS)[number];

export const MISSED_DAY_OUTCOMES = [
  "logged_late",
  "shifted",
  "skipped",
] as const;
export type MissedDayOutcomeValue = (typeof MISSED_DAY_OUTCOMES)[number];
/** The outcomes a missed-day resolution records ("log it late" starts a workout instead). */
export type ResolvableMissedDayOutcome = Exclude<
  MissedDayOutcomeValue,
  "logged_late"
>;

export const PLANS = ["free", "pro"] as const;
export type PlanValue = (typeof PLANS)[number];

export const TOUR_OUTCOMES = ["completed", "skipped"] as const;
export type TourOutcomeValue = (typeof TOUR_OUTCOMES)[number];

/** What a workout share holds (Pitch 27): a template, or a finished workout's structure. */
export const WORKOUT_SHARE_KINDS = ["template", "structure", "block"] as const;
export type WorkoutShareKindValue = (typeof WORKOUT_SHARE_KINDS)[number];

/** Pitch 27B: who may send an account workouts. */
export const INCOMING_SHARE_POLICIES = ["anyone", "friends", "nobody"] as const;
export type IncomingSharePolicyValue = (typeof INCOMING_SHARE_POLICIES)[number];

/** Pitch 27B: a request, or an accepted friendship. */
export const FRIENDSHIP_STATUSES = ["pending", "accepted"] as const;

/** Pitch 27B: a direct share invitation's lifecycle. */
export const SHARE_INVITATION_STATUSES = [
  "pending",
  "accepted",
  "declined",
  "withdrawn",
] as const;
export type ShareInvitationStatusValue =
  (typeof SHARE_INVITATION_STATUSES)[number];

/**
 * Overload 2.0 C (9z): who sees one showcase category. Only me by default;
 * there is no Public (spec RD-C-11).
 */
export const PROFILE_VISIBILITIES = ["only_me", "friends"] as const;
export type ProfileVisibilityValue = (typeof PROFILE_VISIBILITIES)[number];

export const ACCOUNT_STATUSES = ["active", "suspended"] as const;
export type AccountStatusValue = (typeof ACCOUNT_STATUSES)[number];

/** Launch readiness (GAIN-376/377, migrations a0/a1). */
export const AGE_ELIGIBILITIES = ["adult", "minor", "under_13"] as const;
export type AgeEligibilityValue = (typeof AGE_ELIGIBILITIES)[number];
export const LEGAL_DOCUMENTS = ["terms", "privacy"] as const;
export type LegalDocumentValue = (typeof LEGAL_DOCUMENTS)[number];
export const CLIENT_KINDS = ["web", "ios"] as const;
export type ClientKindValue = (typeof CLIENT_KINDS)[number];
export const REPORT_TARGET_KINDS = [
  "profile",
  "invitation",
  "share_link",
] as const;
export type ReportTargetKindValue = (typeof REPORT_TARGET_KINDS)[number];
export const REPORT_REASONS = [
  "harassment",
  "hate",
  "sexual",
  "impersonation",
  "spam",
  "other",
] as const;
export type ReportReasonValue = (typeof REPORT_REASONS)[number];
export const REPORT_STATUSES = ["open", "upheld", "dismissed"] as const;
export type ReportStatusValue = (typeof REPORT_STATUSES)[number];

/**
 * Every shared enum by its Prisma enum name. The parity test walks this map;
 * adding a Prisma enum a client needs means adding it here.
 */
export const SHARED_ENUMS = {
  MesocycleStatus: MESOCYCLE_STATUSES,
  SplitType: SPLIT_TYPES,
  GoalStatus: GOAL_STATUSES,
  GoalArchiveReason: GOAL_ARCHIVE_REASONS,
  LoggedSessionStatus: LOGGED_SESSION_STATUSES,
  LoggedSessionKind: LOGGED_SESSION_KINDS,
  MissedDayOutcome: MISSED_DAY_OUTCOMES,
  MuscleGroup: MUSCLE_GROUPS,
  Equipment: EQUIPMENT_TYPES,
  Appearance: APPEARANCES,
  Plan: PLANS,
  TourOutcome: TOUR_OUTCOMES,
  AccountStatus: ACCOUNT_STATUSES,
  FeedbackCategory: FEEDBACK_CATEGORIES,
  WorkoutShareKind: WORKOUT_SHARE_KINDS,
  IncomingSharePolicy: INCOMING_SHARE_POLICIES,
  FriendshipStatus: FRIENDSHIP_STATUSES,
  ShareInvitationStatus: SHARE_INVITATION_STATUSES,
  ProfileVisibility: PROFILE_VISIBILITIES,
  WeightUnit: WEIGHT_UNITS,
  AgeEligibility: AGE_ELIGIBILITIES,
  LegalDocument: LEGAL_DOCUMENTS,
  ClientKind: CLIENT_KINDS,
  ReportTargetKind: REPORT_TARGET_KINDS,
  ReportReason: REPORT_REASONS,
  ReportStatus: REPORT_STATUSES,
} as const;
