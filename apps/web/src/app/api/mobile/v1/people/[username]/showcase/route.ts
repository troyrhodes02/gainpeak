import { apiJson } from "@/lib/api/mobile/errors";
import { mobileRoute } from "@/lib/api/mobile/pipeline";
import { readFriendShowcase } from "@/lib/api/mobile/visibility";

/**
 * GET /api/mobile/v1/people/{username}/showcase (Overload 2.0 C, spec §9.1
 * E4): what this person shows the bearer. 404, with the same body, exactly
 * when GET /people/{username} is 404; `{}` for every relationship but an
 * accepted friend, and for a friend who shows nothing. Free; no plan check.
 */
export const GET = mobileRoute<{ username: string }>(
  async ({ account }, { username }) =>
    apiJson(await readFriendShowcase(account, username)),
);
