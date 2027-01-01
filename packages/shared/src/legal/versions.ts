/**
 * Legal document versions (Launch readiness GAIN-376; owner decisions D-6,
 * D-12, D-16). A version is the document's publication date ("YYYY-MM-DD"),
 * shown as "Last updated" on its page and stored with each acceptance.
 *
 * - `*_VERSION` is the current text. A non-material edit moves only this.
 * - `*_REQUIRED_VERSION` is the oldest acceptance still valid. A material
 *   change moves it 30 days after notice (D-6); every account with an older
 *   acceptance is then asked to accept again.
 *
 * RELEASE STEP (runbook): the Production release sets all four to the actual
 * Production publication date (D-16): 2027-01-01, set by the owner for the
 * launch release (GAIN-376).
 */
import { PUBLIC_SITE_ORIGIN } from "../site/origin";
import { PRIVACY_POLICY_PATH } from "./privacy";

export const TERMS_PATH = "/terms";
export const TERMS_URL = `${PUBLIC_SITE_ORIGIN}${TERMS_PATH}`;

export const TERMS_VERSION = "2027-01-01";
export const TERMS_REQUIRED_VERSION = "2027-01-01";
export const PRIVACY_VERSION = "2027-01-01";
export const PRIVACY_REQUIRED_VERSION = "2027-01-01";

export { PRIVACY_POLICY_PATH };

/** A version string is a date, so string order is date order. */
export function meetsVersion(accepted: string, required: string): boolean {
  return accepted >= required;
}
