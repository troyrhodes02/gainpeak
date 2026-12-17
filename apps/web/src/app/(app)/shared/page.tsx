import Link from "next/link";
import { Download, Inbox } from "lucide-react";
import {
  GroupedList,
  IconTile,
  ROW_SHELL,
  ROW_TITLE,
  Row,
} from "@/components/layered/grouped-list";
import { SectionLabel } from "@/components/layered/section-label";
import { Tag } from "@/components/layered/tag";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { requireAccount } from "@/lib/data/account";
import { listInvitationsPage } from "@/lib/social/invitations";
import { listSharesPage } from "@/lib/sharing/shares";
import { Pagination } from "@/components/layered/pagination";
import { PageFocus } from "@/components/layered/page-focus";
import { pagedHref, readPage } from "@/lib/paging/url";
import { InvitationButton } from "@/components/social/invitation-buttons";
import { SharedWorkoutsSection } from "@/components/sharing/shared-workouts-section";
import {
  INVITATION_KIND_LABEL,
  INVITATION_STATUS_LABEL,
  SOCIAL_COPY,
  personLabel,
} from "@overload/shared/social/copy";
import { SHARE_COPY, SHARE_PAGES } from "@overload/shared/sharing/copy";
import type { InvitationSummaryDto } from "@overload/shared/contracts/social";

export const metadata = { title: "Shared · GainPeak" };

