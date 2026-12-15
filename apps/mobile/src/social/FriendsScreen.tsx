import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Stack, router } from "expo-router";
import type { PersonDto } from "@overload/shared/contracts/social";
import { icons } from "@overload/shared/design/icons";
import { PROFILE_COPY, personName } from "@overload/shared/profile/copy";
import { SOCIAL_COPY } from "@overload/shared/social/copy";
import { useFriends, useMySocial } from "../api/social";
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
import { matchesFriend, personHref, SOCIAL_HREF } from "./social-model";

/**
 * F1 Friends (Overload 2.0 B, spec §11; design §6.6, §6.9, §8; RD-B-31;
 * `p3s-friends-*`, `p3s-states-*` frame 5): the account's own requests,
 * sent requests and friends from the shipped `GET /friends`, filtered on
 * the device as you type (no request). REQUESTS have Accept and ×
 * (Decline), SENT has Cancel, FRIENDS open the profile; Blocked accounts
 * closes the list. Every write is the shipped relationship write. With
 * nobody at all, the empty state, and a note when you are hidden from
 * search (your own setting). The header's add button opens Find people.
 */
export function FriendsScreen() {
  const { colors, spacing } = useTheme();
  const query = useFriends();
  const social = useMySocial();
  const [failure, setFailure] = useState<string | null>(null);
  const d = query.data;
  const hidden = social.data ? !social.data.discoverable : false;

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
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
        refreshControl={
          <PullRefresh
            onRefresh={() => Promise.all([query.refetch(), social.refetch()])}
          />
        }
      >
        {failure ? <Banner message={failure} /> : null}
        {d ? (
          <FriendsList
            friends={d.friends}
            incoming={d.incoming}
            outgoing={d.outgoing}
            blockedCount={d.blocked.length}
            hidden={hidden}
            onFailure={setFailure}
          />
        ) : readFailed(query) ? (
          <CallsFailedLine
            testID="friends-failed"
            message={PROFILE_COPY.friendsFailed}
            retrying={query.isFetching}
            onRetry={() => void query.refetch()}
          />
        ) : (
          <SkeletonCard rows={4} />
        )}
      </ScrollView>
    </>
  );
}

function FriendsList({
  friends,
  incoming,
  outgoing,
  blockedCount,
  hidden,
  onFailure,
}: {
  friends: PersonDto[];
  incoming: PersonDto[];
  outgoing: PersonDto[];
  blockedCount: number;
  hidden: boolean;
  onFailure: (m: string | null) => void;
}) {
  const { spacing } = useTheme();
  const [q, setQ] = useState("");
  const total = incoming.length + outgoing.length + friends.length;

  const blockedRow =
    blockedCount > 0 || total > 0 ? (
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

  const shownIncoming = incoming.filter((p) => matchesFriend(p, q));
  const shownOutgoing = outgoing.filter((p) => matchesFriend(p, q));
  const shownFriends = friends.filter((p) => matchesFriend(p, q));
  const none =
    total > 0 &&
    shownIncoming.length + shownOutgoing.length + shownFriends.length === 0;
  const noMatch = none ? PROFILE_COPY.noFriendsMatch(q.trim()) : null;
  // A line that appears as you type is spoken once it settles (A6).
  useAnnounce(noMatch, { settleMs: 600 });

  if (total === 0) {
    return (
      <View testID="friends-list" style={{ gap: spacing.lg }}>
        <FriendsEmpty hidden={hidden} />
        {blockedRow}
      </View>
    );
  }

  return (
    <View testID="friends-list" style={{ gap: spacing.lg }}>
      <SearchBox
        label={PROFILE_COPY.searchFriends}
        placeholder={PROFILE_COPY.searchFriends}
        value={q}
        onChangeText={setQ}
      />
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
      {shownIncoming.length > 0 ? (
        <GroupedList
          header={PROFILE_COPY.withCount(
            PROFILE_COPY.requests,
            incoming.length,
          )}
        >
          {shownIncoming.map((p) => (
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
      ) : null}
      {shownOutgoing.length > 0 ? (
        <GroupedList header={PROFILE_COPY.sentSection}>
          {shownOutgoing.map((p) => (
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
      ) : null}
      {shownFriends.length > 0 ? (
        <GroupedList
          header={PROFILE_COPY.withCount(
            PROFILE_COPY.friendsSection,
            friends.length,
          )}
        >
          {shownFriends.map((p) => (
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
