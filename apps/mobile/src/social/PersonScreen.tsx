import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { Stack, router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import type { PersonDto } from "@overload/shared/contracts/social";
import { icons } from "@overload/shared/design/icons";
import { betweenYou } from "@overload/shared/profile/between-you";
import { PROFILE_COPY, personName } from "@overload/shared/profile/copy";
import { todayIso } from "@overload/shared/plan/calendar";
import { SOCIAL_COPY } from "@overload/shared/social/copy";
import { ApiError } from "../api/errors";
import { useMe } from "../api/queries";
import { SOCIAL_KEYS, useInvitations, useProfile } from "../api/social";
import { useRefetchWhenFocused } from "../api/training";
import { useShowcase, VISIBILITY_KEYS } from "../api/visibility";
import { CallsFailedLine } from "../insights/CallsFailedLine";
import { PrivacyNote, RelationshipNote } from "../profile/Notes";
import { readFailed } from "../profile/profile-model";
import { PlaceholderAvatar } from "../ui/Avatar";
import { Banner } from "../ui/Banner";
import { Button } from "../ui/Button";
import { IconTile } from "../ui/GroupedList";
import { PullRefresh } from "../ui/PullRefresh";
import { Skeleton } from "../ui/Skeleton";
import { Text } from "../ui/Text";
import { useTheme } from "../ui/ThemeProvider";
import { headerActions } from "../ui/stackOptions";
import { invitationHref } from "../sharing/share-model";
import { BetweenYou } from "./BetweenYou";
import {
  drawsFriendShowcase,
  FriendShowcase,
  type FriendShowcaseRead,
} from "./FriendShowcase";
import {
  PersonMenu,
  RelationshipControl,
  usePersonActions,
  type PersonActions,
  type ProfileRelationship,
} from "./RelationshipControl";
import { personHint, SOCIAL_HREF, sendToHref } from "./social-model";

/** The device's zone, until `GET /me` says the account's own. */
function deviceZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC";
}

/**
 * P1 A person's profile (Overload 2.0 B, spec §11; design §6.8, §6.9, §8,
 * §10; `p3s-friend-*`, `p3s-states-*` frames 1–4), pushed in the You stack.
 *
 * The person is the shipped `GET /people/{username}` answer (unchanged):
 * the screen shows exactly the username, display name, relationship and
 * bio (RD-B-2). Their sharing choice is never read or drawn: Send a workout
 * is enabled wherever it shows, and a refusal appears only after a
 * confirmed send (RD-B-42). Anyone the viewer may not see (missing, hidden,
 * suspended, or blocking the viewer) is the one not-found state, the same
 * words for all of them and no Between you (27B RD-29). Yourself opens You.
 *
 * Between you is the viewer's own `GET /invitations` answer filtered to
 * this username (RD-B-13), for a person found and not blocked; its read
 * fails on its own line inside the section. Pull to refresh re-reads both
 * (the invitations only while Between you is shown, so a blocked or
 * not-found person never asks for them).
 *
 * Overload 2.0 C (spec §11; design §6.2, §6.4, §6.5; RD-C-22, RD-C-27,
 * RD-C-38): for an accepted friend only, `GET /people/{username}/showcase`
 * is read (never for any other relationship, nor for yourself), re-read
 * whenever the screen is shown, and drawn as Shown by {name} above Between
 * you; the privacy line shows only when that section doesn't. An account
 * you blocked shows no bio, whatever the answer holds.
 */
