import { apiJson } from "@/lib/api/mobile/errors";
import { mobileRoute } from "@/lib/api/mobile/pipeline";
import { readFriends, requestFromBody } from "@/lib/api/mobile/social";

/**
 * GET /api/mobile/v1/friends: friends, requests both ways, and blocked.
 * GainPeak 2.0 E5b (RD-E-79): `?friendsPage=&requestsPage=&sentPage=
 * &pageSize=&q=` pages each list (20 a page) and searches them on the
 * server; without those, the legacy answer.
 * POST /api/mobile/v1/friends `{ username }`: a friend request, or accepting
 * theirs when they already asked (Pitch 27B RD-26).
 */
export const GET = mobileRoute(async ({ account, request }) =>
  apiJson(await readFriends(account, new URL(request.url).searchParams)),
);

export const POST = mobileRoute(async ({ account, request }) =>
  apiJson(await requestFromBody(account, request)),
);
