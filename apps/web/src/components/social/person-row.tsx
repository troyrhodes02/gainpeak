import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import type { PersonDto } from "@overload/shared/contracts/social";
import { personName } from "@overload/shared/profile/copy";
import { relationshipHint } from "@overload/shared/social/copy";
import { PlaceholderAvatar } from "@/components/layered/avatar";
import { ROW_TITLE } from "@/components/layered/grouped-list";
import { SectionLabel } from "@/components/layered/section-label";
import { cn } from "@/lib/utils";

/** A person's row subtitle: "@nina_lifts", or with a relationship hint. */
export const PERSON_SUBTITLE =
  "truncate text-[13.5px] leading-[18px] text-text-secondary";

/**
 * A person in a list (Overload 2.0 B, design §6.6, §6.7, §13 `PersonRow`;
 * `p3s-friends-*`): the 40 px placeholder avatar, the name as typed (or
 * `@username`, RD-B-21) and a subtitle, in a Layered row at least 60 tall.
 * The body opens the profile; a trailing control sits beside it, never
 * inside the link. `selected` marks the person the desktop pane shows
 * (from 1024 px, surfaceRaised with the accentEdge outline). It takes the
 * shipped `PersonDto` only (RD-B-61).
 */
export function PersonRow({
  person,
  trailing,
  href = `/people/${person.username}`,
  subtitle,
  selected = false,
}: {
  person: PersonDto;
  trailing?: ReactNode;
  href?: string | null;
  /** Defaults to "@username", with the relationship hint where one helps. */
  subtitle?: string;
  /**
   * The pane shows this person: `true` on their profile (`aria-current`
   * "page"), `"within"` on a page under it, the send picker ("true").
   */
  selected?: boolean | "within";
}) {
  const hint = relationshipHint(person.relationship);
  const sub =
    subtitle ??
    `@${person.username}${hint && person.relationship !== "none" && person.relationship !== "blocked" ? ` · ${hint}` : ""}`;
  const body = (
    <>
      <PlaceholderAvatar size={40} />
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className={cn(ROW_TITLE, "truncate")}>{personName(person)}</span>
        <span className={PERSON_SUBTITLE}>{sub}</span>
      </span>
    </>
  );
  return (
    <li
      data-selected={selected || undefined}
      className={cn(
        "flex min-h-[60px] items-center gap-2 py-2 pr-2 pl-4",
        // design §6.6: the selected row is surfaceRaised with an accentEdge
        // outline (`p3w-dFriends-*`), marked from 1024 px only.
        selected &&
          "lg:rounded-panel lg:bg-surface-raised lg:ring-1 lg:ring-accent-edge lg:ring-inset",
      )}
    >
      {href ? (
        <Link
          href={href}
          aria-current={
            selected === "within" ? "true" : selected ? "page" : undefined
          }
          className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-md focus-visible:outline-offset-2"
        >
          {body}
          {trailing ? null : (
            <ChevronRight
              aria-hidden
              strokeWidth={2}
              className="mr-2 size-4 shrink-0 text-text-secondary"
            />
          )}
        </Link>
      ) : (
        <span className="flex min-h-11 min-w-0 flex-1 items-center gap-3">
          {body}
        </span>
      )}
      {trailing ? <span className="shrink-0">{trailing}</span> : null}
    </li>
  );
}

/**
 * A grouped list of people (design §6.6): an optional section label
 * ("REQUESTS · 2") over one Layered card with hairline dividers.
 */
export function PeopleList({
  title,
  label,
  children,
  className,
  pager = null,
}: {
  title?: string;
  /** Names the list when it has no visible title. */
  label?: string;
  children: ReactNode;
  className?: string;
  /** GainPeak 2.0 E5b: the list's pager, under the card (RD-E-79). */
  pager?: ReactNode;
}) {
  return (
    <section className={cn("grid gap-2", className)}>
      {title ? (
        <div className="px-1">
          <SectionLabel>{title}</SectionLabel>
        </div>
      ) : null}
      <ul
        aria-label={title ? undefined : label}
        className="layered-card overflow-hidden rounded-card p-0 text-card-foreground [&>li+li]:border-t [&>li+li]:border-edge"
      >
        {children}
      </ul>
      {pager}
    </section>
  );
}
