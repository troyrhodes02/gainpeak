import { useEffect, useRef, useState, type ComponentRef } from "react";
import {
  AccessibilityInfo,
  Pressable,
  ScrollView,
  Text as RNText,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { YOU_COPY } from "@overload/shared/social/you";
import {
  PROFILE_KEYS,
  useProfileRecent,
  useProfileSummary,
} from "../api/profile";
import { useMe } from "../api/queries";
import {
  useFriendsPage,
  useInvitationsPage,
  useMySocial,
  useSocialCounts,
} from "../api/social";
import {
  useRefetchWhenFocused,
  useRefetchWhenInvalidatedWhileFocused,
} from "../api/training";
import { useMyShowcase, VISIBILITY_KEYS } from "../api/visibility";
import { useAccountToday } from "../history/account-today";
import { CallsFailedLine } from "../insights/CallsFailedLine";
import {
  TAB_BAR_HEIGHT,
  TourScrollProvider,
  useTourScroll,
} from "../tour/anchors";
import { clampOffset } from "../tour/geometry";
import { Button } from "../ui/Button";
import { PullRefresh } from "../ui/PullRefresh";
import { Skeleton, SkeletonCard } from "../ui/Skeleton";
import { Text } from "../ui/Text";
import { useTheme } from "../ui/ThemeProvider";
import { useReduceMotion } from "../ui/useReduceMotion";
import { Achievements } from "./Achievements";
import { BlocksList } from "./BlocksList";
import { COMPACT_BAR_HEIGHT, CompactProfileBar } from "./CompactProfileBar";
import { HighlightTiles } from "./HighlightTile";
import { InboxRows, pendingIncoming, type InboxData } from "./InboxRows";
import { OwnerNote } from "./Notes";
import {
  ProfileHandleRow,
  ProfileHeader,
  profileName,
  type CountKey,
  type OwnFields,
} from "./ProfileHeader";
import {
  PROFILE_HREF,
  PROFILE_TABS,
  highlightHref,
  profileBlockHref,
  profileWorkoutHref,
  readFailed,
  type ProfileTab,
} from "./profile-model";
import { ProfileTabs } from "./ProfileTabs";
import {
  firstParam,
  isSectionParam,
  SECTION_FOCUS_MS,
  SECTION_SETTLE_MS,
  SHOWN_TO_FRIENDS_HREF,
  WHAT_FRIENDS_SEE_SECTION,
} from "./showcase-links";
import { WhatFriendsSee, type WhatFriendsSeeRead } from "./WhatFriendsSee";
import { RecentWorkouts } from "./WorkoutGrid";

/** You's inbox reads the first page of each paged social list. */
const FIRST_FRIENDS_PAGE = {
  q: "",
  requestsPage: 1,
  sentPage: 1,
  friendsPage: 1,
} as const;
const FIRST_INVITATIONS_PAGE = { incomingPage: 1, outgoingPage: 1 } as const;

/**
 * Y1 Your profile, the You tab's root (Overload 2.0 B spec §11; design §6.1,
 * §6.3–§6.5, §6.11, §8, §10; `p3s-me-*`, `p3s-meWorkouts-*`): the handle row
 * with Help and Settings, the ProfileHeader with three counts, the Friend
 * requests and Shared with me rows, the Highlights · Blocks · Workouts tabs,
 * and the owner note. Everything here is your own, from owner-only reads
 * served only to your bearer token; nothing about another account appears
 * except the names of people who sent you requests or invitations, as
 * Friends and Shared already show them.
 *
 * Each read fails on its own with its own line and Retry (RD-B-32); a
 * failed summary never shows zeros and has one Retry (RD-B-82). The summary
 * re-reads whenever You is shown, and at once if a write marks it stale
 * while You is in view (RD-B-52). The chosen tab is screen state, kept
 * across a push and pop; a tab's panel stays mounted once shown. Pull to
 * refresh re-reads everything on the screen. Once the header scrolls under
 * the top, the compact bar fades in (RD-B-27).
 *
 * Overload 2.0 C (spec §11; design §6.3; RD-C-21, RD-C-28, RD-C-38,
 * RD-C-90): What friends see sits after the tabs and above the owner note,
 * from `GET /me/showcase`, re-read when You is shown and when a write marks
 * it while You is in view. Without a username friends receive nothing, so
 * the card shows nothing shown and asks for nothing. `?section=
 * what-friends-see` (Profile & privacy's "See what friends see") jumps to it.
 */
export function ProfileScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const client = useQueryClient();
  const tourScroll = useTourScroll();

  const me = useMe(true);
  const social = useMySocial();
  const summary = useProfileSummary();
  // GainPeak 2.0 E5b (RD-E-72, RD-E-78): three blocks and four finished
  // workouts, one bounded read; and the inbox from the first page of each
  // paged social list (bounded too), as the Friends and Shared screens read.
  const recent = useProfileRecent();
  const friends = useFriendsPage(FIRST_FRIENDS_PAGE);
  const invitations = useInvitationsPage(FIRST_INVITATIONS_PAGE);
  const counts = useSocialCounts();
  useRefetchWhenFocused(PROFILE_KEYS.summary);
  useRefetchWhenInvalidatedWhileFocused(PROFILE_KEYS.summary);
  useRefetchWhenFocused(PROFILE_KEYS.recent);
  useRefetchWhenFocused(VISIBILITY_KEYS.myShowcase);
  useRefetchWhenInvalidatedWhileFocused(VISIBILITY_KEYS.myShowcase);

  const accountToday = useAccountToday();
  const today = recent.data?.today ?? accountToday;

  const [tab, setTab] = useState<ProfileTab>("highlights");
  const [shown, setShown] = useState<ReadonlySet<ProfileTab>>(
    () => new Set<ProfileTab>(["highlights"]),
  );
  const choose = (next: ProfileTab) => {
    setTab(next);
    setShown((s) => (s.has(next) ? s : new Set([...s, next])));
  };

  const [compact, setCompact] = useState(false);
  const headerBottom = useRef(0);
  const tabsY = useRef(0);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    tourScroll.scrollProps.onScroll(e);
    const offset = e.nativeEvent.contentOffset.y;
    // Under the bar: the header's bottom has passed below the status bar
    // and the bar's own height.
    const next =
      headerBottom.current > 0 &&
      headerBottom.current - offset <= insets.top + COMPACT_BAR_HEIGHT;
    setCompact((c) => (c === next ? c : next));
  };

  const params = useLocalSearchParams<{ section?: string; n?: string }>();
  const fields: OwnFields | null =
    me.data || social.data
      ? {
          username: me.data?.profile.username ?? social.data?.username ?? null,
          displayName: social.data?.displayName ?? null,
          bio: social.data?.bio ?? null,
          discoverable: social.data ? social.data.discoverable : null,
        }
      : null;

  // RD-C-90: friends receive nothing from an account with no username, so
  // its preview is nothing shown, and it is not asked for. Unknown (your
  // fields still loading or failed) is never guessed.
  const username = fields ? fields.username : undefined;
  const showcase = useMyShowcase({ enabled: username !== null });
  const showcaseRead: WhatFriendsSeeRead =
    username === null
      ? { state: "shown", showcase: {} }
      : username !== undefined && showcase.data
        ? { state: "shown", showcase: showcase.data }
        : readFailed(showcase) ||
            (username === undefined && readFailed(me) && readFailed(social))
          ? {
              state: "failed",
              retrying: showcase.isFetching,
              onRetry: () => {
                void showcase.refetch();
                if (username === undefined) {
                  void me.refetch();
                  void social.refetch();
                }
              },
            }
          : { state: "loading" };

  // Programmatic scrolls go to `y` (the content's top under the compact bar
  // at 0), kept within what the lifter can reach by hand: the furthest
  // offset leaves the content's end above the tab bar and the bottom safe
  // area, as UIKit's automatic insets do. Fabric's own `scrollTo` clamp
  // reads the scroll view's `contentInset`, which the automatic insets
  // leave at 0, so without `scrollToOverflowEnabled` (below) every jump
  // would stop the inset's height short of the end and leave the last
  // cards under the tab bar.
  const scrollSize = useRef({ content: 0, layout: 0 });
  const scrollWithin = (y: number, animated: boolean) => {
    const { content, layout } = scrollSize.current;
    tourScroll.scrollProps.ref.current?.scrollTo({
      y:
        content > 0 && layout > 0
          ? clampOffset(y, {
              min: 0,
              max: content - layout + insets.bottom + TAB_BAR_HEIGHT,
            })
          : Math.max(0, y),
      animated,
    });
  };

  // `?section=what-friends-see&n=…` jumps to the card once per link (the
  // nonce), then VoiceOver moves to its label. It waits until every read
  // drawn above the card has answered (or failed), so the card is measured
  // where it rests rather than below skeletons, and it stops short of the
  // bottom so the card is never left under the tab bar. A layout of the
  // card, or of the content's size, shortly after the jump moves the view
  // to it again, unless the lifter has touched the screen since.
  const friendsSeeHeader = useRef<ComponentRef<typeof RNText>>(null);
  const wantedJump = isSectionParam(params.section, WHAT_FRIENDS_SEE_SECTION)
    ? (firstParam(params.n) ?? "")
    : null;
  const aboveSettled = [
    me,
    social,
    summary,
    recent,
    friends,
    invitations,
    counts,
  ].every((q) => !q.isPending);
  const jumped = useRef<string | null>(null);
  const following = useRef<ReturnType<typeof setTimeout> | null>(null);
  const friendsSeeY = useRef<number | null>(null);
  const [focusFriendsSee, setFocusFriendsSee] = useState(0);
  const stopFollowing = () => {
    if (following.current) clearTimeout(following.current);
    following.current = null;
  };
  const scrollToFriendsSee = (animated: boolean) => {
    if (friendsSeeY.current === null) return;
    scrollWithin(
      friendsSeeY.current - insets.top - COMPACT_BAR_HEIGHT,
      animated,
    );
  };
  const jumpToFriendsSee = () => {
    if (wantedJump === null || jumped.current === wantedJump) return;
    if (!aboveSettled || friendsSeeY.current === null) return;
    jumped.current = wantedJump;
    stopFollowing();
    following.current = setTimeout(stopFollowing, SECTION_SETTLE_MS);
    scrollToFriendsSee(!reduceMotion);
    setFocusFriendsSee((n) => n + 1);
  };
  const onFriendsSeeLayout = (e: LayoutChangeEvent) => {
    const y = e.nativeEvent.layout.y;
    const moved = friendsSeeY.current !== y;
    friendsSeeY.current = y;
    if (following.current && moved) scrollToFriendsSee(false);
    else jumpToFriendsSee();
  };
  // Compared by value: a new link, or the reads above having settled.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(jumpToFriendsSee, [wantedJump, aboveSettled]);
  useEffect(() => {
    const timer = following;
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    if (focusFriendsSee === 0) return;
    const t = setTimeout(() => {
      if (friendsSeeHeader.current) {
        AccessibilityInfo.sendAccessibilityEvent(
          friendsSeeHeader.current,
          "focus",
        );
      }
    }, SECTION_FOCUS_MS);
    return () => clearTimeout(t);
  }, [focusFriendsSee]);

  const summaryData = summary.data ?? null;
  const summaryFailed = readFailed(summary);
  const incomingInvitations = invitations.data?.incoming.items;
  const inbox: InboxData = {
    requests: friends.data?.incoming.items ?? null,
    pending: incomingInvitations ? pendingIncoming(incomingInvitations) : null,
    counts: counts.data ?? null,
  };

  const refreshAll = () =>
    Promise.all([
      me.refetch(),
      social.refetch(),
      summary.refetch(),
      recent.refetch(),
      friends.refetch(),
      invitations.refetch(),
      counts.refetch(),
      client.refetchQueries({
        queryKey: VISIBILITY_KEYS.myShowcase,
        type: "active",
      }),
    ]);

  const openCount = (key: CountKey) => {
    if (key === "friends") router.push(PROFILE_HREF.friends);
    else if (key === "goalsReached") router.push(PROFILE_HREF.goalHistory);
    else {
      choose("workouts");
      scrollWithin(
        tabsY.current - insets.top - COMPACT_BAR_HEIGHT,
        !reduceMotion,
      );
    }
  };

  const header = fields ? (
    <View
      testID="profile-header-frame"
      onLayout={(e: LayoutChangeEvent) => {
        const { y, height } = e.nativeEvent.layout;
        headerBottom.current = y + height;
      }}
    >
      <ProfileHeader
        me={fields}
        counts={summaryData?.counts ?? null}
        countsFailed={summaryFailed}
        countsRetrying={summary.isFetching}
        onRetryCounts={() => void summary.refetch()}
        onCount={openCount}
        onEditProfile={() => router.push(PROFILE_HREF.editProfile)}
        onFindFriends={() => router.push(PROFILE_HREF.findFriends)}
        onChooseUsername={() => router.push(PROFILE_HREF.accountDetails)}
        fieldsFailed={
          readFailed(social) ? (
            <CallsFailedLine
              testID="profile-fields-failed"
              message={PROFILE_COPY.profileFailed}
              retrying={social.isFetching}
              onRetry={() => void social.refetch()}
            />
          ) : null
        }
      />
    </View>
  ) : readFailed(me) && readFailed(social) ? (
    <CallsFailedLine
      testID="profile-failed"
      message={PROFILE_COPY.profileFailed}
      retrying={me.isFetching || social.isFetching}
      onRetry={() => {
        void me.refetch();
        void social.refetch();
      }}
    />
  ) : (
    <HeaderSkeleton />
  );

  const highlights = (
    <View style={{ gap: spacing.lg }}>
      {summaryData === null ? (
        summaryFailed ? (
          // The summary's one Retry is the header's (RD-B-82).
          <Text testID="highlights-failed" variant="callout" tone="muted">
            {PROFILE_COPY.highlightsFailed}
          </Text>
        ) : (
          <TilesSkeleton />
        )
      ) : summaryData.highlights.length === 0 ? (
        <EmptyLine
          testID="highlights-empty"
          text={PROFILE_COPY.highlightsEmpty}
          action={PROFILE_COPY.goToToday}
          onPress={() => router.navigate("/today")}
        />
      ) : (
        <View style={{ gap: spacing.xs }}>
          <HighlightTiles
            items={summaryData.highlights}
            todayIso={today}
            onOpen={(item) => router.push(highlightHref(item))}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={PROFILE_COPY.allExercises}
            onPress={() => router.push(PROFILE_HREF.allExercises)}
            style={{
              alignSelf: "flex-end",
              minHeight: 44,
              justifyContent: "center",
              paddingHorizontal: spacing.xs,
            }}
          >
            <Text variant="callout" tone="primary">
              {`${PROFILE_COPY.allExercises} ›`}
            </Text>
          </Pressable>
        </View>
      )}
      {summaryData ? (
        <Achievements
          achievements={summaryData.achievements}
          todayIso={today}
          onOpen={(href) => router.push(href)}
        />
      ) : null}
    </View>
  );

  const blocks = recent.data ? (
    <BlocksList
      blocks={recent.data.blocks}
      todayIso={today}
      blockWorkouts={summaryData?.blockWorkouts ?? null}
      onOpen={(b) => router.push(profileBlockHref(b.id))}
      onBuild={() => router.navigate("/plan")}
      onViewAll={() => router.push(PROFILE_HREF.planLibrary)}
    />
  ) : readFailed(recent) ? (
    <CallsFailedLine
      testID="blocks-failed"
      message={PROFILE_COPY.blocksFailed}
      retrying={recent.isFetching}
      onRetry={() => void recent.refetch()}
    />
  ) : (
    <SkeletonCard rows={3} />
  );

  const workouts = recent.data ? (
    <RecentWorkouts
      workouts={recent.data.workouts}
      todayIso={today}
      onOpenWorkout={(id) => router.push(profileWorkoutHref(id))}
      onHistory={() => router.navigate(PROFILE_HREF.workoutHistory)}
      onToday={() => router.navigate("/today")}
    />
  ) : readFailed(recent) ? (
    <CallsFailedLine
      testID="workouts-failed"
      message={PROFILE_COPY.workoutsFailed}
      retrying={recent.isFetching}
      onRetry={() => void recent.refetch()}
    />
  ) : (
    <SkeletonCard rows={4} />
  );

  const panels: Record<ProfileTab, React.ReactNode> = {
    highlights,
    blocks,
    workouts,
  };

  return (
    <>
      <Stack.Screen options={{ title: YOU_COPY.title, headerShown: false }} />
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <ScrollView
          testID="profile-scroll"
          {...tourScroll.scrollProps}
          onScroll={onScroll}
          onLayout={(e: LayoutChangeEvent) => {
            tourScroll.scrollProps.onLayout(e);
            scrollSize.current.layout = e.nativeEvent.layout.height;
          }}
          onContentSizeChange={(w: number, h: number) => {
            tourScroll.scrollProps.onContentSizeChange(w, h);
            const changed = scrollSize.current.content !== h;
            scrollSize.current.content = h;
            // The content's new size can arrive after the card's layout: a
            // jump still settling is clamped again to the new end.
            if (following.current && changed) scrollToFriendsSee(false);
          }}
          // A touch ends the jump's follow (the lifter has taken over).
          onTouchStart={stopFollowing}
          // Every programmatic scroll here is clamped by `scrollWithin` (and
          // the tour's `scrollBy`) to the range UIKit's automatic insets
          // allow, which Fabric's own clamp leaves out (see above).
          scrollToOverflowEnabled
          contentInsetAdjustmentBehavior="automatic"
          style={{ backgroundColor: colors.background }}
          contentContainerStyle={{
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
            paddingBottom: spacing.xxl,
            gap: spacing.lg,
          }}
          refreshControl={<PullRefresh onRefresh={refreshAll} />}
        >
          <TourScrollProvider scroller={tourScroll.scroller}>
            <ProfileHandleRow
              username={fields?.username ?? null}
              hidden={fields?.discoverable === false}
              onHelp={() => router.push(PROFILE_HREF.help)}
              onSettings={() => router.push(PROFILE_HREF.settings)}
            />
            {header}
            {/* The rows, tabs and note read nothing from your own fields, so
                they (and the tour's anchors) render while those load or
                fail (RD-B-99, RD-B-114). */}
            <InboxRows
              data={inbox}
              onFriends={() => router.push(PROFILE_HREF.friends)}
              onShared={() => router.push(PROFILE_HREF.shared)}
            />
            <View
              onLayout={(e: LayoutChangeEvent) => {
                tabsY.current = e.nativeEvent.layout.y;
              }}
              style={{ gap: spacing.lg }}
            >
              <ProfileTabs value={tab} onChange={choose} />
              {PROFILE_TABS.filter((t) => shown.has(t)).map((t) => (
                <View
                  key={t}
                  testID={`profile-panel-${t}`}
                  style={t === tab ? undefined : { display: "none" }}
                >
                  {panels[t]}
                </View>
              ))}
            </View>
            <WhatFriendsSee
              read={showcaseRead}
              headerRef={friendsSeeHeader}
              onChange={() => router.push(SHOWN_TO_FRIENDS_HREF)}
              onLayout={onFriendsSeeLayout}
            />
            <OwnerNote />
          </TourScrollProvider>
        </ScrollView>
        <CompactProfileBar
          visible={compact && fields !== null}
          name={fields ? profileName(fields) : YOU_COPY.title}
          reduceMotion={reduceMotion}
          onSettings={() => router.push(PROFILE_HREF.settings)}
        />
      </View>
    </>
  );
}

