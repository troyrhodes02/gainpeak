import { mobileRoute } from "@/lib/api/mobile/pipeline";
import { apiJson } from "@/lib/api/mobile/errors";
import { readJsonObject } from "@/lib/api/mobile/body";
import { submitEligibility } from "@/lib/data/eligibility";
import type { SubmitEligibilityResponseDto } from "@overload/shared/contracts/eligibility";

/**
 * POST /api/mobile/v1/me/eligibility (Launch readiness GAIN-376; spec §3):
 * an existing account confirms its age (once) and accepts the current Terms
 * and Privacy Policy. Safe to retry: the outcome is decided once and
 * acceptances are unique per version. The date of birth in the body is
 * checked and dropped; it is never stored or echoed.
 */
export const POST = mobileRoute(
  async ({ account, request }) => {
    const body = await readJsonObject(request, 4 * 1024);
    const eligibility = await submitEligibility(
      account,
      {
        birthDate: body.birthDate,
        guardianPermission: body.guardianPermission,
        acceptTermsVersion: body.acceptTermsVersion,
        acknowledgePrivacyVersion: body.acknowledgePrivacyVersion,
      },
      "ios",
    );
    const response: SubmitEligibilityResponseDto = { eligibility };
    return apiJson(response);
  },
  { eligibility: "exempt" },
);
