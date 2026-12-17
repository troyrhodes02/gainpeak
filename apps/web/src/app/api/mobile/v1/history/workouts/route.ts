import { apiJson } from "@/lib/api/mobile/errors";
import { mobileRoute } from "@/lib/api/mobile/pipeline";
import { readWorkoutArchive } from "@/lib/api/mobile/workouts";

/**
 * GET /api/mobile/v1/history/workouts?page=&pageSize=&year=&month=
 * (GainPeak 2.0 E5a; RD-E-70, RD-E-71, RD-E-74): one page of History →
 * Workouts, the all-time workout archive, newest first, from the web's own
 * `listWorkoutArchive`. A new endpoint, so no installed build reads it; every
 * parameter is optional (page 1, ten per page, no filter). A malformed value
 * is a 400 `validation_error`; a page past the last is clamped to the last.
 * Read-only and Free.
 *
 * The static `workouts` segment takes precedence over `[loggedSessionId]`;
 * "workouts" was never a workout id (not a UUID: already a 404), so no
 * existing request changes meaning.
 */
export const GET = mobileRoute(async ({ account, request }) =>
  apiJson(await readWorkoutArchive(account, new URL(request.url).searchParams)),
);
