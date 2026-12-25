import "server-only";
import { DomainError } from "@/lib/actions/result";
import type { Account } from "@/lib/data/account";
import { getFriendShowcase, getProfile } from "@/lib/social/profiles";
import type { PersonDto } from "@overload/shared/contracts/social";
import type { FriendShowcaseRead } from "@/components/social/friend-showcase";
import {
  SHOWCASE_CATEGORIES,
  projectShowcase,
} from "@overload/shared/profile/showcase";
import { settle } from "../../you/reads";

/**
 * A person as the viewer may see them (Overload 2.0 B, spec §10.1; design
 * §6.9, §8), through the shipped `getProfile` (`resolvePerson`, unchanged).
 *
 * - `found`: exactly the shipped public fields go on to the page, the
 *   username, display name, relationship and bio (RD-B-2, RD-B-61). The
 *   person's sharing choice stops here: it is never passed to a component
 *   or serialized to the browser (RD-B-42).
 * - `not_found`: missing, hidden, suspended or blocking the viewer, one
 *   answer for all of them (27B RD-29), so the page shows one state.
 * - `failed`: any other failure, logged by `settle` without an account,
 *   username or message (CLAUDE.md personal data).
 *
 * The username comes from the URL and only selects the target.
 */
export type PersonRead =
  | {
      state: "found";
      person: PersonDto;
      bio: string | null;
      /**
       * The URL's username differs from the stored one only in its form
       * (case, a leading "@"): the page redirects to the stored one (RD-B-97).
       */
      canonical: boolean;
    }
  | { state: "not_found" }
  | { state: "failed" };

export async function readPerson(
  account: Account,
  rawUsername: string,
): Promise<PersonRead> {
  let username: string;
  try {
    username = decodeURIComponent(rawUsername);
  } catch {
    return { state: "not_found" };
  }
  const read = await settle(
    "person",
    getProfile(account, username).catch((e: unknown) => {
      if (e instanceof DomainError && e.code === "not_found") return null;
      throw e;
    }),
  );
  if (!read.ok) return { state: "failed" };
  if (read.value === null) return { state: "not_found" };
  const p = read.value;
  return {
    state: "found",
    person: {
      username: p.username,
      displayName: p.displayName,
      relationship: p.relationship,
    },
    bio: p.bio,
    canonical: username === p.username,
  };
}

/**
 * A friend's showcase (Overload 2.0 C, spec §10.1; design §6.2), read only
 * after `readPerson` found an accepted friend, by the stored username. The
 * answer is exactly the server's `ShowcaseDto` (`friendShowcase`: the grant
 * checked before and after the read), projected once more through the
 * shared key allowlist before it reaches a component, so nothing beyond the
 * three categories' fields can be drawn. A null answer (the person stopped
 * being visible between the two reads) is drawn as `{}`: nothing shown, as
 * for a friend who shows nothing. Any failure is `failed`, logged by
 * `settle` without an account, username or message.
 */
export async function readPersonShowcase(
  account: Account,
  username: string,
): Promise<FriendShowcaseRead> {
  const read = await settle(
    "personShowcase",
    getFriendShowcase(account, username),
  );
  if (!read.ok) return { state: "failed" };
  return {
    state: "shown",
    showcase: projectShowcase(read.value ?? {}, new Set(SHOWCASE_CATEGORIES)),
  };
}
