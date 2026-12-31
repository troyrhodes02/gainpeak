"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import {
  BIRTH_DATE_HELP,
  checkBirthDate,
  composeBirthDate,
  GUARDIAN_LABEL,
  GUARDIAN_REQUIRED,
  PRIVACY_REQUIRED,
  TERMS_REQUIRED,
} from "@overload/shared/accounts/age";
import { todayIso } from "@overload/shared/plan/calendar";
import {
  PRIVACY_POLICY_PATH,
  TERMS_PATH,
} from "@overload/shared/legal/versions";

/**
 * The age check and acknowledgement fields (Launch readiness design §1–§2),
 * shared by sign-up and the /eligibility gate. Three empty numeric fields: no
 * default date and no picker that starts at an eligible year (a neutral age
 * screen). The guardian line appears only when the typed date is a minor's;
 * the server decides either way. The checkbox values are the document
 * versions the page showed, so the server records exactly what was accepted.
 */

export type EligibilityFieldErrors = Partial<
  Record<"birthDate" | "guardianPermission" | "terms" | "privacy", string>
>;

/** Field ids, for focusing the first problem. */
export const ELIGIBILITY_FIELD_IDS = {
  birthDate: "birthMonth",
  guardianPermission: "guardianPermission",
  terms: "acceptTerms",
  privacy: "acknowledgePrivacy",
} as const;

const checkboxClass =
  "mt-0.5 size-5 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function ErrorLine({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} role="alert" className="text-sm text-destructive">
      {message}
    </p>
  ) : null;
}

/** Whether the three typed fields are a minor's date today (client hint). */
function typedMinor(
  month: string,
  day: string,
  year: string,
  timeZone: string,
): boolean {
  const iso = composeBirthDate(month, day, year);
  if (!iso) return false;
  const r = checkBirthDate(iso, todayIso(timeZone));
  return r.ok && r.ageClass === "minor";
}

export function EligibilityFields({
  askAge,
  askGuardian = false,
  termsVersion,
  privacyVersion,
  errors,
  timeZone,
  onChange,
}: {
  /** The account has no recorded age outcome yet. */
  askAge: boolean;
  /** A recorded minor still needs the permission line. */
  askGuardian?: boolean;
  termsVersion: string;
  privacyVersion: string;
  errors: EligibilityFieldErrors;
  timeZone: string;
  onChange?: (field: keyof EligibilityFieldErrors) => void;
}) {
  const [month, setMonth] = useState("");
  const [day, setDay] = useState("");
  const [year, setYear] = useState("");
  const showGuardian =
    askGuardian || (askAge && typedMinor(month, day, year, timeZone));
  const dateField = (
    id: string,
    label: string,
    placeholder: string,
    value: string,
    set: (v: string) => void,
    max: number,
    autoComplete: string,
    width: string,
  ) => (
    <div className={`space-y-1 ${width}`}>
      <label htmlFor={id} className="text-sm text-muted-foreground">
        {label}
      </label>
      <Input
        id={id}
        name={id}
        inputMode="numeric"
        autoComplete={autoComplete}
        placeholder={placeholder}
        maxLength={max}
        value={value}
        onChange={(e) => {
          set(e.target.value.replace(/\D/g, "").slice(0, max));
          onChange?.("birthDate");
        }}
        className="h-11 aria-invalid:border-destructive"
        aria-invalid={Boolean(errors.birthDate)}
        aria-describedby={`birthDate-help${errors.birthDate ? " birthDate-error" : ""}`}
      />
    </div>
  );

  return (
    <div className="space-y-4">
      {askAge ? (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Date of birth</legend>
          <div className="flex gap-2">
            {dateField(
              "birthMonth",
              "Month",
              "MM",
              month,
              setMonth,
              2,
              "bday-month",
              "w-20",
            )}
            {dateField(
              "birthDay",
              "Day",
              "DD",
              day,
              setDay,
              2,
              "bday-day",
              "w-20",
            )}
            {dateField(
              "birthYear",
              "Year",
              "YYYY",
              year,
              setYear,
              4,
              "bday-year",
              "w-28",
            )}
          </div>
          <p id="birthDate-help" className="text-sm text-muted-foreground">
            {BIRTH_DATE_HELP}
          </p>
          <ErrorLine id="birthDate-error" message={errors.birthDate} />
        </fieldset>
      ) : null}

      {showGuardian ? (
        <div className="space-y-1">
          <label className="flex items-start gap-3 text-sm">
            <input
              id="guardianPermission"
              name="guardianPermission"
              type="checkbox"
              value="yes"
              className={checkboxClass}
              aria-invalid={Boolean(errors.guardianPermission)}
              onChange={() => onChange?.("guardianPermission")}
            />
            <span>{GUARDIAN_LABEL}</span>
          </label>
          <ErrorLine
            id="guardianPermission-error"
            message={errors.guardianPermission}
          />
        </div>
      ) : null}

      <div className="space-y-3">
        <div className="space-y-1">
          <label className="flex items-start gap-3 text-sm">
            <input
              id="acceptTerms"
              name="acceptTerms"
              type="checkbox"
              value={termsVersion}
              className={checkboxClass}
              aria-invalid={Boolean(errors.terms)}
              onChange={() => onChange?.("terms")}
            />
            <span>
              I agree to the{" "}
              <a
                href={TERMS_PATH}
                target="_blank"
                rel="noopener"
                className="font-medium underline"
              >
                Terms of Service
              </a>
              .
            </span>
          </label>
          <ErrorLine id="terms-error" message={errors.terms} />
        </div>
        <div className="space-y-1">
          <label className="flex items-start gap-3 text-sm">
            <input
              id="acknowledgePrivacy"
              name="acknowledgePrivacy"
              type="checkbox"
              value={privacyVersion}
              className={checkboxClass}
              aria-invalid={Boolean(errors.privacy)}
              onChange={() => onChange?.("privacy")}
            />
            <span>
              I&apos;ve read the{" "}
              <a
                href={PRIVACY_POLICY_PATH}
                target="_blank"
                rel="noopener"
                className="font-medium underline"
              >
                Privacy Policy
              </a>
              .
            </span>
          </label>
          <ErrorLine id="privacy-error" message={errors.privacy} />
        </div>
      </div>
    </div>
  );
}

/** Client-side checks for quick feedback (the server decides). */
export function checkEligibilityForm(
  data: FormData,
  askAge: boolean,
  timeZone: string,
): EligibilityFieldErrors {
  const found: EligibilityFieldErrors = {};
  if (askAge) {
    const iso = composeBirthDate(
      String(data.get("birthMonth") ?? ""),
      String(data.get("birthDay") ?? ""),
      String(data.get("birthYear") ?? ""),
    );
    const anyTyped = ["birthMonth", "birthDay", "birthYear"].some((k) =>
      String(data.get(k) ?? "").trim(),
    );
    const r = checkBirthDate(
      iso ?? (anyTyped ? "invalid" : ""),
      todayIso(timeZone),
    );
    if (!r.ok) found.birthDate = r.message;
    else if (
      r.ageClass === "minor" &&
      data.get("guardianPermission") !== "yes"
    ) {
      found.guardianPermission = GUARDIAN_REQUIRED;
    }
  }
  if (!data.get("acceptTerms")) {
    found.terms = TERMS_REQUIRED;
  }
  if (!data.get("acknowledgePrivacy")) {
    found.privacy = PRIVACY_REQUIRED;
  }
  return found;
}
