import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { Stack, router } from "expo-router";
import type {
  FriendsPageDto,
  PersonDto,
} from "@overload/shared/contracts/social";
import { icons } from "@overload/shared/design/icons";
import { PROFILE_COPY, personName } from "@overload/shared/profile/copy";
import { FRIENDS_PAGES, SOCIAL_COPY } from "@overload/shared/social/copy";
import { useFriendsPage, useMySocial } from "../api/social";
import { Pager } from "../ui/Pager";
import { usePageParam } from "../ui/usePageParam";
import { usePageScroll } from "../ui/usePageScroll";
import { CallsFailedLine } from "../insights/CallsFailedLine";
import { ProfileNote } from "../profile/Notes";
import { ProfileRow } from "../profile/ProfileRow";
import { readFailed } from "../profile/profile-model";
import { Banner } from "../ui/Banner";
import { Button } from "../ui/Button";
import { GroupedList, IconTile } from "../ui/GroupedList";
import { HeaderCapsule } from "../ui/HeaderCapsule";
import { PullRefresh } from "../ui/PullRefresh";
import { SkeletonCard } from "../ui/Skeleton";
import { Text } from "../ui/Text";
import { useAnnounce } from "../ui/announce";
import { useTheme } from "../ui/ThemeProvider";
import { headerActions } from "../ui/stackOptions";
import {
  DeclineButton,
  PERSON_ROW_INSET,
  PersonRow,
  Pill,
  SearchBox,
} from "./PersonRow";
import { usePersonActions } from "./RelationshipControl";
import { personHref, SOCIAL_HREF } from "./social-model";

/** How long typing rests before the search asks the server (ms). */
export const FRIENDS_SEARCH_DEBOUNCE_MS = 300;

/**
 * F1 Friends (Overload 2.0 B, spec §11; design §6.6, §6.9, §8; RD-B-31;
 * `p3s-friends-*`, `p3s-states-*` frame 5): the account's own requests,
 * sent requests and friends. REQUESTS have Accept and × (Decline), SENT has
 * Cancel, FRIENDS open the profile; Blocked accounts closes the list. Every
 * write is the shipped relationship write. With nobody at all, the empty
 * state, and a note when you are hidden from search (your own setting).
 * The header's add button opens Find people.
 *
 * GainPeak 2.0 E5b (RD-E-70, RD-E-79): `GET /friends?requestsPage=
 * &sentPage=&friendsPage=&q=`: each list one page of 20 with its own pager
 * under it (route params `requestsPage`, `sentPage`, `friendsPage`), and the
 * search runs on the server over every friend once typing rests 300 ms
 * (each list back to page 1). The last answer stays shown while the next
 * loads.
 */
/** The server's longest search (RD-E-79); longer is a 400. */
export const FRIENDS_SEARCH_MAX = 64;

/** What the box asks the server: trimmed, a leading @ dropped, ≤ 64. */
export function friendsQuery(typed: string): string {
  return typed.trim().replace(/^@/, "").slice(0, FRIENDS_SEARCH_MAX);
}

/** The Friends search box, in the lists and above a failed read alike. */
function FriendsSearch({
  typed,
  onType,
}: {
  typed: string;
  onType: (q: string) => void;
}) {
  return (
    <SearchBox
      testID="friends-search"
      label={PROFILE_COPY.searchFriends}
      placeholder={PROFILE_COPY.searchFriends}
      value={typed}
      onChangeText={onType}
      maxLength={FRIENDS_SEARCH_MAX}
    />
  );
}

