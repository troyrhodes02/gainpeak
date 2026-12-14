import Link from "next/link";
import { Send } from "lucide-react";
import type { BetweenYouRow } from "@overload/shared/profile/between-you";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { IconTile, Row, ROW_SHELL } from "@/components/layered/grouped-list";
import { SectionLabel } from "@/components/layered/section-label";
import { KIND_ICON, SHARED_HREF } from "@/components/profile/inbox-rows";
import { ReadFailedLine } from "@/components/profile/read-failed-line";
import { cn } from "@/lib/utils";

const SUBTITLE = "text-[13px] leading-[18px] text-text-secondary tabular-nums";

/**
 * BETWEEN YOU (Overload 2.0 B, design §6.8 item 7; `p3s-friend-*`,
 * `p3w-dFriends-*`; RD-B-13, RD-B-15, RD-B-45, RD-B-49): the viewer's own
 * invitations with this person, from the shipped `listInvitations` answer
 * filtered by `betweenYou`, newest first, at most ten. Their pending
 * invitation has Open; their accepted one opens with a chevron; your sends
 * have no trailing (the outbox has no detail screen). "All in Shared ›"
 * closes the section. `rows` is null when the inbox read failed: its own
 * line with Retry, inside the section (design §8).
 *
 * The page renders it only for a person it resolved and has not blocked;
 * never for not-found (RD-B-13).
 */
export function BetweenYou({ rows }: { rows: BetweenYouRow[] | null }) {
  return (
    <section data-testid="between-you" className="grid w-full gap-2">
      <div className="px-1">
        <SectionLabel>{PROFILE_COPY.betweenYou}</SectionLabel>
      </div>
      {rows === null ? (
        <ReadFailedLine
          message={PROFILE_COPY.betweenYouFailed}
          testId="between-you-failed"
          className="px-1"
        />
      ) : rows.length === 0 ? (
        <p className="px-1 text-sm leading-5 text-text-secondary">
          {PROFILE_COPY.nothingBetween}
        </p>
      ) : (
        <>
          <ul className="layered-card overflow-hidden rounded-card p-0 text-card-foreground [&>li+li>*]:border-t [&>li+li>*]:border-edge">
            {rows.map((r) => (
              <BetweenYouItem key={r.id} row={r} />
            ))}
          </ul>
          <Link
            href={SHARED_HREF}
            className="inline-flex min-h-11 items-center justify-self-end rounded-md px-1 text-[13.5px] font-semibold text-accent-text hover:underline"
          >
            {PROFILE_COPY.allInShared} ›
          </Link>
        </>
      )}
    </section>
  );
}

function BetweenYouItem({ row }: { row: BetweenYouRow }) {
  const lead = (
    <IconTile icon={row.direction === "in" ? KIND_ICON[row.kind] : Send} />
  );
  if (row.action === "view") {
    return (
      <Row
        href={`/shared/${row.id}`}
        lead={lead}
        title={row.title}
        subtitle={row.subtitle}
        className="min-h-[60px] py-2"
      />
    );
  }
  return (
    <li data-testid="between-you-row">
      <div className={cn(ROW_SHELL, "min-h-[60px] py-2")}>
        <span className="shrink-0">{lead}</span>
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span className="text-base leading-[22px] font-semibold break-words">
            {row.title}
          </span>
          <span className={SUBTITLE}>{row.subtitle}</span>
        </span>
        {row.action === "open" ? (
          <Link
            href={`/shared/${row.id}`}
            aria-label={PROFILE_COPY.openLabel(row.title)}
            className="relative inline-flex h-9 shrink-0 items-center rounded-full bg-accent-soft px-3.5 text-sm font-semibold text-accent-text after:absolute after:-inset-1 after:content-[''] hover:ring-1 hover:ring-accent-edge hover:ring-inset"
          >
            {PROFILE_COPY.open}
          </Link>
        ) : null}
      </div>
    </li>
  );
}
