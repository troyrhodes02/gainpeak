import { apiJson } from "@/lib/api/mobile/errors";
import { mobileRoute } from "@/lib/api/mobile/pipeline";
import { blockFromBody, readBlocked } from "@/lib/api/mobile/social";

/**
 * POST /api/mobile/v1/blocks `{ username }` (Pitch 27B RD-37): block, which
 * ends the friendship and requests and closes pending sends both ways.
 */
export const POST = mobileRoute(async ({ account, request }) =>
  apiJson(await blockFromBody(account, request)),
);

/**
 * GET /api/mobile/v1/blocks?page=&pageSize= (GainPeak 2.0 E5b; RD-E-79):
 * your own blocks, newest first, 20 a page (`{ items, page, pageSize, total,
 * totalPages }`), each the blocked person's username and display name only.
 * New, so no installed build reads it; every parameter is optional. Free.
 */
export const GET = mobileRoute(async ({ account, request }) =>
  apiJson(await readBlocked(account, new URL(request.url).searchParams)),
);
