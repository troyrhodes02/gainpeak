import { requireAccount } from "@/lib/data/account";
import { listFriends } from "@/lib/social/friends";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { SOCIAL_COPY } from "@overload/shared/social/copy";
import { PeopleList, PersonRow } from "@/components/social/person-row";
import { PeopleSubHeader } from "@/components/social/person-profile";
import { RelationshipButton } from "@/components/social/relationship-actions";

export const metadata = { title: "Blocked accounts · Overload" };

/**
 * Blocked accounts (Pitch 27B W1; Overload 2.0 B design §6.6: the shipped
 * screen, reached from the Friends list's last row, in the Friends pane
 * from 1024 px): the account's own blocks, each with Unblock.
 */
export default async function BlockedPage() {
  const account = await requireAccount();
  const { blocked } = await listFriends(account);
  return (
    <div data-testid="blocked-accounts" className="grid gap-4">
      <PeopleSubHeader
        as="h1"
        title={PROFILE_COPY.blockedAccounts}
        wide="title"
      />
      {blocked.length === 0 ? (
        <p className="px-1 text-sm leading-5 text-text-secondary">
          {SOCIAL_COPY.noBlocked}
        </p>
      ) : (
        <PeopleList label={PROFILE_COPY.blockedAccounts}>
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
