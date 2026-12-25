import { requireAccount } from "@/lib/data/account";
import { listBlockedPage } from "@/lib/social/friends";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { FRIENDS_PAGES, SOCIAL_COPY } from "@overload/shared/social/copy";
import { Pagination } from "@/components/layered/pagination";
import { PageFocus } from "@/components/layered/page-focus";
import { pagedHref, readPage } from "@/lib/paging/url";
import { PeopleList, PersonRow } from "@/components/social/person-row";
import { PeopleSubHeader } from "@/components/social/person-profile";
import { RelationshipButton } from "@/components/social/relationship-actions";

export const metadata = { title: "Blocked accounts · GainPeak" };

const LIST_ID = "blocked-list";

/**
 * Blocked accounts (Pitch 27B W1; Overload 2.0 B design §6.6: the shipped
 * screen, reached from the Friends list's last row, in the Friends pane
 * from 1024 px): the account's own blocks, each with Unblock. GainPeak 2.0
 * E5b (RD-E-79): newest first, 20 a page (`?page=`).
 */
export default async function BlockedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const account = await requireAccount();
  const page = await listBlockedPage(account, {
    page: readPage(await searchParams),
  });
  const blocked = page.items;
  return (
    <div data-testid="blocked-accounts" className="grid gap-4">
      <PeopleSubHeader
        as="h1"
        title={PROFILE_COPY.blockedAccounts}
        wide="title"
      />
      <span id={LIST_ID} tabIndex={-1} className="sr-only">
        {PROFILE_COPY.blockedAccounts}
      </span>
      <PageFocus targetId={LIST_ID} page={page.page} />
      {page.total === 0 ? (
        <p className="px-1 text-sm leading-5 text-text-secondary">
          {SOCIAL_COPY.noBlocked}
        </p>
      ) : (
        <PeopleList
          label={PROFILE_COPY.blockedAccounts}
          pager={
            <Pagination
              meta={page}
              label={FRIENDS_PAGES.blocked}
              hrefFor={(p) => pagedHref("/people/blocked", { page: p })}
              className="mt-1"
            />
          }
        >
          {blocked.map((p) => (
            <PersonRow
              key={p.username}
              person={p}
              href={null}
              subtitle={`@${p.username}`}
              trailing={
                <RelationshipButton
                  username={p.username}
                  op="unblock"
                  label={SOCIAL_COPY.unblock}
                  variant="secondary"
                  size="sm"
                />
              }
            />
          ))}
        </PeopleList>
      )}
    </div>
  );
}
