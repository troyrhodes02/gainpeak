import type {
  EligibilityDto,
  EligibilityNeed,
} from "@overload/shared/contracts/eligibility";
import {
  meetsVersion,
  PRIVACY_REQUIRED_VERSION,
  PRIVACY_VERSION,
  TERMS_REQUIRED_VERSION,
  TERMS_VERSION,
} from "@overload/shared/legal/versions";
import type { AgeEligibilityValue } from "@overload/shared/enums";

/**
 * Eligibility state and the enforcement decision (Launch readiness GAIN-376;
 * spec §2, §4). Pure: no I/O, so the web gate, the mobile pipeline and the
 * tests share one rule table.
 */

/** The profile facts the state is computed from (never a date of birth). */
export type EligibilityFacts = {
  ageEligibility: AgeEligibilityValue | null;
  guardianPermissionAt: Date | null;
  /** Documents with an acceptance at or above their REQUIRED version. */
  accepted: ReadonlySet<"terms" | "privacy">;
};

/**
 * The Prisma `select` for the acceptances that still count: one query with
 * the account state, no extra round trip.
 */
export const CURRENT_ACCEPTANCES_SELECT = {
  where: {
    OR: [
      { document: "terms" as const, version: { gte: TERMS_REQUIRED_VERSION } },
      {
        document: "privacy" as const,
        version: { gte: PRIVACY_REQUIRED_VERSION },
      },
    ],
  },
  select: { document: true as const, version: true as const },
};

export function acceptedSet(
  rows: readonly { document: "terms" | "privacy"; version: string }[],
): Set<"terms" | "privacy"> {
  const out = new Set<"terms" | "privacy">();
  for (const r of rows) {
    const required =
      r.document === "terms"
        ? TERMS_REQUIRED_VERSION
        : PRIVACY_REQUIRED_VERSION;
    if (meetsVersion(r.version, required)) out.add(r.document);
  }
  return out;
}

export function eligibilityState(facts: EligibilityFacts): EligibilityDto {
  const versions = {
    termsVersion: TERMS_VERSION,
    privacyVersion: PRIVACY_VERSION,
  };
  if (facts.ageEligibility === "under_13") {
    return { state: "under_13", needs: [], ...versions };
  }
  const needs: EligibilityNeed[] = [];
  if (facts.ageEligibility === null) needs.push("age");
  if (facts.ageEligibility === "minor" && !facts.guardianPermissionAt) {
    needs.push("guardian");
  }
  if (!facts.accepted.has("terms")) needs.push("terms");
  if (!facts.accepted.has("privacy")) needs.push("privacy");
  return {
    state: needs.length === 0 ? "complete" : "required",
    needs,
    ...versions,
  };
}

/* --------------------------------------------------------- enforcement */

export type EnforcementMode = "off" | "current" | "all";
const ENFORCEMENT_VAR = "OVERLOAD_ELIGIBILITY_ENFORCEMENT";
let warned = false;

/**
 * The switch (spec §4). Only the exact values "current" and "all" enforce;
 * unset or anything else is "off" — a typo must never lock every account out
 * of its own training history. An invalid value logs the variable NAME once.
 */
export function enforcementMode(
  env: Record<string, string | undefined> = process.env,
): EnforcementMode {
  const raw = env[ENFORCEMENT_VAR];
  if (raw === "current" || raw === "all") return raw;
  if (raw !== undefined && raw !== "" && raw !== "off" && !warned) {
    warned = true;
    console.error(
      `eligibility: ${ENFORCEMENT_VAR} is not off|current|all; using off`,
    );
  }
  return "off";
}

export type GateDecision =
  "allow" | "eligibility_required" | "age_ineligible" | "upgrade_required";

/**
 * The rule table (spec §4). `client` is "capable" only when the app declared
 * the eligibility capability; the header is never trusted for access — a
 * legacy client is never answered more permissively than in this table, and
 * an account recorded as under 13 is restricted in every mode (RD-3).
 */
export function gateDecision(input: {
  state: EligibilityDto["state"];
  mode: EnforcementMode;
  client: "web" | "capable" | "legacy";
  exempt?: boolean;
}): GateDecision {
  const { state, mode, client } = input;
  if (state === "complete" || input.exempt) return "allow";
  if (state === "under_13") {
    return client === "legacy" ? "upgrade_required" : "age_ineligible";
  }
  if (mode === "off") return "allow";
  if (client === "legacy") return mode === "all" ? "upgrade_required" : "allow";
  return "eligibility_required";
}

/**
 * Whether a sign-up must carry the eligibility fields (spec §4). The web and
 * a capable app always send them. A legacy app is refused with 426 while
 * enforcement is on (RD-2), so leaving the header out can never create an
 * unchecked account.
 */
export function signupEligibility(
  client: "web" | "capable" | "legacy",
  mode: EnforcementMode,
): "required" | "skip" | "upgrade_required" {
  if (client !== "legacy") return "required";
  return mode === "off" ? "skip" : "upgrade_required";
}