export function FriendsScreen() {
  const { colors, spacing } = useTheme();
  const [requestsPage, setRequestsPage] = usePageParam("requestsPage");
  const [sentPage, setSentPage] = usePageParam("sentPage");
  const [friendsPage, setFriendsPage] = usePageParam("friendsPage");
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    if (friendsQuery(typed) === q) return;
    const t = setTimeout(() => {
      setQ(friendsQuery(typed));
      setRequestsPage(1);
      setSentPage(1);
      setFriendsPage(1);
    }, FRIENDS_SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
    // The setters write route params; only the typed text restarts the wait.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed, q]);
  const query = useFriendsPage({ q, requestsPage, sentPage, friendsPage });
  const social = useMySocial();
  const [failure, setFailure] = useState<string | null>(null);
  const d = query.data;
  const hidden = social.data ? !social.data.discoverable : false;
  const { scrollRef, onListLayout } = usePageScroll(
    `${d?.incoming.page ?? requestsPage}|${d?.outgoing.page ?? sentPage}|${d?.friends.page ?? friendsPage}`,
    d !== undefined && !query.isPlaceholderData,
  );

  return (
    <>
      <Stack.Screen
        options={{
          title: SOCIAL_COPY.friends,
          ...headerActions({
            right: (
              <HeaderCapsule
                testID="find-people"
                icon={icons.addFriend.sf as never}
                label={SOCIAL_COPY.findPeople}
                showLabel={false}
                onPress={() => router.push(SOCIAL_HREF.findPeople)}
              />
            ),
          }),
        }}
      />
      <ScrollView
        ref={scrollRef}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
        refreshControl={
          <PullRefresh
            onRefresh={() => Promise.all([query.refetch(), social.refetch()])}
          />
        }
      >
        {failure ? <Banner message={failure} /> : null}
        <View onLayout={onListLayout}>
          {d ? (
            <FriendsList
              data={d}
              typed={typed}
              onType={setTyped}
              searching={query.isFetching && query.isPlaceholderData}
              hidden={hidden}
              onFailure={setFailure}
              pages={{
                incoming: setRequestsPage,
                outgoing: setSentPage,
                friends: setFriendsPage,
              }}
            />
          ) : readFailed(query) ? (
            <View style={{ gap: spacing.lg }}>
              {/* A failed search keeps its box, so it can be changed or
                  cleared (the lists are what failed, not the search). */}
              {typed !== "" || q !== "" ? (
                <FriendsSearch typed={typed} onType={setTyped} />
              ) : null}
              <CallsFailedLine
                testID="friends-failed"
                message={PROFILE_COPY.friendsFailed}
                retrying={query.isFetching}
                onRetry={() => void query.refetch()}
              />
            </View>
          ) : (
            <SkeletonCard rows={4} />
          )}
        </View>
      </ScrollView>
    </>
  );
}

function FriendsList({
  data,
  typed,
  onType,
  searching,
  hidden,
  onFailure,
  pages,
}: {
  data: FriendsPageDto;
  typed: string;
  onType: (q: string) => void;
  searching: boolean;
  hidden: boolean;
  onFailure: (m: string | null) => void;
  pages: Record<"incoming" | "outgoing" | "friends", (page: number) => void>;
}) {
  const { spacing } = useTheme();
  const { incoming, outgoing, friends, blockedCount } = data;
  const total = incoming.total + outgoing.total + friends.total;
  const searched = data.q !== "";

  const blockedRow =
    blockedCount > 0 || total > 0 || searched ? (
      <GroupedList>
        <ProfileRow
          testID="blocked-accounts"
          iconTile={icons.blockedPerson.sf}
          title={PROFILE_COPY.blockedAccounts}
          trailing={
            <Text variant="body" tone="muted">
              {String(blockedCount)}
            </Text>
          }
          accessibilityLabel={`${PROFILE_COPY.blockedAccounts}, ${blockedCount}`}
          onPress={() => router.push(SOCIAL_HREF.blocked)}
        />
      </GroupedList>
    ) : null;

  const noMatch =
    searched && total === 0 ? PROFILE_COPY.noFriendsMatch(data.q) : null;
  // A line that appears as you type is spoken once it settles (A6).
  useAnnounce(noMatch, { settleMs: 600 });

  if (total === 0 && !searched && typed.trim() === "") {
    return (
      <View testID="friends-list" style={{ gap: spacing.lg }}>
        <FriendsEmpty hidden={hidden} />
        {blockedRow}
      </View>
    );
  }

  return (
    <View
      testID="friends-list"
      accessibilityState={{ busy: searching }}
      style={{ gap: spacing.lg }}
    >
      <FriendsSearch typed={typed} onType={onType} />
      {noMatch ? (
        <Text
          testID="no-friends-match"
          variant="callout"
          tone="muted"
          style={{ paddingHorizontal: spacing.xs }}
        >
          {noMatch}
        </Text>
      ) : null}
      {incoming.items.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <GroupedList
            header={PROFILE_COPY.withCount(
              PROFILE_COPY.requests,
              incoming.total,
            )}
          >
            {incoming.items.map((p) => (
              <PersonRow
                key={p.username}
                testID={`request-${p.username}`}
                person={p}
                subtitle={`@${p.username}`}
                dividerInset={PERSON_ROW_INSET}
                onPress={() => router.push(personHref(p.username))}
                trailing={<RequestActions person={p} onFailure={onFailure} />}
              />
            ))}
          </GroupedList>
          <Pager
            meta={incoming}
            onChange={pages.incoming}
            label={FRIENDS_PAGES.requests}
            testID="requests-pager"
          />
        </View>
      ) : null}
      {outgoing.items.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <GroupedList header={PROFILE_COPY.sentSection}>
            {outgoing.items.map((p) => (
              <PersonRow
                key={p.username}
                testID={`sent-${p.username}`}
                person={p}
                subtitle={PROFILE_COPY.sentSubtitle(p.username)}
                dividerInset={PERSON_ROW_INSET}
                onPress={() => router.push(personHref(p.username))}
                trailing={<CancelRequest person={p} onFailure={onFailure} />}
              />
            ))}
          </GroupedList>
          <Pager
            meta={outgoing}
            onChange={pages.outgoing}
            label={FRIENDS_PAGES.sent}
            testID="sent-pager"
          />
        </View>
      ) : null}
      {friends.items.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <GroupedList
            header={PROFILE_COPY.withCount(
              PROFILE_COPY.friendsSection,
              friends.total,
            )}
          >
            {friends.items.map((p) => (
              <PersonRow
                key={p.username}
                testID={`friend-${p.username}`}
                person={p}
                subtitle={`@${p.username}`}
                dividerInset={PERSON_ROW_INSET}
                onPress={() => router.push(personHref(p.username))}
              />
            ))}
          </GroupedList>
          <Pager
            meta={friends}
            onChange={pages.friends}
            label={FRIENDS_PAGES.friends}
            testID="friends-pager"
          />
        </View>
      ) : null}
      {blockedRow}
    </View>
  );
}