function dateLabel(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function InvitationRow({
  item,
  direction,
}: {
  item: InvitationSummaryDto;
  direction: "in" | "out";
}) {
  const line = `${INVITATION_KIND_LABEL[item.kind]} · ${item.summary} · ${
    direction === "in"
      ? SOCIAL_COPY.fromLine(personLabel(item.person))
      : SOCIAL_COPY.toLine(personLabel(item.person))
  }`;
  const body = (
    <>
      <IconTile icon={Inbox} />
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className={cn(ROW_TITLE, "truncate")}>{item.title}</span>
        <span className="truncate text-[13.5px] leading-[18px] text-text-secondary">
          {line}
        </span>
      </span>
    </>
  );
  return (
    <li className={cn(ROW_SHELL, "min-h-16")}>
      {direction === "in" ? (
        <Link
          href={`/shared/${item.id}`}
          className="-my-3 -ml-4 flex min-w-0 flex-1 items-center gap-3 py-3 pl-4 focus-visible:-outline-offset-2"
        >
          {body}
        </Link>
      ) : (
        body
      )}
      {item.status === "pending" && direction === "in" ? (
        <span className="text-[13px] text-text-secondary tabular-nums">
          {dateLabel(item.createdAt)}
        </span>
      ) : (
        <Tag
          tone={item.status === "pending" ? "accent" : "neutral"}
          // A pending invitation you sent shows Withdraw, which says it is
          // pending: on a phone the tag gives its room to the title (E5b).
          className={
            direction === "out" && item.status === "pending"
              ? "max-sm:hidden"
              : undefined
          }
        >
          {INVITATION_STATUS_LABEL[item.status]}
        </Tag>
      )}
      {direction === "out" && item.status === "pending" ? (
        <InvitationButton id={item.id} op="withdraw" />
      ) : null}
    </li>
  );
}

const LIST =
  "layered-card divide-y divide-edge overflow-hidden rounded-card p-0 text-card-foreground";
const SEGMENTS =
  "h-11 w-full rounded-control bg-surface-raised p-1 ring-1 ring-edge ring-inset group-data-[orientation=horizontal]/tabs:h-11";
const SEGMENT =
  "min-h-9 rounded-[10px] before:absolute before:inset-x-0 before:-inset-y-1 before:content-[''] text-[15px] font-medium text-text-secondary hover:text-foreground dark:text-text-secondary dark:hover:text-foreground data-[state=active]:bg-accent-soft data-[state=active]:text-accent-text group-data-[variant=default]/tabs-list:data-[state=active]:shadow-none dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-accent-soft dark:data-[state=active]:text-accent-text";

type SharedState = {
  tab: "with" | "by";
  withPage: number | null;
  byPage: number | null;
  linksPage: number | null;
};

/** `/shared?tab=by&byPage=2#…`: every list's page kept, one changed. */
function sharedHref(
  state: SharedState,
  change: Partial<SharedState>,
  anchor: string,
): string {
  const next = { ...state, ...change };
  return pagedHref(
    "/shared",
    {
      tab: next.tab === "by" ? "by" : null,
      withPage: next.withPage,
      byPage: next.byPage,
      linksPage: next.linksPage,
    },
    anchor,
  );
}

const WITH_HEADING = "shared-with-me";
const BY_HEADING = "shared-by-me";

/**
 * Pitch 27B W5: Shared with me and Shared by me (with 27A's links).
 * Overload 2.0 A4 (design §11; RD-A4-24): restyled only, in Layered, and
 * Shared with me gains More ways to share → Open a link or code (`/share`),
 * as on iPhone. What each row says is unchanged.
 *
 * GainPeak 2.0 E5b (RD-E-70, RD-E-81): each list is numbered pages of 20 —
 * Shared with me (pending first, then Earlier; `?withPage=`), Shared by me
 * (`?byPage=`) and Your shared links (`?linksPage=`) — with nothing silently
 * cut at 50. The Pending badge counts every pending invitation, not only
 * this page's. Each pager keeps the other lists' pages and the tab.
 */
export default async function SharedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const account = await requireAccount();
  const sp = await searchParams;
  const state: SharedState = {
    tab: sp.tab === "by" ? "by" : "with",
    withPage: readPage(sp, "withPage"),
    byPage: readPage(sp, "byPage"),
    linksPage: readPage(sp, "linksPage"),
  };
  const [invitations, links] = await Promise.all([
    listInvitationsPage(account, {
      incomingPage: state.withPage,
      outgoingPage: state.byPage,
    }),
    listSharesPage(account, { page: state.linksPage }),
  ]);
  const { incoming, outgoing } = invitations;
  // The pages the server answered (a page past the end is the last one), so
  // every pager link names a page that exists.
  state.withPage = incoming.page;
  state.byPage = outgoing.page;
  state.linksPage = links.page;
  const pending = incoming.items.filter((i) => i.status === "pending");
  const earlier = incoming.items.filter((i) => i.status !== "pending");
  return (
    <section className="mx-auto grid max-w-2xl gap-5 pb-20 md:pb-0">
      <h1 className="text-[30px] leading-[34px] font-medium tracking-[-0.025em]">
        Shared
      </h1>
      <Tabs defaultValue={state.tab} className="gap-0">
        <TabsList className={SEGMENTS}>
          <TabsTrigger value="with" className={SEGMENT}>
            {SOCIAL_COPY.sharedWithMe}
            {invitations.pendingIncoming > 0 ? (
              <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-soft px-1.5 text-[12px] text-accent-text tabular-nums">
                {invitations.pendingIncoming}
              </span>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="by" className={SEGMENT}>
            {SOCIAL_COPY.sharedByMe}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="with" className="grid gap-5 pt-5">
          <h2 id={WITH_HEADING} tabIndex={-1} className="sr-only">
            {SOCIAL_COPY.sharedWithMe}
          </h2>
          <PageFocus targetId={WITH_HEADING} page={incoming.page} />
          {incoming.total === 0 ? (
            <p className="px-1 text-[15px] leading-[21px] text-text-secondary">
              {SOCIAL_COPY.nothingShared}
            </p>
          ) : (
            <div className="grid gap-5">
              {pending.length > 0 ? (
                <div className="grid gap-1.5">
                  <SectionLabel>Pending</SectionLabel>
                  <ul className={LIST}>
                    {pending.map((i) => (
                      <InvitationRow key={i.id} item={i} direction="in" />
                    ))}
                  </ul>
                </div>
              ) : null}
              {earlier.length > 0 ? (
                <div className="grid gap-1.5">
                  <SectionLabel>Earlier</SectionLabel>
                  <ul className={LIST}>
                    {earlier.map((i) => (
                      <InvitationRow key={i.id} item={i} direction="in" />
                    ))}
                  </ul>
                </div>
              ) : null}
              <Pagination
                meta={incoming}
                hrefFor={(p) =>
                  sharedHref(state, { tab: "with", withPage: p }, WITH_HEADING)
                }
                label={SHARE_PAGES.with}
                className="mt-0"
              />
            </div>
          )}
          <div className="grid gap-1.5">
            <SectionLabel>{SHARE_COPY.moreWays}</SectionLabel>
            <GroupedList>
              <Row
                href="/share"
                lead={<IconTile icon={Download} />}
                title={SHARE_COPY.openLinkOrCode}
                subtitle={SHARE_COPY.openLinkOrCodeHelp}
              />
            </GroupedList>
          </div>
        </TabsContent>
        <TabsContent value="by" className="grid gap-6 pt-5">
          <h2 id={BY_HEADING} tabIndex={-1} className="sr-only">
            {SOCIAL_COPY.sharedByMe}
          </h2>
          <PageFocus targetId={BY_HEADING} page={outgoing.page} />
          <PageFocus targetId="shares-heading" page={links.page} />
          {outgoing.total === 0 ? (
            <p className="px-1 text-[15px] leading-[21px] text-text-secondary">
              {SOCIAL_COPY.nothingSent}
            </p>
          ) : (
            <div className="grid">
              <ul className={LIST}>
                {outgoing.items.map((i) => (
                  <InvitationRow key={i.id} item={i} direction="out" />
                ))}
              </ul>
              <Pagination
                meta={outgoing}
                hrefFor={(p) =>
                  sharedHref(state, { tab: "by", byPage: p }, BY_HEADING)
                }
                label={SHARE_PAGES.by}
              />
            </div>
          )}
          <SharedWorkoutsSection
            shares={links.items}
            timeZone={account.timeZone}
            pager={
              <Pagination
                meta={links}
                hrefFor={(p) =>
                  sharedHref(
                    state,
                    { tab: "by", linksPage: p },
                    "shares-heading",
                  )
                }
                label={SHARE_PAGES.links}
              />
            }
          />
        </TabsContent>
      </Tabs>
    </section>
  );
}
