import { apiJson } from "@/lib/api/mobile/errors";
import { mobileRoute } from "@/lib/api/mobile/pipeline";
import { readPlanLibrary } from "@/lib/api/mobile/plan-library";
import { createBlockFromRequest } from "@/lib/api/mobile/plan-builder";

/**
 * GET /api/mobile/v1/mesocycles (Pitch 27C spec §4): the Plan Library — the
 * account's active block, drafts, and archived blocks. Read-only and Free.
 * GainPeak 2.0 E5b (RD-E-77): `?page=&pageSize=` pages drafts then archived
 * (10 a page); without `page`, the legacy answer.
 */
export const GET = mobileRoute(async ({ account, request }) =>
  apiJson(await readPlanLibrary(account, new URL(request.url).searchParams)),
);

/**
 * POST /api/mobile/v1/mesocycles, with an `Idempotency-Key` (Overload 2.0
 * A4b spec §10 E1): a new DRAFT block with a name, structure, length, and
 * deload cadence. A preset adds only named, empty sessions. 201 `{ id }`.
 */
export const POST = mobileRoute(async ({ account, request }) =>
  createBlockFromRequest(account, request),
);
