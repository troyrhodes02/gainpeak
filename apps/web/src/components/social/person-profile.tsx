import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft, Search, UserX } from "lucide-react";
import type { PersonDto } from "@overload/shared/contracts/social";
import { PROFILE_COPY, personName } from "@overload/shared/profile/copy";
import { SOCIAL_COPY, relationshipHint } from "@overload/shared/social/copy";
import { PlaceholderAvatar } from "@/components/layered/avatar";
import { IconTile } from "@/components/layered/grouped-list";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const FRIENDS_LIST_HREF = "/people";
export const FIND_PEOPLE_HREF = "/people/find";

/** A 44 px header capsule (design §6.6, §6.8; `p3s-friends-*`). */
export const HEADER_CAPSULE =
  "grid size-11 shrink-0 place-items-center rounded-full border border-edge-strong bg-card text-foreground hover:bg-surface-raised";

/**
 * A Friends sub-page's header on a phone (design §6.6–§6.10; `p3s-friend-*`,
 * `p3s-states-*`): the back capsule, the title centred, and an optional
 * trailing control. From 1024 px the page sits in the Friends pane: with
 * `wide="title"` the title stays, left-aligned, as the pane's title (and
 * `trailingWide` keeps the trailing control, the send page's Cancel); with
 * `wide="hidden"` the whole header goes (a person's profile, whose name is
 * its heading).
 */
export function PeopleSubHeader({
  title,
  as: Title = "p",
  back = FRIENDS_LIST_HREF,
  trailing,
  trailingWide = false,
  wide = "hidden",
}: {
  title: string;
  as?: "h1" | "p";
  /** Where Back goes; null draws no back (the send page closes instead). */
  back?: string | null;
  trailing?: ReactNode;
  trailingWide?: boolean;
  wide?: "hidden" | "title";
}) {
  return (
    <div
      data-testid="people-sub-header"
      className={cn(
        "grid grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2 pb-1",
        wide === "hidden"
          ? "lg:hidden"
          : trailingWide
            ? "lg:grid-cols-[minmax(0,1fr)_44px]"
            : "lg:grid-cols-1",
      )}
    >
      {back ? (
        <Link
          href={back}
          aria-label="Back"
          className={cn(HEADER_CAPSULE, "lg:hidden")}
        >
          <ChevronLeft aria-hidden strokeWidth={2} className="size-5" />
        </Link>
      ) : (
        <span aria-hidden className="lg:hidden" />
      )}
      <Title
        className={cn(
          "truncate text-center text-[17px] leading-[22px] font-semibold tracking-[-0.01em]",
          wide === "title" && "lg:text-left lg:text-[22px] lg:leading-7",
        )}
      >
        {title}
      </Title>
      {trailing ? (
        <span className={cn("justify-self-end", !trailingWide && "lg:hidden")}>
          {trailing}
        </span>
      ) : (
        <span aria-hidden className="lg:hidden" />
      )}
    </div>
  );
}

/** The hint under a person's name (design §6.8 item 4; `p3s-states-*`). */
export function personHint(
  relationship: PersonDto["relationship"],
): string | null {
  if (relationship === "outgoing") return PROFILE_COPY.requested;
  if (relationship === "friends" || relationship === "incoming") {
    return relationshipHint(relationship);
  }
  return null;
}

/**
 * Who this person is (design §6.8 items 2–5; `p3s-friend-*`): the avatar
 * (88; 96 in the desktop pane) with the `edgeStrong` ring, the name as
 * typed or `@username` (the page's `h1`, design §10), "@jordan_lee ·
 * Friends", and the bio, centred. Exactly the shipped public fields
 * (RD-B-2): nothing about their training, settings or counts.
 */
export function PersonSummary({
  person,
  bio,
  headingLevel = 1,
}: {
  person: PersonDto;
  bio: string | null;
  headingLevel?: 1 | 3;
}) {
  const Heading = headingLevel === 1 ? "h1" : "h3";
  const hint = personHint(person.relationship);
  return (
    <div className="grid justify-items-center gap-1.5 text-center">
      <PlaceholderAvatar size={88} wideSize={96} wideFrom="lg" />
      <Heading
        data-testid="person-name"
        className="mt-2 max-w-full truncate text-[23px] leading-7 font-medium tracking-[-0.022em]"
      >
        {personName(person)}
      </Heading>
      <p
        data-testid="person-handle"
        className="text-[15px] leading-5 text-text-secondary"
      >
        @{person.username}
        {hint ? ` · ${hint}` : ""}
      </p>
      {bio ? (
        <p className="max-w-[320px] text-[15px] leading-[21px] whitespace-pre-line">
          {bio}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Not found (design §6.9; `p3s-states-*` frame 4; 27B RD-29): one state for
 * a missing, hidden, suspended or blocking account, so none can be told
 * apart. It takes nothing about the person: the markup is the same
 * whatever was asked for (the gallery alone lowers its heading level).
 * Search again opens Find people.
 */
export function PersonNotFound({
  headingLevel = 1,
}: {
  headingLevel?: 1 | 3;
} = {}) {
  const Heading = headingLevel === 1 ? "h1" : "h3";
  return (
    <div data-testid="person-not-found" className="grid gap-4">
      <PeopleSubHeader title={PROFILE_COPY.profileTitle} />
      <div className="grid justify-items-center gap-2.5 px-4 py-24 text-center lg:py-20">
        <IconTile icon={UserX} />
        <Heading className="text-[17px] leading-[22px] font-medium tracking-[-0.01em]">
          {SOCIAL_COPY.notFound}
        </Heading>
        <p className="text-[15px] leading-5 text-text-secondary">
          {PROFILE_COPY.notFoundHelp}
        </p>
        <Button asChild size="sm" variant="secondary" className="mt-1">
          <Link href={FIND_PEOPLE_HREF}>
            <Search aria-hidden strokeWidth={2} />
            {PROFILE_COPY.searchAgain}
          </Link>
        </Button>
      </div>
    </div>
  );
}
