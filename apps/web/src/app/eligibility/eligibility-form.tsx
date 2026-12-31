"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  checkEligibilityForm,
  ELIGIBILITY_FIELD_IDS,
  EligibilityFields,
  type EligibilityFieldErrors,
} from "@/components/auth/eligibility-fields";
import { useDeviceTimeZone } from "@/lib/accounts/use-device-time-zone";
import { GUARDIAN_REQUIRED } from "@overload/shared/accounts/age";
import { submitEligibilityAction, type EligibilityFormState } from "./actions";

const initial: EligibilityFormState = { fieldErrors: {}, formError: null };
const ORDER = ["birthDate", "guardianPermission", "terms", "privacy"] as const;

export function EligibilityForm({
  askAge,
  askGuardian,
  termsVersion,
  privacyVersion,
  timeZone: accountZone,
}: {
  askAge: boolean;
  askGuardian: boolean;
  termsVersion: string;
  privacyVersion: string;
  timeZone: string;
}) {
  const [state, formAction, isPending] = useActionState(
    submitEligibilityAction,
    initial,
  );
  const [clientErrors, setClientErrors] = useState<EligibilityFieldErrors>({});
  const deviceZone = useDeviceTimeZone();
  const timeZone = accountZone || deviceZone || "UTC";
  const errors = { ...state.fieldErrors, ...clientErrors };

  useEffect(() => {
    const first = ORDER.find((f) => state.fieldErrors[f]);
    if (first) document.getElementById(ELIGIBILITY_FIELD_IDS[first])?.focus();
  }, [state]);

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const found = checkEligibilityForm(data, askAge, timeZone);
        if (
          !askAge &&
          askGuardian &&
          data.get("guardianPermission") !== "yes"
        ) {
          found.guardianPermission = GUARDIAN_REQUIRED;
        }
        setClientErrors(found);
        const first = ORDER.find((f) => found[f]);
        if (first) {
          document.getElementById(ELIGIBILITY_FIELD_IDS[first])?.focus();
          return;
        }
        startTransition(() => formAction(data));
      }}
    >
      <EligibilityFields
        askAge={askAge}
        askGuardian={askGuardian}
        termsVersion={termsVersion}
        privacyVersion={privacyVersion}
        errors={errors}
        timeZone={timeZone}
        onChange={(f) => setClientErrors((e) => ({ ...e, [f]: undefined }))}
      />
      {state.formError ? (
        <Alert variant="destructive">
          <AlertDescription>{state.formError}</AlertDescription>
        </Alert>
      ) : null}
      <Button type="submit" className="h-11 w-full" disabled={isPending}>
        {isPending ? "Saving…" : "Continue"}
      </Button>
    </form>
  );
}