/** A request's Accept (accent-soft pill) and × (Decline, asks nothing). */
function RequestActions({
  person,
  onFailure,
}: {
  person: PersonDto;
  onFailure: (m: string | null) => void;
}) {
  const { run, busy } = usePersonActions(person.username, onFailure);
  const name = personName(person);
  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      <Pill
        label={SOCIAL_COPY.accept}
        accessibilityLabel={`${SOCIAL_COPY.accept} ${name}`}
        disabled={busy}
        onPress={() => void run("accept")}
      />
      <DeclineButton
        label={PROFILE_COPY.declineLabel(name)}
        disabled={busy}
        onPress={() => void run("decline")}
      />
    </View>
  );
}

/** A sent request's Cancel (the shipped write, asks nothing). */
function CancelRequest({
  person,
  onFailure,
}: {
  person: PersonDto;
  onFailure: (m: string | null) => void;
}) {
  const { run, busy } = usePersonActions(person.username, onFailure);
  return (
    <Pill
      tone="secondary"
      label={PROFILE_COPY.cancel}
      accessibilityLabel={PROFILE_COPY.cancelLabel(personName(person))}
      disabled={busy}
      onPress={() => void run("end")}
    />
  );
}

/**
 * No friends yet (design §6.6, §6.9; `p3s-states-*` frame 5; Pitch 27C
 * RD-15): one plain sentence and Find people; when you are hidden from
 * search, a note saying so with the way to change it. The note is about
 * your own setting only.
 */
function FriendsEmpty({ hidden }: { hidden: boolean }) {
  const { spacing } = useTheme();
  return (
    <View testID="friends-empty" style={{ gap: spacing.xl }}>
      <View
        style={{
          alignItems: "center",
          gap: spacing.md,
          paddingTop: spacing.xxxl,
          paddingHorizontal: spacing.md,
        }}
      >
        <IconTile name={icons.addFriend.sf} />
        <Text variant="headline" align="center" accessibilityRole="header">
          {PROFILE_COPY.noFriendsTitle}
        </Text>
        <Text variant="callout" tone="muted" align="center">
          {PROFILE_COPY.noFriendsBody}
        </Text>
        <Button
          label={SOCIAL_COPY.findPeople}
          icon={icons.addFriend.sf as never}
          size="md"
          onPress={() => router.push(SOCIAL_HREF.findPeople)}
        />
      </View>
      {hidden ? (
        <ProfileNote
          testID="hidden-notice"
          icon={icons.ownerOnly.sf}
          rest={PROFILE_COPY.hiddenNotice}
          action={{
            label: PROFILE_COPY.hiddenLink,
            onPress: () => router.push(SOCIAL_HREF.profilePrivacy),
          }}
        />
      ) : null}
    </View>
  );
}
