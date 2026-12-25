import Link from "next/link";
import {
  Ban,
  Eye,
  EyeOff,
  Lock,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { VISIBILITY_COPY } from "@overload/shared/profile/visibility-copy";
import { cn } from "@/lib/utils";

/**
 * Overload 2.0 B — the profile's notes (design §4 "Notes", §6.1, §6.8, §6.9,
 * §10; contract `Note`): the raised surface with a 1 px edge, a leading map
 * icon in `textSecondary` (hidden from assistive technology), `callout`
 * words with the first clause bold. A standing note is a `note` region and
 * is never announced.
 */
export function ProfileNote({
  icon: Icon,
  strong,
  rest,
  className,
  testId,
  action,
}: {
  icon: LucideIcon;
  strong?: string;
  rest: string;
  className?: string;
  testId?: string;
  /**
   * A link after the words (Friends' hidden-from-search note, design §6.6).
   * `chevron` adds a "›" hidden from assistive technology. `wideHref`, when
   * set, is where the link goes from 1024 px (the link is drawn once per
   * width; only one is ever displayed).
   */
  action?: {
    label: string;
    href: string;
    wideHref?: string;
    chevron?: boolean;
  };
}) {
  const link = (href: string, className?: string) =>
    action ? (
      <Link
        href={href}
        className={cn(
          "font-semibold text-accent-text hover:underline",
          className,
        )}
      >
        {action.label}
        {action.chevron ? <span aria-hidden> ›</span> : null}
      </Link>
    ) : null;
  return (
    <div
      role="note"
      data-testid={testId}
      className={cn(
        "flex items-start gap-2.5 rounded-panel bg-surface-raised px-3.5 py-3 text-sm leading-5 text-text-secondary ring-1 ring-edge ring-inset",
        className,
      )}
    >
      <Icon aria-hidden strokeWidth={2} className="mt-0.5 size-4 shrink-0" />
      <p className="min-w-0">
        {strong ? (
          <strong className="font-semibold text-foreground">{strong} </strong>
        ) : null}
        {rest}
        {action ? (
          <>
            {" "}
            {action.wideHref ? (
              <>
                {link(action.href, "lg:hidden")}
                {link(action.wideHref, "hidden lg:inline")}
              </>
            ) : (
              link(action.href)
            )}
          </>
        ) : null}
      </p>
    </div>
  );
}

/**
 * The owner note (design §6.1; RD-B-18; the icon map's `ownerOnly`): who
 * sees your profile, said once under it. Since Overload 2.0 C (design §6.3)
 * its second sentence points at What friends see: "…shown above." under the
 * tabs, "…shown here." in the desktop side column (`wide`).
 */
export function OwnerNote({
  className,
  wide = false,
}: {
  className?: string;
  wide?: boolean;
}) {
  const words = PROFILE_COPY.ownerNoteShowcase;
  return (
    <ProfileNote
      icon={EyeOff}
      strong={words.strong}
      rest={wide ? words.restWide : words.rest}
      className={className}
      testId="owner-note"
    />
  );
}

/**
 * A person's privacy line (design §6.8; the icon map's `private`): their
 * training stays private, named by the display name as written or
 * `@username` (RD-B-21). Overload 2.0 C (design §6.2): shown wherever no
 * showcase is, and its words promise nothing the showcase contradicts.
 */
export function PrivacyNote({ name }: { name: string }) {
  const line = PROFILE_COPY.privacyLine(name);
  return (
    <ProfileNote
      icon={Lock}
      strong={line.strong}
      rest={line.rest}
      testId="privacy-note"
    />
  );
}

/**
 * The shown-because note (Overload 2.0 C, design §6.2; the icon map's
 * `shownToFriends`): under a friend's showcase only, beside content they
 * chose to show. It names no category they left off (design §6.4).
 */
export function ShownBecauseNote({ name }: { name: string }) {
  const line = VISIBILITY_COPY.shownBecause(name);
  return (
    <ProfileNote
      icon={Eye}
      strong={line.strong}
      rest={line.rest}
      testId="shown-because"
    />
  );
}

/**
 * A relationship's note (design §6.9; RD-B-14): an incoming request
 * (`addFriend`) or an account you blocked (`blockedPerson`). Neither says
 * anything about the other account's settings.
 */
export function RelationshipNote({
  kind,
  name,
}: {
  kind: "incoming" | "blocked";
  name: string;
}) {
  if (kind === "incoming") {
    return (
      <ProfileNote icon={UserPlus} rest={PROFILE_COPY.incomingNote(name)} />
    );
  }
  const line = PROFILE_COPY.blockedNote(name);
  return <ProfileNote icon={Ban} strong={line.strong} rest={line.rest} />;
}
