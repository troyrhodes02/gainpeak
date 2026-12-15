import { apiJson } from "@/lib/api/mobile/errors";
import { mobileRoute } from "@/lib/api/mobile/pipeline";
import { putVisibility } from "@/lib/api/mobile/visibility";

/**
 * PUT /api/mobile/v1/me/visibility/{category} (Overload 2.0 C, spec §9.1
 * E2): `recent-bests`, `workout-count` or `current-block`, body
 * `{ visibility: "only_me" | "friends" }`. An absolute write on the bearer's
 * own row, safe to retry without an Idempotency-Key. An unknown category is
 * 404; any other value (including "public") is 400.
 */
export const PUT = mobileRoute<{ category: string }>(
  async ({ account, request }, { category }) =>
    apiJson(await putVisibility(account, category, request)),
);
