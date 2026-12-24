import type { NextRequest } from "next/server";
import { handleConfirm } from "@/lib/accounts/confirm-link";

/**
 * GET /auth/confirm — the LEGACY landing target for recovery and verification
 * links (Public Accounts spec §11, R3). New links carry their intent in the
 * path (`/auth/confirm/verify`, `/auth/confirm/recovery`; GAIN-373); this bare
 * path keeps the original `type`-only contract so links already sent, and
 * templates still pointing here, keep working. The logic lives in
 * `src/lib/accounts/confirm-link.ts`. Public path (R9).
 */
export async function GET(request: NextRequest) {
  return handleConfirm(request, "legacy");
}