export function PersonScreen({ username }: { username: string }) {
  const { colors, spacing } = useTheme();
  const query = useProfile(username);
  // A not-found answer newer than the profile kept from an earlier read
  // wins: they blocked you or left after the screen first drew them.
  const notFound = username === "" || isNewerNotFound(query);
  const p = notFound ? undefined : query.data;
  const self = p?.relationship === "self";
  const [failure, setFailure] = useState<string | null>(null);
  // One write state for the "···" menu and the main control (RD-B-129).
  const actions = usePersonActions(username, setFailure);
  const client = useQueryClient();

  // Yourself: your own profile opens instead (design §6.9), the You root.
  useEffect(() => {
    if (self) router.dismissTo(SOCIAL_HREF.you);
  }, [self]);

  const resolved = p && !self ? p : null;
  const relationship = resolved?.relationship as
    ProfileRelationship | undefined;
  const friends = relationship === "friends";
  const showcase = useShowcase(username, { enabled: friends });
  useRefetchWhenFocused(VISIBILITY_KEYS.showcase(username));
  const showcaseRead = friendShowcaseRead(showcase);

  return (
    <>
      <Stack.Screen
        options={{
          title: resolved ? `@${resolved.username}` : PROFILE_COPY.profileTitle,
          ...headerActions({
            right:
              resolved && relationship ? (
                <PersonMenu
                  username={resolved.username}
                  relationship={relationship}
                  actions={actions}
                />
              ) : null,
          }),
        }}
      />
      <ScrollView
        testID="person-scroll"
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{
          padding: spacing.lg,
          gap: spacing.lg,
          flexGrow: 1,
        }}
        refreshControl={
          notFound ? undefined : (
            <PullRefresh
              onRefresh={() =>
                Promise.all([
                  query.refetch(),
                  client.refetchQueries({
                    queryKey: SOCIAL_KEYS.invitations,
                    type: "active",
                  }),
                  // Only while it is asked for: a friend's.
                  client.refetchQueries({
                    queryKey: VISIBILITY_KEYS.showcase(username),
                    type: "active",
                  }),
                ])
              }
            />
          )
        }
      >
        {notFound ? (
          <PersonNotFound />
        ) : resolved && relationship ? (
          <Profile
            person={resolved}
            relationship={relationship}
            // RD-C-22: the blocked state never shows a bio.
            bio={relationship === "blocked" ? null : resolved.bio}
            showcase={friends ? showcaseRead : null}
            failure={failure}
            actions={actions}
          />
        ) : readFailed(query) ? (
          <CallsFailedLine
            testID="person-failed"
            message={PROFILE_COPY.personFailed}
            retrying={query.isFetching}
            onRetry={() => void query.refetch()}
          />
        ) : (
          <PersonSkeleton />
        )}
      </ScrollView>
    </>
  );
}

/**
 * The friend's showcase read as the section draws it (design §6.2, §8).
 * Answers kept while a re-read runs; a not-found answer (they stopped being
 * visible between the two reads) is drawn as `{}`, as on the web (RD-C-81),
 * and wins over an answer kept from an earlier read.
 */
function friendShowcaseRead(
  q: ReturnType<typeof useShowcase>,
): FriendShowcaseRead {
  if (isNewerNotFound(q)) return { state: "shown", showcase: {} };
  if (q.data) return { state: "shown", showcase: q.data };
  if (readFailed(q)) {
    return {
      state: "failed",
      retrying: q.isFetching,
      onRetry: () => void q.refetch(),
    };
  }
  return { state: "loading" };
}

/**
 * A not-found answer from the latest read. A query keeps its earlier answer
 * when a re-read fails, so the error is preferred only when it is at least
 * as new as that answer.
 */
function isNewerNotFound(q: {
  error: unknown;
  errorUpdatedAt: number;
  dataUpdatedAt: number;
}): boolean {
  return (
    q.error instanceof ApiError &&
    q.error.code === "not_found" &&
    q.errorUpdatedAt >= q.dataUpdatedAt
  );
}

function Profile({
  person,
  relationship,
  bio,
  showcase,
  failure,
  actions,
}: {
  person: PersonDto;
  relationship: ProfileRelationship;
  bio: string | null;
  /** A friend's showcase read; null for every other relationship. */
  showcase: FriendShowcaseRead | null;
  failure: string | null;
  actions: PersonActions;
}) {
  const { spacing } = useTheme();
  const name = personName(person);
  const blocked = relationship === "blocked";
  return (
    <>
      <PersonSummary person={person} bio={bio} />
      {failure ? <Banner message={failure} /> : null}
      <RelationshipControl
        username={person.username}
        relationship={relationship}
        actions={actions}
        onSend={() => router.push(sendToHref(person.username))}
      />
      {relationship === "incoming" ? (
        <RelationshipNote kind="incoming" name={name} />
      ) : null}
      {blocked ? <RelationshipNote kind="blocked" name={name} /> : null}
      {relationship === "friends" && showcase ? (
        <FriendShowcase name={name} read={showcase} />
      ) : null}
      {blocked ? null : <BetweenYouSection username={person.username} />}
      {(relationship === "friends" &&
        showcase &&
        !drawsFriendShowcase(showcase)) ||
      relationship === "outgoing" ||
      relationship === "none" ? (
        <View style={{ paddingTop: spacing.xs }}>
          <PrivacyNote name={name} />
        </View>
      ) : null}
    </>
  );
}

