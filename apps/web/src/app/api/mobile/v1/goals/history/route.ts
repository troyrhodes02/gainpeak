import { apiJson } from "@/lib/api/mobile/errors";
import { pageParam, pageSizeParam, wantsPage } from "@/lib/api/mobile/paging";
import { mobileRoute } from "@/lib/api/mobile/pipeline";
import { getGoalHistoryPageView, getGoalHistoryView } from "@/lib/views/goals";

/**
 * GET /api/mobile/v1/goals/history (Pitch 21i spec §6 E2): reached and
 * archived goals, most recently archived first, archived exercises and gyms
 * included. The web's completion check runs first. Free.
 *
 * GainPeak 2.0 E5b (RD-E-77): `?page=&pageSize=` answers one page
 * (`{ items, page, pageSize, total, totalPages }`, 10 a page; a page past the
 * last is the last, a malformed value a 400). Without `page`, the legacy
 * `{ goals }` with every goal, so installed builds are unaffected.
 */
export const GET = mobileRoute(async ({ account, request }) => {
  const params = new URL(request.url).searchParams;
  if (wantsPage(params, ["page"])) {
    return apiJson(
      await getGoalHistoryPageView(account, {
        page: pageParam(params, "page"),
        pageSize: pageSizeParam(params),
      }),
    );
  }
  return apiJson(await getGoalHistoryView(account));
});
