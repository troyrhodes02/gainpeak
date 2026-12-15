import type { PersonDto } from "@overload/shared/contracts/social";
import { icons } from "@overload/shared/design/icons";
import type { WorkoutShareKindValue } from "@overload/shared/enums";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import {
  relationshipHint,
  type RelationshipValue,
} from "@overload/shared/social/copy";
import { personHref, shareSendHref } from "../sharing/share-model";

/**
 * Overload 2.0 B — Friends and a person's profile on the iPhone (spec §11;
 * design §6.6–§6.10; `p3s-friends-*`, `p3s-friend-*`, `p3s-states-*`): the
 * pure pieces the screens share. Nothing here takes or returns anything
 * about another account beyond the shipped `PersonDto` fields (username,
 * display name, relationship; RD-B-2, RD-B-61), and nothing reads a
 * person's sharing choice (RD-B-42).
 */

const enc = encodeURIComponent;

/** Where the social screens open things (design §7; RD-B-23). */
export const SOCIAL_HREF = {
  you: "/more",
  friends: "/more/friends",
  findPeople: "/more/people",
  blocked: "/more/blocked",
  shared: "/more/shared-with-me",
  profilePrivacy: "/more/profile-social",
  accountDetails: "/more/profile",
} as const;

export { personHref };

/**
 * S1 Send a workout to one person (design §6.10): a sheet over the profile.
 * A root modal, so the shipped confirmation (`share-send?to=`) opens over it
 * as Send in Overload already opens over Share (RD-B-119).
 */
export function sendToHref(username: string): string {
  return `/send-to/${enc(username)}`;
}

/**
 * The shipped Send in Overload confirmation, opened straight on one person
 * (spec §11.1 `share-send?to=`): the source the lifter picked, and the
 * username the profile resolved. The server decides everything else.
 */
export function sendConfirmHref(
  kind: WorkoutShareKindValue,
  sourceId: string,
  title: string,
  username: string,
): string {
  return `${shareSendHref(kind, sourceId, title)}&to=${enc(username)}`;
}

/**
 * Whether a person matches the Friends search (RD-B-31): their display name
 * or username contains the words typed, ignoring case and a leading "@".
 * On the device; no request.
 */
export function matchesFriend(p: PersonDto, rawQuery: string): boolean {
  const q = rawQuery.trim().replace(/^@/, "").toLowerCase();
  if (!q) return true;
  return (
    p.username.toLowerCase().includes(q) ||
    (p.displayName ?? "").toLowerCase().includes(q)
  );
}

/**
 * The hint after a person's handle on their profile (design §6.8 item 4;
 * `p3s-friend-*`, `p3s-states-*`): "Friends", "Wants to be friends",
 * "Requested"; nothing for no relationship or a blocked account.
 */
export function personHint(relationship: RelationshipValue): string | null {
  if (relationship === "outgoing") return PROFILE_COPY.requested;
  if (relationship === "friends" || relationship === "incoming") {
    return relationshipHint(relationship);
  }
  return null;
}

/**
 * A Find people result's tag (design §6.7; RD-B-89): "Friends",
 * "Requested", "Wants to be friends". No tag for no relationship (the row
 * has Add instead).
 */
export function resultTag(relationship: RelationshipValue): string | null {
  if (relationship === "none") return null;
  if (relationship === "outgoing") return PROFILE_COPY.requested;
  return relationshipHint(relationship);
}

/** An invitation kind's icon tile (design §6.8 item 7; icon map). */
export const KIND_SYMBOL: Record<WorkoutShareKindValue, string> = {
  block: icons.blocks.sf,
  template: icons.sharedTemplate.sf,
  structure: icons.workouts.sf,
};
