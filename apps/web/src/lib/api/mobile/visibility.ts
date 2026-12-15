import "server-only";
import { DomainError } from "@/lib/actions/result";
import type { Account } from "@/lib/data/account";
import { friendShowcase } from "@/lib/data/social-access";
import {
  getMyShowcase,
  getMyVisibility,
  setVisibility,
} from "@/lib/profile/showcase";
import { requireUsername } from "@/lib/social/shared";
import type {
  ShowcaseDto,
  VisibilitySettingsDto,
} from "@overload/shared/contracts/visibility";
import {
  categoryFromPath,
  parseVisibility,
} from "@overload/shared/profile/showcase";
import { VISIBILITY_COPY } from "@overload/shared/profile/visibility-copy";
import { SOCIAL_COPY } from "@overload/shared/social/copy";
import { readJsonObject } from "./body";
import { ApiFailure } from "./errors";

/**
 * Overload 2.0 C's mobile API (spec §8.6, §9.1 E1–E4): thin adapters over
 * lib/profile/showcase.ts and `friendShowcase`. The acting account is the
 * bearer's; a category or username in the path only selects a setting or a
 * target. None resolves an entitlement (RD-C-18).
 */

/** A `PUT /me/visibility/{category}` body is one small field. */
export const VISIBILITY_BODY_LIMIT = 256;

/** E1 `GET /me/visibility`: the bearer's own three settings. */
export const readMyVisibility = (
  account: Account,
): Promise<VisibilitySettingsDto> => getMyVisibility(account);

/**
 * E2 `PUT /me/visibility/{category}`: an absolute write of one category on
 * the bearer's own row, so a retry sets the same value again and needs no
 * Idempotency-Key. Any other body field (a username, an id) is ignored.
 */
export async function putVisibility(
  account: Account,
  segment: string,
  request: Request,
): Promise<VisibilitySettingsDto> {
  const category = categoryFromPath(segment);
  if (!category) throw new ApiFailure("not_found", "There's nothing here.");
  const body = await readJsonObject(request, VISIBILITY_BODY_LIMIT);
  const visibility = parseVisibility(body.visibility);
  if (!visibility) {
    throw new ApiFailure(
      "validation_error",
      VISIBILITY_COPY.invalidVisibility,
      {
        visibility: VISIBILITY_COPY.invalidVisibility,
      },
    );
  }
  return setVisibility(account, category, visibility);
}

/** E3 `GET /me/showcase`: what the bearer's friends see (the You preview). */
export const readMyShowcase = (account: Account): Promise<ShowcaseDto> =>
  getMyShowcase(account);

/**
 * E4 `GET /people/{username}/showcase`: 404 exactly when `GET
 * /people/{username}` is 404, with the same body (the same normalization,
 * the same error and words); `{}` for every relationship but friends.
 */
export async function readFriendShowcase(
  account: Account,
  username: string,
): Promise<ShowcaseDto> {
  const name = requireUsername(username);
  const showcase = await friendShowcase(account, name);
  if (!showcase) throw new DomainError("not_found", SOCIAL_COPY.notFound);
  return showcase;
}
