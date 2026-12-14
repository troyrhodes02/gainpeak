import type { ReactNode } from "react";
import { requireAccount } from "@/lib/data/account";
import { listFriends } from "@/lib/social/friends";
import { getMySocial } from "@/lib/social/profiles";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { ReadFailedLine } from "@/components/profile/read-failed-line";
import { FriendsList } from "@/components/social/friends-list";
import { PeopleShell } from "@/components/social/people-shell";
import { settle } from "../you/reads";

/**
 * Friends (Overload 2.0 B, spec §10.1, §10.2; design §6.6, §9; RD-B-22,
 * RD-B-31, RD-B-38): the list beside every page under `/people` from
 * 1024 px, and the list alone on `/people` below it. The list is the
 * account's own `listFriends` answer (public fields and the relationship
 * only), read here once for every page and filtered on the device. Whether
 * the lifter is hidden from search is their own field (`getMySocial`). Each
 * read fails on its own: a failed list is its own line with Retry, and the
 * page beside it still renders.
 */
export default async function PeopleLayout({
  children,
}: {
  children: ReactNode;
}) {
  const account = await requireAccount();
  const [lists, me] = await Promise.all([
    settle("friends", listFriends(account)),
    settle("social", getMySocial(account)),
  ]);
  const list = lists.ok ? (
    <FriendsList
      lists={{
        friends: lists.value.friends,
        incoming: lists.value.incoming,
        outgoing: lists.value.outgoing,
      }}
      blockedCount={lists.value.blocked.length}
      hidden={me.ok ? !me.value.discoverable : false}
    />
  ) : (
    <ReadFailedLine
      message={PROFILE_COPY.friendsFailed}
      testId="friends-failed"
    />
  );
  return <PeopleShell list={list}>{children}</PeopleShell>;
}