/** Between you from the viewer's own inbox and outbox (RD-B-13). */
function BetweenYouSection({ username }: { username: string }) {
  const invitations = useInvitations();
  const me = useMe(true);
  const zone = me.data?.profile.timeZone ?? deviceZone();
  const rows = invitations.data
    ? betweenYou(invitations.data, username, todayIso(zone), zone)
    : null;
  return (
    <BetweenYou
      rows={rows}
      failed={readFailed(invitations)}
      retrying={invitations.isFetching}
      onRetry={() => void invitations.refetch()}
      onOpen={(id) => router.push(invitationHref(id))}
      onAllShared={() => router.push(SOCIAL_HREF.shared)}
    />
  );
}

/**
 * Who this person is (design §6.8 items 2–5; `p3s-friend-*`): the avatar
 * with the `edgeStrong` ring (RD-B-19), the name as typed or `@username`,
 * "@jordan_lee · Friends", and the bio, centred. Exactly the shipped public
 * fields (RD-B-2): nothing about their training, settings or counts. The
 * header's `@username` is the screen's heading; the name is read first in
 * the content.
 */
function PersonSummary({
  person,
  bio,
}: {
  person: PersonDto;
  bio: string | null;
}) {
  const { spacing } = useTheme();
  const hint = personHint(person.relationship);
  const name = personName(person);
  return (
    <View
      testID="person-summary"
      style={{ alignItems: "center", gap: spacing.xs + 2 }}
    >
      <PlaceholderAvatar size={96} />
      <Text
        testID="person-name"
        variant="title2"
        align="center"
        numberOfLines={1}
        accessibilityLabel={name}
        style={{ marginTop: spacing.sm }}
      >
        {name}
      </Text>
      <Text
        testID="person-handle"
        variant="callout"
        tone="muted"
        align="center"
      >
        {`@${person.username}${hint ? ` · ${hint}` : ""}`}
      </Text>
      {bio ? (
        <Text
          variant="callout"
          align="center"
          style={{ maxWidth: 320, paddingTop: spacing.xs }}
        >
          {bio}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Not found (design §6.9; `p3s-states-*` frame 4; 27B RD-29): one state for
 * a missing, hidden, suspended or blocking account, so none can be told
 * apart. It takes nothing about the person. Search again opens Find people;
 * inside the send sheet it closes the sheet instead (RD-B-132).
 */
export function PersonNotFound({
  onSearchAgain,
}: {
  onSearchAgain?: () => void;
} = {}) {
  const { spacing } = useTheme();
  return (
    <View
      testID="person-not-found"
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: spacing.sm + 2,
        paddingVertical: spacing.xxxl,
        paddingHorizontal: spacing.lg,
      }}
    >
      <IconTile name={icons.personNotFound.sf} />
      <Text variant="headline" align="center" accessibilityRole="header">
        {SOCIAL_COPY.notFound}
      </Text>
      <Text variant="callout" tone="muted" align="center">
        {PROFILE_COPY.notFoundHelp}
      </Text>
      <Button
        label={PROFILE_COPY.searchAgain}
        icon={icons.search.sf as never}
        variant="secondary"
        size="md"
        onPress={onSearchAgain ?? (() => router.push(SOCIAL_HREF.findPeople))}
      />
    </View>
  );
}

/** Loading, in the profile's shape (design §8). */
function PersonSkeleton() {
  const { spacing } = useTheme();
  return (
    <View
      testID="person-loading"
      accessibilityLabel="Loading"
      style={{ alignItems: "center", gap: spacing.md }}
    >
      <Skeleton width={96} height={96} />
      <Skeleton width={160} height={22} />
      <Skeleton width={120} height={16} />
      <View style={{ flexDirection: "row", gap: spacing.sm, width: "100%" }}>
        <View style={{ flex: 1 }}>
          <Skeleton height={52} />
        </View>
        <View style={{ flex: 1 }}>
          <Skeleton height={52} />
        </View>
      </View>
    </View>
  );
}
