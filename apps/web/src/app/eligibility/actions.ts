"use server";

import { redirect } from "next/navigation";
import { composeBirthDate } from "@overload/shared/accounts/age";
import { DomainError } from "@/lib/actions/result";
import { submitEligibility } from "@/lib/data/eligibility";
import { requireAccountForEligibility } from "@/lib/data/account";
import type { EligibilityFieldErrors } from "@/components/auth/eligibility-fields";

export type EligibilityFormState = {
  fieldErrors: EligibilityFieldErrors;
  formError: string | null;
};

/**
 * The /eligibility gate's submit (Launch readiness GAIN-376; spec §3). The
 * account comes from the auth session; the date of birth is composed here,
 * passed once to submitEligibility, and never returned or logged.
 */
export async function submitEligibilityAction(
  _prev: EligibilityFormState,
  formData: FormData,
): Promise<EligibilityFormState> {
  const { account } = await requireAccountForEligibility();
  const get = (k: string) => formData.get(k);
  const typed = ["birthMonth", "birthDay", "birthYear"].some((k) =>
    String(get(k) ?? "").trim(),
  );
  let state;
  try {
    state = await submitEligibility(
      account,
      {
        birthDate:
          composeBirthDate(
            String(get("birthMonth") ?? ""),
            String(get("birthDay") ?? ""),
            String(get("birthYear") ?? ""),
          ) ?? (typed ? "invalid" : undefined),
        guardianPermission: get("guardianPermission") === "yes",
        acceptTermsVersion: get("acceptTerms"),
        acknowledgePrivacyVersion: get("acknowledgePrivacy"),
      },
      "web",
    );
  } catch (error) {
    if (error instanceof DomainError && error.code === "validation_error") {
      return { fieldErrors: error.details ?? {}, formError: null };
    }
    console.error(
      "eligibility: submit failed",
      error instanceof Error ? error.name : "unknown",
    );
    return {
      fieldErrors: {},
      formError: "Couldn't save that. Nothing was changed. Try again.",
    };
  }
  if (state.state === "under_13") redirect("/eligibility/unavailable");
  redirect("/");
}
