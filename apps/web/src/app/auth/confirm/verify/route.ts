import type { NextRequest } from "next/server";
import { handleConfirm } from "@/lib/accounts/confirm-link";

/**
 * GET /auth/confirm/verify — where email-verification links land (the
 * "Magic Link" template `signInWithOtp` sends; GAIN-373). Verification types
 * only: a missing type is treated as magiclink, and a recovery-labelled token
 * is refused to the verify expired state, never a reset page. Logic in
 * `src/lib/accounts/confirm-link.ts`. Public path (R9, by prefix).
 */
export async function GET(request: NextRequest) {
  return handleConfirm(request, "verify");
}
