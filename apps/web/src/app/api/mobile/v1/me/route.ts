import { mobileRoute } from "@/lib/api/mobile/pipeline";
import { apiJson } from "@/lib/api/mobile/errors";
import { getMeView } from "@/lib/views/me";
import { enforcementMode, gateDecision } from "@/lib/accounts/eligibility-gate";

/**
 * GET /api/mobile/v1/me — the app's launch state (Pitch 21c spec §9.1):
 * profile, verified email, appearance, the resolved plan (displayed, never a
 * key to unlock anything), the tour, What's New, and the trial notice (never
 * purchasable). About the token's account only.
 *
 * Launch readiness (GAIN-376): also the account's age check and acceptance
 * state (`eligibility`; additive, an installed app ignores it), with
 * `blocking`: whether the server refuses this app's other requests until it
 * is finished (the same decision the gate makes), so the app shows its gate
 * exactly when the server enforces. Exempt from the eligibility gate, so an
 * app can always learn what it still needs.
 */
export const GET = mobileRoute(
  async ({ account, email, eligibility, eligibilityCapable }) =>
    apiJson({
      ...(await getMeView(account, email)),
      eligibility: {
        ...eligibility,
        blocking:
          gateDecision({
            state: eligibility.state,
            mode: enforcementMode(),
            client: eligibilityCapable ? "capable" : "legacy",
          }) !== "allow",
      },
    }),
  { eligibility: "exempt" },
);
