import type { NextRequest } from "next/server";
import { handleConfirm } from "@/lib/accounts/confirm-link";

/**
 * GET /auth/confirm/recovery — where password-recovery links land (the
 * "Reset Password" template `resetPasswordForEmail` sends; GAIN-373). Recovery
 * tokens only (the default when the type is missing); any other type goes to
 * the recovery expired state and never verifies an email. Logic in
 * `src/lib/accounts/confirm-link.ts`. Public path (R9, by prefix).
 */
export async function GET(request: NextRequest) {
  return handleConfirm(request, "recovery");
}
