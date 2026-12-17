import { apiJson } from "@/lib/api/mobile/errors";
import { mobileRoute } from "@/lib/api/mobile/pipeline";
import { readInvitations, sendFromRequest } from "@/lib/api/mobile/social";

/**
 * GET /api/mobile/v1/invitations: Shared with me and Shared by me.
 * GainPeak 2.0 E5b (RD-E-81): `?incomingPage=&outgoingPage=&pageSize=`
 * pages each direction (20 a page) with the pending count; without those,
 * the legacy answer.
 * POST /api/mobile/v1/invitations `{ username, kind, sourceId }` (Pitch 27B
 * spec §6, RD-25): Send in Overload. 201 for a new invitation; 200 when the
 * pending copy of the same source to the same person was refreshed.
 */
export const GET = mobileRoute(async ({ account, request }) =>
  apiJson(await readInvitations(account, new URL(request.url).searchParams)),
);

export const POST = mobileRoute(async ({ account, request }) => {
  const result = await sendFromRequest(account, request);
  return apiJson(result, { status: result.refreshed ? 200 : 201 });
});