/** One sentence and one action (an empty tab, design §6.3, §6.5). */
function EmptyLine({
  text,
  action,
  onPress,
  testID,
}: {
  text: string;
  action: string;
  onPress: () => void;
  testID?: string;
}) {
  const { spacing } = useTheme();
  return (
    <View
      testID={testID}
      style={{
        alignItems: "center",
        gap: spacing.md + 2,
        paddingVertical: spacing.xl,
        paddingHorizontal: spacing.sm,
      }}
    >
      <Text variant="callout" tone="muted" align="center">
        {text}
      </Text>
      <Button label={action} size="md" onPress={onPress} />
    </View>
  );
}

/** Your header while your own fields load (design §8 "Loading"). */
function HeaderSkeleton() {
  const { spacing } = useTheme();
  return (
    <View
      testID="profile-loading"
      accessibilityLabel="Loading"
      style={{ gap: spacing.md }}
    >
      <View
        style={{ flexDirection: "row", alignItems: "center", gap: spacing.lg }}
      >
        <View style={{ width: 88 }}>
          <Skeleton width={88} height={88} />
        </View>
        <View style={{ flex: 1 }}>
          <Skeleton height={44} />
        </View>
      </View>
      <Skeleton width={160} height={22} />
      <Skeleton width={220} height={14} />
      <Skeleton height={44} />
    </View>
  );
}

/** Four tile shapes while the summary loads. */
function TilesSkeleton() {
  const { spacing } = useTheme();
  return (
    <View
      testID="highlights-loading"
      accessibilityLabel="Loading"
      style={{ gap: spacing.sm + 2 }}
    >
      {[0, 1].map((r) => (
        <View key={r} style={{ flexDirection: "row", gap: spacing.sm + 2 }}>
          <View style={{ flex: 1 }}>
            <Skeleton height={96} />
          </View>
          <View style={{ flex: 1 }}>
            <Skeleton height={96} />
          </View>
        </View>
      ))}
    </View>
  );
}
