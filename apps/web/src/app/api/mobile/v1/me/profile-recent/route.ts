import { apiJson } from "@/lib/api/mobile/errors";
import { mobileRoute } from "@/lib/api/mobile/pipeline";
import { readProfileRecent } from "@/lib/api/mobile/profile";

/**
 * GET /api/mobile/v1/me/profile-recent (GainPeak 2.0 E5b, PROFILE-01/02;
 * RD-E-72, RD-E-78): You's compact sections, your own rows only. The active
 * block then the most recently changed others (at most 3) with your block
 * count, and your 4 most recent finished workouts. The account comes only
 * from the verified bearer token; the route takes no parameters. Free.
 */
export const GET = mobileRoute(async ({ account }) =>
  apiJson(await readProfileRecent(account)),
);
