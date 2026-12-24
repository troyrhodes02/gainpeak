import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createServerSupabase } from "@/lib/supabase/server";
import {
  confirmEmailVerificationLink,
  EMAIL_VERIFICATION_OTP_TYPES,
  type VerificationLinkAuth,
} from "@/lib/data/email-verification";

/**
 * The landing logic for Supabase Auth email links (Public Accounts spec §11,
 * R3; design doc Screens 4–6; GAIN-373).
 *
 * The links' INTENT is carried in the PATH, not in the `type` query:
 *
 *   - `/auth/confirm/verify`   — email verification (the "Magic Link" template
 *     that `signInWithOtp` sends). It never redirects to a reset page.
 *   - `/auth/confirm/recovery` — password recovery (the "Reset Password"
 *     template that `resetPasswordForEmail` sends). It never records an email verification.
 *   - `/auth/confirm`          — legacy: links already sent, and templates still
 *     pointing at the bare path, keep the original `type`-only behaviour.
 *
 * Why the path: the templates append `?token_hash=…&type=…` to
 * `{{ .RedirectTo }}`, so the intent cannot ride in a query string inside the
 * redirect URL, and deciding by `type` alone sent a verification link with a
 * missing or mislabelled `type` to the recovery door (or a recovery-labelled
 * token to /reset-password).
 *
 * Verification is RECORDED HERE, in the same request that verified the token
 * (OVE-121 / audit F-A1): `confirmEmailVerificationLink` marks the account
 * verified only when the token verified and the verified email matches the
 * account's current email. /verify-email only displays the stored state.
 * Recovery tokens never reach that function.
 *
 * It never throws to an error page. A missing, malformed, unknown, expired,
 * reused, or otherwise rejected token redirects to the intent's expired state:
 *   - recovery  → /forgot-password?link=expired  (Screen 5's "send a new link")
 *   - verify    → /verify-email?error=expired     (Screen 6's expired card)
 * A bare PKCE `?code=` is refused the same way: exchanging it would sign the
 * visitor in by email link, which Overload does not offer. Nothing about the
 * account is revealed, and no Supabase/token internals leak. Every redirect is
 * to a fixed same-origin path (no open redirect).
 */

export type ConfirmIntent = "verify" | "recovery" | "legacy";

export const RECOVERY_EXPIRED = "/forgot-password?link=expired";
export const VERIFY_EXPIRED = "/verify-email?error=expired";

function isRecovery(type: string | null): boolean {
  return type === "recovery";
}

function isVerify(type: string | null): type is string {
  return type !== null && EMAIL_VERIFICATION_OTP_TYPES.has(type);
}

type Redirect = (path: string) => NextResponse;

/** Verify an email-verification token and record it (verify types only). */
async function verifyEmailLink(
  to: Redirect,
  type: string,
  tokenHash: string,
): Promise<NextResponse> {
  try {
    const supabase = await createServerSupabase();
    const outcome = await confirmEmailVerificationLink(
      supabase.auth as unknown as VerificationLinkAuth,
      { type, tokenHash },
    );
    // A verified token always lands on /verify-email, which shows the STORED
    // state (verified, or not verified when the emails didn't match).
    return to(outcome === "invalid" ? VERIFY_EXPIRED : "/verify-email");
  } catch {
    return to(VERIFY_EXPIRED);
  }
}

/**
 * Verify a recovery token. The session it establishes is for /reset-password
 * only and never marks an email verified.
 */
async function recoveryLink(
  to: Redirect,
  tokenHash: string,
): Promise<NextResponse> {
  try {
    const supabase = await createServerSupabase();
    const { error } = await supabase.auth.verifyOtp({
      type: "recovery" as EmailOtpType,
      token_hash: tokenHash,
    });
    if (error) return to(RECOVERY_EXPIRED);
  } catch {
    return to(RECOVERY_EXPIRED);
  }
  return to("/reset-password");
}

/** The original `/auth/confirm` contract, unchanged: the destination by `type`. */
async function legacy(
  to: Redirect,
  type: string | null,
  tokenHash: string | null,
): Promise<NextResponse> {
  // Decide the destination/expired pair up front so an unknown or missing type
  // still has a safe landing; default to the recovery door (the first flow).
  const expired = isVerify(type) ? VERIFY_EXPIRED : RECOVERY_EXPIRED;
  if ((!isRecovery(type) && !isVerify(type)) || !tokenHash) {
    return to(expired);
  }
  if (isVerify(type)) return verifyEmailLink(to, type, tokenHash);
  return recoveryLink(to, tokenHash);
}

export async function handleConfirm(
  request: NextRequest,
  intent: ConfirmIntent,
): Promise<NextResponse> {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash") || null;
  const type = params.get("type") || null;

  const to: Redirect = (path) =>
    NextResponse.redirect(new URL(path, request.url), 303);

  if (intent === "legacy") return legacy(to, type, tokenHash);

  if (intent === "verify") {
    // A token with no type came from the verification template; anything
    // labelled recovery (or unknown) is refused, never sent to a reset page.
    const verifyType = type ?? "magiclink";
    if (!tokenHash || !isVerify(verifyType)) return to(VERIFY_EXPIRED);
    return verifyEmailLink(to, verifyType, tokenHash);
  }

  // Recovery: only a recovery token (the default when the type is missing).
  if (!tokenHash || (type !== null && !isRecovery(type))) {
    return to(RECOVERY_EXPIRED);
  }
  return recoveryLink(to, tokenHash);
}
