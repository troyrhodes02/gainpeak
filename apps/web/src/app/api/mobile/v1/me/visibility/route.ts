import { apiJson } from "@/lib/api/mobile/errors";
import { mobileRoute } from "@/lib/api/mobile/pipeline";
import { readMyVisibility } from "@/lib/api/mobile/visibility";

/**
 * GET /api/mobile/v1/me/visibility (Overload 2.0 C, spec §9.1 E1): who sees
 * each of the bearer's three showcase categories. Owner-only: the account
 * comes only from the verified bearer token. Free; no plan check.
 */
export const GET = mobileRoute(async ({ account }) =>
  apiJson(await readMyVisibility(account)),
);
