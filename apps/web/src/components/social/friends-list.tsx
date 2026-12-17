"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Ban } from "lucide-react";
import type { PersonDto } from "@overload/shared/contracts/social";
import type { Paged } from "@overload/shared/pagination/pager";
import { PROFILE_COPY, personName } from "@overload/shared/profile/copy";
import { GroupedList, IconTile, Row } from "@/components/layered/grouped-list";
import { RequestActions } from "@/components/profile/request-actions";
import { FriendsEmpty } from "./friends-empty";
import { PeopleList, PersonRow } from "./person-row";
import { RelationshipPill } from "./relationship-actions";
import { SearchField } from "./search-field";

export const BLOCKED_HREF = "/people/blocked";

/**
 * The lists the server read for the acting account (GainPeak 2.0 E5b:
 * `listFriendsPage`, one page of each, already narrowed by the search).
 */
export type FriendsLists = {
  friends: Paged<PersonDto>;
  incoming: Paged<PersonDto>;
  outgoing: Paged<PersonDto>;
};

/** How long typing rests before the search asks the server (ms). */
export const FRIENDS_SEARCH_DEBOUNCE_MS = 300;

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
 * friends. REQUESTS have Accept and × (Decline), SENT has Cancel, FRIENDS
 * open the profile; Blocked accounts closes the list. Every write is the
 * shipped relationship action. From 1024 px the person the pane shows is
 * outlined. With nobody at all, the empty state of design §6.9.
 *
 * GainPeak 2.0 E5b (RD-E-70, RD-E-79): each list is one page of 20 with its
 * own pager under it (`pagers`, server-rendered), and the search runs on the
 * server over every friend, not only the page shown: typing rests 300 ms,
 * then replaces `?q=` (back to page 1 of each list) and the server answers.
 * A person's row carries the lists' state (`listQuery`), so opening someone
 * from page 2 keeps page 2 beside them.
 */
export function FriendsList({
  lists,
  blockedCount,
  hidden,
  q = "",
  listQuery = "",
  pagers = {},
}: {
  lists: FriendsLists;
  blockedCount: number;
  /** The lifter is hidden from search (their own setting). */
  hidden: boolean;
  /** The search the lists answer for ("" for none). */
  q?: string;
  /** The lists' search params (`friendsPage=2&q=jo`), kept on every row. */
  listQuery?: string;
  pagers?: Partial<Record<keyof FriendsLists, ReactNode>>;
}) {
  const [value, setValue] = useState(q);
  const [searching, startSearch] = useTransition();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const shown = selectedUsername(pathname);
  // The server's answer is the truth: a new `q` (Back, a link) resets the box.
  const answered = useRef(q);
  useEffect(() => {
    if (answered.current !== q) {
      answered.current = q;
      setValue(q);
    }
  }, [q]);
  useEffect(() => {
    const next = value.trim();
    if (next === q.trim()) return;
    const timer = setTimeout(() => {
      startSearch(() => {
        // The page's own params stay (Blocked accounts' page, the send
        // picker's); a new search starts every list at page 1.
        const params = new URLSearchParams(searchParams?.toString() ?? "");
        for (const key of ["requestsPage", "sentPage", "friendsPage", "q"])
          params.delete(key);
        if (next !== "") params.set("q", next);
        const query = params.toString();
        router.replace(`${pathname ?? "/people"}${query ? `?${query}` : ""}`, {
          scroll: false,
        });
      });
    }, FRIENDS_SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [value, q, pathname, router, searchParams]);
  // The profile itself is the page; the send picker is a page within it.
  const selected = (username: string): boolean | "within" =>
    shown !== username
      ? false
      : pathname === `/people/${encodeURIComponent(username)}` ||
          pathname === `/people/${username}`
        ? true
        : "within";
  const personHref = (username: string) =>
    `/people/${username}${listQuery ? `?${listQuery}` : ""}`;
  const total =
    lists.incoming.total + lists.outgoing.total + lists.friends.total;

  const blockedRow =
    blockedCount > 0 || total > 0 || q !== "" ? (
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

  if (total === 0 && q === "") {
    return (
      <div data-testid="friends-list" className="grid gap-4">
        <FriendsEmpty hidden={hidden} />
        {blockedRow}
      </div>
    );
  }

  const { incoming, outgoing, friends } = lists;

  return (
    <div
      data-testid="friends-list"
      aria-busy={searching || undefined}
      className="grid gap-4"
    >
      <SearchField
        label={PROFILE_COPY.searchFriends}
        placeholder={PROFILE_COPY.searchFriends}
        value={value}
        onChange={setValue}
      />
      {total === 0 ? (
        <p role="status" className="px-1 text-sm leading-5 text-text-secondary">
          {PROFILE_COPY.noFriendsMatch(q.trim())}
        </p>
      ) : null}
      {incoming.items.length > 0 ? (
        <PeopleList
          title={PROFILE_COPY.withCount(PROFILE_COPY.requests, incoming.total)}
          pager={pagers.incoming}
        >
          {incoming.items.map((p) => (
            <PersonRow
              key={p.username}
              person={p}
              href={personHref(p.username)}
              subtitle={`@${p.username}`}
              selected={selected(p.username)}
              trailing={
                <RequestActions username={p.username} name={personName(p)} />
              }
            />
          ))}
        </PeopleList>
      ) : null}
      {outgoing.items.length > 0 ? (
        <PeopleList title={PROFILE_COPY.sentSection} pager={pagers.outgoing}>
          {outgoing.items.map((p) => (
            <PersonRow
              key={p.username}
              person={p}
              href={personHref(p.username)}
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
      {friends.items.length > 0 ? (
        <PeopleList
          title={PROFILE_COPY.withCount(
            PROFILE_COPY.friendsSection,
            friends.total,
          )}
          pager={pagers.friends}
        >
          {friends.items.map((p) => (
            <PersonRow
              key={p.username}
              person={p}
              href={personHref(p.username)}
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
