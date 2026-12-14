"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Ban } from "lucide-react";
import type { PersonDto } from "@overload/shared/contracts/social";
import { PROFILE_COPY, personName } from "@overload/shared/profile/copy";
import { GroupedList, IconTile, Row } from "@/components/layered/grouped-list";
import { RequestActions } from "@/components/profile/request-actions";
import { FriendsEmpty } from "./friends-empty";
import { PeopleList, PersonRow } from "./person-row";
import { RelationshipPill } from "./relationship-actions";
import { SearchField } from "./search-field";

export const BLOCKED_HREF = "/people/blocked";

/** The lists the server read for the acting account (`listFriends`). */
export type FriendsLists = {
  friends: PersonDto[];
  incoming: PersonDto[];
  outgoing: PersonDto[];
};

/** Whether a person matches the local search (display name or username). */
export function matchesFriend(p: PersonDto, rawQuery: string): boolean {
  const q = rawQuery.trim().replace(/^@/, "").toLowerCase();
  if (!q) return true;
  return (
    p.username.toLowerCase().includes(q) ||
    (p.displayName ?? "").toLowerCase().includes(q)
  );
}

/** The person a pathname shows: `/people/{username}` or under it. */
export function selectedUsername(pathname: string | null): string | null {
  const m = /^\/people\/([^/]+)/.exec(pathname ?? "");
  if (!m) return null;
  let u: string;
  try {
    u = decodeURIComponent(m[1]).toLowerCase();
  } catch {
    return null; // A malformed segment selects nobody.
  }
  return u === "find" || u === "blocked" ? null : u;
}

/**
 * F1 Friends (Overload 2.0 B, design §6.6; `p3s-friends-*`,
 * `p3w-dFriends-*`; RD-B-31): the account's own requests, sent requests and
 * friends, read on the server and handed to this island, which filters them
 * in memory as you type (no request). REQUESTS have Accept and × (Decline),
 * SENT has Cancel, FRIENDS open the profile; Blocked accounts closes the
 * list. Every write is the shipped relationship action. From 1024 px the
 * person the pane shows is outlined. With nobody at all, the empty state of
 * design §6.9.
 */
export function FriendsList({
  lists,
  blockedCount,
  hidden,
}: {
  lists: FriendsLists;
  blockedCount: number;
  /** The lifter is hidden from search (their own setting). */
  hidden: boolean;
}) {
  const [q, setQ] = useState("");
  const pathname = usePathname();
  const shown = selectedUsername(pathname);
  // The profile itself is the page; the send picker is a page within it.
  const selected = (username: string): boolean | "within" =>
    shown !== username
      ? false
      : pathname === `/people/${encodeURIComponent(username)}` ||
          pathname === `/people/${username}`
        ? true
        : "within";
  const total =
    lists.incoming.length + lists.outgoing.length + lists.friends.length;

  const blockedRow =
    blockedCount > 0 || total > 0 ? (
      <GroupedList>
        <Row
          href={BLOCKED_HREF}
          lead={<IconTile icon={Ban} />}
          title={PROFILE_COPY.blockedAccounts}
          trail={
            <span className="text-[15px] text-text-secondary tabular-nums">
              {blockedCount}
            </span>
          }
          label={`${PROFILE_COPY.blockedAccounts}, ${blockedCount}`}
        />
      </GroupedList>
    ) : null;

  if (total === 0) {
    return (
      <div data-testid="friends-list" className="grid gap-4">
        <FriendsEmpty hidden={hidden} />
        {blockedRow}
      </div>
    );
  }

  const incoming = lists.incoming.filter((p) => matchesFriend(p, q));
  const outgoing = lists.outgoing.filter((p) => matchesFriend(p, q));
  const friends = lists.friends.filter((p) => matchesFriend(p, q));
  const none = incoming.length + outgoing.length + friends.length === 0;

  return (
    <div data-testid="friends-list" className="grid gap-4">
      <SearchField
        label={PROFILE_COPY.searchFriends}
        placeholder={PROFILE_COPY.searchFriends}
        value={q}
        onChange={setQ}
      />
      {none ? (
        <p role="status" className="px-1 text-sm leading-5 text-text-secondary">
          {PROFILE_COPY.noFriendsMatch(q.trim())}
        </p>
      ) : null}
      {incoming.length > 0 ? (
        <PeopleList
          title={PROFILE_COPY.withCount(
            PROFILE_COPY.requests,
            lists.incoming.length,
          )}
        >
          {incoming.map((p) => (
            <PersonRow
              key={p.username}
              person={p}
              subtitle={`@${p.username}`}
              selected={selected(p.username)}
              trailing={
                <RequestActions username={p.username} name={personName(p)} />
              }
            />
          ))}
        </PeopleList>
      ) : null}
      {outgoing.length > 0 ? (
        <PeopleList title={PROFILE_COPY.sentSection}>
          {outgoing.map((p) => (
            <PersonRow
              key={p.username}
              person={p}
              subtitle={PROFILE_COPY.sentSubtitle(p.username)}
              selected={selected(p.username)}
              trailing={
                <RelationshipPill
                  username={p.username}
                  op="end"
                  label={PROFILE_COPY.cancel}
                  ariaLabel={PROFILE_COPY.cancelLabel(personName(p))}
                />
              }
            />
          ))}
        </PeopleList>
      ) : null}
      {friends.length > 0 ? (
        <PeopleList
          title={PROFILE_COPY.withCount(
            PROFILE_COPY.friendsSection,
            lists.friends.length,
          )}
        >
          {friends.map((p) => (
            <PersonRow
              key={p.username}
              person={p}
              subtitle={`@${p.username}`}
              selected={selected(p.username)}
            />
          ))}
        </PeopleList>
      ) : null}
      {blockedRow}
    </div>
  );
}
