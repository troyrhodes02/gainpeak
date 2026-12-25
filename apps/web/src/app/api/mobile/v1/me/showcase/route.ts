import { apiJson } from "@/lib/api/mobile/errors";
import { mobileRoute } from "@/lib/api/mobile/pipeline";
import { readMyShowcase } from "@/lib/api/mobile/visibility";

/**
 * GET /api/mobile/v1/me/showcase (Overload 2.0 C, spec §9.1 E3): what the
 * bearer's friends see, from the same projection a friend receives. Query
 * parameters are ignored. Free; no plan check.
 */
export const GET = mobileRoute(async ({ account }) =>
  apiJson(await readMyShowcase(account)),
);
