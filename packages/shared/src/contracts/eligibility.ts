/**
 * Age eligibility and legal acceptance on the wire (Launch readiness
 * GAIN-376; migration-proposal.md §3). Additive within API v1: an installed
 * app ignores the new `eligibility` field on /me.
 */

/**
 * The capability header (owner decision R-2; spec RD-1). An app that can show
 * the eligibility flow sends `X-Overload-Client-Capabilities: eligibility-v1`.
 * It is NEVER trusted for access: it only chooses how an incomplete account
 * is answered (403 the app can act on, instead of the legacy treatment).
 * Omitting it never grants more than a legacy build gets.
 */
export const CLIENT_CAPABILITIES_HEADER = "X-Overload-Client-Capabilities";
export const ELIGIBILITY_CAPABILITY = "eligibility-v1";

/** Whether a capabilities header value declares `capability`. */
export function hasCapability(
  header: string | null | undefined,
  capability: string,
): boolean {
  if (!header || header.length > 256) return false;
  return header
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .includes(capability);
}

export type EligibilityState = "complete" | "required" | "under_13";
export type EligibilityNeed = "age" | "guardian" | "terms" | "privacy";

export type EligibilityDto = {
  state: EligibilityState;
  /** What this account still has to give; empty when complete or under 13. */
  needs: EligibilityNeed[];
  /** The versions an acceptance must name now. */
  termsVersion: string;
  privacyVersion: string;
  /**
   * On `GET /me` only: whether the server refuses this app's other requests
   * until the account finishes (or, under 13, always). The app shows its
   * gate exactly when this is true. Absent elsewhere.
   */
  blocking?: boolean;
};

/** `POST /me/eligibility` (and the same fields on sign-up). */
export type EligibilitySubmission = {
  /** "YYYY-MM-DD"; checked once and never stored or echoed. */
  birthDate?: string;
  guardianPermission?: boolean;
  acceptTermsVersion: string;
  acknowledgePrivacyVersion: string;
};

export type SubmitEligibilityResponseDto = { eligibility: EligibilityDto };
