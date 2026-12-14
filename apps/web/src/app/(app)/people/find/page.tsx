import Link from "next/link";
import { User } from "lucide-react";
import { requireAccount } from "@/lib/data/account";
import { getMySocial } from "@/lib/social/profiles";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { SOCIAL_COPY } from "@overload/shared/social/copy";
import { ACCOUNT_DETAILS_HREF } from "@/components/profile/profile-header";
import { PeopleSearch } from "@/components/social/people-search";
import { PeopleSubHeader } from "@/components/social/person-profile";
import { settle } from "../../you/reads";

export const metadata = { title: "Find people · Overload" };

/**
 * F2 Find people (Overload 2.0 B, spec §10.1; design §6.7; `p3s-states-*`
 * frame 6; RD-B-31, RD-B-59): the shipped username search on its own
 * screen, in the Friends pane from 1024 px. Its rules are unchanged (prefix,
 * 3+ characters, 10 results, discoverable accounts only, never anyone
 * blocked either way). A lifter with no username is told to choose one
 * first (design §6.11), with the link You uses.
 */
export default async function FindPeoplePage() {
  const account = await requireAccount();
  const me = await settle("social", getMySocial(account));
  const needsUsername = me.ok && !me.value.username;
  return (
    <div data-testid="find-people" className="grid gap-4">
      <PeopleSubHeader as="h1" title={SOCIAL_COPY.findPeople} wide="title" />
      {needsUsername ? (
        <Link
          href={ACCOUNT_DETAILS_HREF}
          data-testid="choose-username"
          className="flex min-h-11 items-start gap-2.5 rounded-panel bg-surface-raised px-3.5 py-3 text-sm leading-5 font-semibold text-accent-text ring-1 ring-edge ring-inset hover:underline"
        >
          <User
            aria-hidden
            strokeWidth={2}
            className="mt-0.5 size-4 shrink-0"
          />
          {PROFILE_COPY.chooseUsername}
        </Link>
      ) : null}
      <PeopleSearch />
    </div>
  );
}
