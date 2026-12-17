import { Suspense } from "react";
import Link from "next/link";
import { requireAccount } from "@/lib/data/account";
import { getMySocial } from "@/lib/social/profiles";
import { listFriendsPage } from "@/lib/social/friends";
import { getSocialCounts, listInvitationsPage } from "@/lib/social/invitations";
import { getProfileSummary } from "@/lib/profile/summary";
import { getMyShowcase } from "@/lib/profile/showcase";
import { listRecentBlocks } from "@/lib/plan/queries";
import { todayIso } from "@overload/shared/plan/calendar";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { YOU_COPY } from "@overload/shared/social/you";
import { SectionLabel } from "@/components/layered/section-label";
import { Button } from "@/components/ui/button";
import { AchievementsSection } from "@/components/profile/achievements";
import { BlocksList } from "@/components/profile/blocks-list";
import { HighlightTiles } from "@/components/profile/highlight-tile";
import {
  InboxRows,
  pendingIncoming,
  type InboxData,
} from "@/components/profile/inbox-rows";
import { SideCards } from "@/components/profile/side-cards";
import { OwnerNote } from "@/components/profile/notes";
import {
  ProfileHeader,
  ProfileTopBar,
} from "@/components/profile/profile-header";
import { ProfileTabs } from "@/components/profile/profile-tabs";
import { ReadFailedLine } from "@/components/profile/read-failed-line";
import { WorkoutsSkeleton } from "@/components/profile/workout-grid";
import { WhatFriendsSeeSkeleton } from "@/components/profile/what-friends-see";
import {
  WHAT_FRIENDS_SEE_ID,
  WHAT_FRIENDS_SEE_SIDE_ID,
} from "@/components/profile/showcase-links";
import type { ShowcaseDto } from "@overload/shared/contracts/visibility";
import { settle, type Settled } from "./reads";
import { YouWhatFriendsSee } from "./what-friends-see-section";
import { YouWorkouts } from "./workouts-section";

export const metadata = { title: "You · GainPeak" };

/**
 * Invitations the inbox reads: it shows the two newest pending ones, and the
 * paged read sorts pending first, newest first.
 */
const INBOX_INVITATIONS = 2;

/**
 * You (Overload 2.0 B, spec §10.1; design §6.1–§6.5, §6.11, §8, §9;
 * `p3s-me-*`, `p3s-meWorkouts-*`, `p3w-mwYou-*`, `p3w-dProfile-*`): your
 * profile, owner-only. Every value is read on the server, for this account
 * only, through the scoped reads: your own fields (`getMySocial`), the
 * profile summary (counts, achievements, Highlights and finished workouts
 * per block; RD-B-43, no Pro value), your three most relevant blocks and
 * four most recent finished workouts (GainPeak 2.0 E5b, RD-E-72),
 * and the shipped friends, invitations and badge counts. Nothing about any
 * other account appears except your own friend count and the names of the
 * people who sent you requests and invitations, as Friends and Shared
 * already show them.
 *
 * Each read fails on its own (RD-B-32): its part shows a line with Retry,
 * and a failed summary never shows zeros, with one Retry for it (RD-B-82).
 * Every tab's panel is rendered here and stays mounted, so choosing a tab
 * fetches nothing (RD-B-69, RD-B-80); the Workouts panel streams in its own
 * `<Suspense>`, so it never holds up the page (RD-B-79).
 *
 * Overload 2.0 C (spec §10.1; design §6.3; RD-C-21, RD-C-28): WHAT FRIENDS
 * SEE, your own settings and rows through `getMyShowcase` (the projection a
 * friend receives), streamed in its own `<Suspense>` with its own failure
 * line: after the panels and before the owner note, in the desktop side
 * column above it from 1024 px. One read feeds both places. Each place's
 * anchor is on its wrapper, outside the streamed content, so "See what
 * friends see" lands on it before the read arrives (RD-C-89). An account
 * with no username shows friends nothing (the grant needs a username), so
 * its preview says nothing is shown whatever its settings (RD-C-90).
 */
