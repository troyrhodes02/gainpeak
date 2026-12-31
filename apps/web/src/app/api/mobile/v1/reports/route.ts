import { mobileRoute } from "@/lib/api/mobile/pipeline";
import { apiJson } from "@/lib/api/mobile/errors";
import { readJsonObject } from "@/lib/api/mobile/body";
import { submitReport } from "@/lib/data/content-reports";

/**
 * POST /api/mobile/v1/reports (Launch readiness GAIN-377; spec §5): report a
 * person, an invitation addressed to the actor, or a share link. Body:
 * { target: "profile" | "invitation" | "share_link", ref, reason, note? }.
 * Safe to retry: an open report of the same thing is not stored twice. A
 * target the actor can't see is the neutral 404.
 */
export const POST = mobileRoute(async ({ account, request }) => {
  const body = await readJsonObject(request, 4 * 1024);
  await submitReport(account, {
    target: body.target,
    ref: body.ref,
    reason: body.reason,
    note: body.note,
  });
  return apiJson({ ok: true });
});
