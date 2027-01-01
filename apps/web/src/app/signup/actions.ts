"use server";

import { headers } from "next/headers";
import { requestFingerprint } from "@/lib/accounts/request-fingerprint";
import { redirect } from "next/navigation";
import { signUp, type SignUpField } from "@/lib/accounts/signup";
import { composeBirthDate } from "@overload/shared/accounts/age";

export type SignUpState = {
  status: "idle" | "error" | "closed";
  fieldErrors: Partial<Record<SignUpField, string>>;
  formError:
    | "email_taken"
    | "unexpected"
    | "rate_limited"
    | "challenge_failed"
    | "paused"
    | null;
  /** Launch readiness (GAIN-376): the date of birth is under 13. */
  ageIneligible?: boolean;
  /**
   * Invite mode only: the server-checked code was wrong. Rendered ALONE under
   * the invite-code field, with no other field feedback, so a codeless visitor
   * learns nothing about any address (Public Accounts §9, D2).
   */
  inviteInvalid: boolean;
  /** Echoed back so a failed submit keeps them — never the password. */
  values: {
    firstName: string;
    lastName: string;
    username: string;
    email: string;
  };
};

/**
 * Self-signup (OVE-50; extended by Public Accounts). Public by design — there
 * is no session yet — and gated by the server's signup mode. In invite mode a
 * valid code is required and checked first. The form carries no account id; the
 * new account's identity comes from the auth service.
 */
export async function signUpAction(
  _prev: SignUpState,
  formData: FormData,
): Promise<SignUpState> {
  const get = (k: string) => formData.get(k);
  const outcome = await signUp({
    firstName: get("firstName"),
    lastName: get("lastName"),
    username: get("username"),
    email: get("email"),
    password: get("password"),
    confirmPassword: get("confirmPassword"),
    timeZone: get("timeZone"),
    inviteCode: get("inviteCode"),
    challengeToken: get("challengeToken"),
    throttleKey: requestFingerprint(await headers()),
    // Launch readiness (GAIN-376): every web signup carries the age check and
    // acceptances. The checkbox values are the versions the page showed.
    eligibility: {
      birthDate:
        composeBirthDate(
          String(get("birthMonth") ?? ""),
          String(get("birthDay") ?? ""),
          String(get("birthYear") ?? ""),
        ) ??
        (get("birthYear") || get("birthMonth") || get("birthDay")
          ? "invalid"
          : undefined),
      guardianPermission: get("guardianPermission") === "yes",
      acceptTermsVersion: get("acceptTerms"),
      acknowledgePrivacyVersion: get("acknowledgePrivacy"),
      client: "web",
    },
  });
  if (outcome.kind === "created") redirect("/");

  const values = {
    firstName: String(get("firstName") ?? ""),
    lastName: String(get("lastName") ?? ""),
    username: String(get("username") ?? ""),
    email: String(get("email") ?? ""),
  };
  const base = { inviteInvalid: false, values };
  switch (outcome.kind) {
    case "age_ineligible":
      // Nothing echoed back: the form is replaced by the refusal card.
      return {
        ...base,
        values: { firstName: "", lastName: "", username: "", email: "" },
        status: "error",
        fieldErrors: {},
        formError: null,
        ageIneligible: true,
      };
    case "closed":
      return { ...base, status: "closed", fieldErrors: {}, formError: null };
    case "invite_invalid":
      return {
        ...base,
        status: "error",
        fieldErrors: {},
        formError: null,
        inviteInvalid: true,
      };
    case "invalid":
      return {
        ...base,
        status: "error",
        fieldErrors: outcome.fieldErrors,
        formError: null,
      };
    case "email_taken":
      return {
        ...base,
        status: "error",
        fieldErrors: {},
        formError: "email_taken",
      };
    case "rate_limited":
      return {
        ...base,
        status: "error",
        fieldErrors: {},
        formError: "rate_limited",
      };
    case "challenge_failed":
      return {
        ...base,
        status: "error",
        fieldErrors: {},
        formError: "challenge_failed",
      };
    case "paused":
      return {
        ...base,
        status: "error",
        fieldErrors: {},
        formError: "paused",
      };
    default:
      return {
        ...base,
        status: "error",
        fieldErrors: {},
        formError: "unexpected",
      };
  }
}