export default async function YouPage() {
  const account = await requireAccount();
  const today = todayIso(account.timeZone);
  // Started now, awaited only inside its <Suspense> boundaries.
  const showcase = settle("showcase", getMyShowcase(account));
  // A page that answers early (its profile read failed) never awaits it.
  showcase.catch(() => {});
  const [me, summary, home, friends, invitations, counts] = await Promise.all([
    settle("social", getMySocial(account)),
    settle("summary", getProfileSummary(account)),
    settle("library", listRecentBlocks(account)),
    // Bounded (GainPeak 2.0 E5b): the inbox rows show three requests and two
    // pending invitations, and the badges come from the counts.
    settle("friends", listFriendsPage(account, { pageSize: 3 })),
    settle(
      "invitations",
      listInvitationsPage(account, { pageSize: INBOX_INVITATIONS }),
    ),
    settle("counts", getSocialCounts(account)),
  ]);

  if (!me.ok) {
    return (
      <section
        data-wide-page
        className="mx-auto grid w-full max-w-[720px] gap-4"
      >
        <div className="relative grid gap-4">
          <ProfileTopBar me={null} />
          <h1 className="sr-only">{YOU_COPY.title}</h1>
        </div>
        <ReadFailedLine
          message={PROFILE_COPY.profileFailed}
          testId="profile-failed"
        />
      </section>
    );
  }

  const profile = me.value;
  // Friends receive nothing from an account with no username (RD-C-90).
  const preview: Promise<Settled<ShowcaseDto>> = profile.username
    ? showcase
    : Promise.resolve({ ok: true, value: {} });
  const summaryValue = summary.ok ? summary.value : null;
  const inbox: InboxData = {
    requests: friends.ok ? friends.value.incoming.items : null,
    pending: invitations.ok
      ? pendingIncoming(invitations.value.incoming.items)
      : null,
    counts: counts.ok ? counts.value : null,
  };
  // GainPeak 2.0 E5b (PROFILE-01; RD-E-72, RD-E-78): the active block, then
  // the most recently changed, three at most; View all blocks → Plan Library.
  const blocks = home.ok ? home.value.blocks : null;
  const blockWorkouts = summaryValue?.blockWorkouts ?? null;

  const blocksContent =
    blocks === null ? (
      <ReadFailedLine
        message={PROFILE_COPY.blocksFailed}
        testId="blocks-failed"
      />
    ) : (
      <BlocksList
        blocks={blocks}
        todayIso={today}
        blockWorkouts={blockWorkouts}
        viewAll
      />
    );

  const highlights = (
    <>
      {summaryValue === null ? (
        // The summary's one Retry is the header's (RD-B-82); here, the line.
        <p
          role="status"
          data-testid="highlights-failed"
          className="flex min-h-11 items-center text-sm leading-5 text-text-secondary"
        >
          {PROFILE_COPY.highlightsFailed}
        </p>
      ) : summaryValue.highlights.length === 0 ? (
        <div className="grid justify-items-center gap-3.5 px-2 py-7 text-center">
          <p className="text-sm leading-5 text-text-secondary">
            {PROFILE_COPY.highlightsEmpty}
          </p>
          <Button asChild size="sm">
            <Link href="/">{PROFILE_COPY.goToToday}</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-2">
          <HighlightTiles
            items={summaryValue.highlights}
            todayIso={today}
            unit={account.weightUnit}
          />
          <Link
            href="/history/exercises"
            className="inline-flex min-h-11 items-center justify-self-end rounded-md px-1 text-[13.5px] font-semibold text-accent-text hover:underline"
          >
            {PROFILE_COPY.allExercises} ›
          </Link>
        </div>
      )}
      {/* Desktop: the tiles, then BLOCKS, then Achievements (RD-B-24). */}
      {blocks && blocks.length > 0 ? (
        <div className="hidden gap-2 lg:grid" data-testid="highlights-blocks">
          <SectionLabel>{PROFILE_COPY.blocksSection}</SectionLabel>
          {blocksContent}
        </div>
      ) : null}
      {summaryValue ? (
        <AchievementsSection
          achievements={summaryValue.achievements}
          todayIso={today}
          unit={account.weightUnit}
        />
      ) : null}
    </>
  );

  const workouts = (
    <Suspense fallback={<WorkoutsSkeleton />}>
      <YouWorkouts account={account} todayIso={today} />
    </Suspense>
  );

  return (
    <section
      data-wide-page
      className="mx-auto grid w-full gap-4 md:max-w-[720px] md:gap-5 lg:max-w-[1200px] lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_1fr] lg:gap-x-6"
    >
      <div className="relative grid gap-4 md:gap-5 lg:col-start-1 lg:row-start-1">
        <ProfileTopBar me={profile} />
        <ProfileHeader
          me={profile}
          counts={summaryValue?.counts ?? null}
          countsFailed={summaryValue === null}
        />
        <InboxRows data={inbox} className="md:hidden" />
      </div>
      <div className="hidden gap-3.5 md:grid lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
        <SideCards data={inbox} />
        <div
          id={WHAT_FRIENDS_SEE_SIDE_ID}
          className="hidden scroll-mt-6 lg:grid"
        >
          <Suspense fallback={<WhatFriendsSeeSkeleton />}>
            <YouWhatFriendsSee read={preview} />
          </Suspense>
        </div>
        <OwnerNote wide className="hidden lg:flex" />
      </div>
      <div className="grid content-start gap-5 lg:col-start-1 lg:row-start-2">
        <ProfileTabs
          panels={{
            highlights,
            blocks: blocksContent,
            workouts,
          }}
        />
        <div id={WHAT_FRIENDS_SEE_ID} className="grid scroll-mt-6 lg:hidden">
          <Suspense fallback={<WhatFriendsSeeSkeleton />}>
            <YouWhatFriendsSee read={preview} />
          </Suspense>
        </div>
        <OwnerNote className="lg:hidden" />
      </div>
    </section>
  );
}
