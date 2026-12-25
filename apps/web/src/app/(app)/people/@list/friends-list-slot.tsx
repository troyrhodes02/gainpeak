import { requireAccount } from "@/lib/data/account";
import { listFriendsPage } from "@/lib/social/friends";
import { getMySocial } from "@/lib/social/profiles";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { FRIENDS_PAGES } from "@overload/shared/social/copy";
import { ReadFailedLine } from "@/components/profile/read-failed-line";
import { FriendsList } from "@/components/social/friends-list";
import { Pagination } from "@/components/layered/pagination";
import { pagedHref, readPage, readText } from "@/lib/paging/url";
import { settle } from "../../you/reads";

/** The Friends lists' URL state (GainPeak 2.0 E5b; RD-E-79). */
type ListState = {
  q: string;
  requestsPage: number | null;
  sentPage: number | null;
  friendsPage: number | null;
};

function listParams(state: ListState) {
  return {
    q: state.q,
    requestsPage: state.requestsPage,
    sentPage: state.sentPage,
    friendsPage: state.friendsPage,
  };
}

/**
 * Friends' list (Overload 2.0 B, spec §10.1, §10.2; design §6.6, §9;
 * RD-B-22, RD-B-31, RD-B-38), beside every page under `/people` from
 * 1024 px and alone on `/people` below it.
 *
 * GainPeak 2.0 E5b (RD-E-70, RD-E-79): a parallel-route slot rather than the
 * layout's own read, because a layout never sees the URL's search params and
 * the lists now page there: `?requestsPage=`, `?sentPage=`, `?friendsPage=`
 * (20 a page each) and `?q=` (the search, run on the server over every
 * friend). The slot's `page.tsx` (for `/people`) and its required
 * catch-all `[...rest]/page.tsx` (every path below it; Next.js refuses an
 * optional catch-all beside `/people`'s own page) both render this, so the
 * list shows beside a profile, Find people, the send picker and Blocked
 * accounts, keeping its pages (each row links with them). The reads
 * are the account's own (`listFriendsPage`: public fields and the
 * relationship only; `getMySocial`), each failing on its own line.
 */
export default async function FriendsListSlot({
  params,
  searchParams,
}: {
  params: Promise<{ rest?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const account = await requireAccount();
  const [{ rest }, sp] = await Promise.all([params, searchParams]);
  const state: ListState = {
    q: readText(sp, "q"),
    requestsPage: readPage(sp, "requestsPage"),
    sentPage: readPage(sp, "sentPage"),
    friendsPage: readPage(sp, "friendsPage"),
  };
  const [lists, me] = await Promise.all([
    settle(
      "friends",
      listFriendsPage(account, {
        q: state.q,
        requestsPage: state.requestsPage,
        sentPage: state.sentPage,
        friendsPage: state.friendsPage,
      }),
    ),
    settle("social", getMySocial(account)),
  ]);
  if (!lists.ok) {
    return (
      <ReadFailedLine
        message={PROFILE_COPY.friendsFailed}
        testId="friends-failed"
      />
    );
  }
  const path = `/people${(rest ?? []).map((s) => `/${encodeURIComponent(s)}`).join("")}`;
  // The pages the server answered (a page past the end is the last one).
  const answered: ListState = {
    q: lists.value.q,
    requestsPage: lists.value.incoming.page,
    sentPage: lists.value.outgoing.page,
    friendsPage: lists.value.friends.page,
  };
  const listQuery = pagedHref("", listParams(answered)).replace(/^\?/, "");
  const pager = (
    key: "requestsPage" | "sentPage" | "friendsPage",
    meta: typeof lists.value.friends,
    label: string,
  ) => (
    <Pagination
      meta={meta}
      label={label}
      hrefFor={(p) => pagedHref(path, { ...listParams(answered), [key]: p })}
      className="mt-1"
    />
  );
  return (
    <FriendsList
      lists={{
        friends: lists.value.friends,
        incoming: lists.value.incoming,
        outgoing: lists.value.outgoing,
      }}
      blockedCount={lists.value.blockedCount}
      hidden={me.ok ? !me.value.discoverable : false}
      q={lists.value.q}
      listQuery={listQuery}
      pagers={{
        incoming: pager(
          "requestsPage",
          lists.value.incoming,
          FRIENDS_PAGES.requests,
        ),
        outgoing: pager("sentPage", lists.value.outgoing, FRIENDS_PAGES.sent),
        friends: pager(
          "friendsPage",
          lists.value.friends,
          FRIENDS_PAGES.friends,
        ),
      }}
    />
  );
}
