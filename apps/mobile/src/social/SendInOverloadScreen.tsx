import { useState } from "react";
import { AccessibilityInfo, ScrollView, View } from "react-native";
import { Stack, router } from "expo-router";
import type { PersonDto } from "@overload/shared/contracts/social";
import type { WorkoutShareKindValue } from "@overload/shared/enums";
import { SOCIAL_COPY, personLabel } from "@overload/shared/social/copy";
import { normalizeUsernameQuery } from "@overload/shared/social/validate";
import { PEOPLE_QUERY_MIN } from "@overload/shared/social/limits";
import { ApiError } from "../api/errors";
import {
  useFriends,
  usePeopleSearch,
  useProfile,
  useSendInvitation,
} from "../api/social";
import { Banner } from "../ui/Banner";
import { Button } from "../ui/Button";
import { GroupedList, ListRow } from "../ui/GroupedList";
import { haptic } from "../ui/haptics";
import { StateView } from "../ui/StateView";
import { SkeletonCard } from "../ui/Skeleton";
import { Surface } from "../ui/Surface";
import { Text } from "../ui/Text";
import { TextField } from "../ui/TextField";
import { useModalClose } from "../ui/use-modal-close";
import { useTheme } from "../ui/ThemeProvider";
import { headerActions } from "../ui/stackOptions";
import { changeFailureMessage } from "../workout/messages";
import { personHref } from "./social-model";

/**
 * N6 Send in Overload (Pitch 27B design §4): friends first, then a username
 * search; picking someone shows who exactly before the final tap (design
 * principle "Confirm the person"). The server builds the snapshot from the
 * sender's own workout; nothing about the recipient but the username leaves.
 */
export function SendInOverloadScreen({
  kind,
  id,
  title,
  to = null,
}: {
  kind: WorkoutShareKindValue;
  id: string;
  title: string;
  /**
   * Overload 2.0 B (spec §11.1): open straight on the confirmation for this
   * username, from a person's Send a workout sheet. Null: pick someone.
   */
  to?: string | null;
}) {
  return to ? (
    <SendToPerson kind={kind} id={id} title={title} username={to} />
  ) : (
    <PickAndSend kind={kind} id={id} title={title} />
  );
}

/**
 * Overload 2.0 B: the shipped confirmation for one person (`share-send?to=`).
 * The person is named from the shipped `GET /people/{username}` answer the
 * profile already holds (display name, or `@username`); if that read fails,
 * by username alone. Nothing here reads whether they accept workouts: the
 * server decides when Send is confirmed, and a refusal is its shipped words
 * in the banner (RD-B-42). Once sent, Done closes this and the sheet under
 * it, back to the profile.
 */
function SendToPerson({
  kind,
  id,
  title,
  username,
}: {
  kind: WorkoutShareKindValue;
  id: string;
  title: string;
  username: string;
}) {
  const { colors, spacing } = useTheme();
  const profile = useProfile(username);
  const person: PersonDto | null = profile.data
    ? {
        username: profile.data.username,
        displayName: profile.data.displayName,
        relationship: profile.data.relationship,
      }
    : profile.isError
      ? { username, displayName: null, relationship: "none" }
      : null;
  const flow = useSendFlow(kind, id, () =>
    router.dismissTo(personHref(username)),
  );
  if (!person) {
    return (
      <>
        {flow.header(title)}
        <View
          style={{
            flex: 1,
            padding: spacing.lg,
            backgroundColor: colors.background,
          }}
        >
          <SkeletonCard rows={2} />
        </View>
      </>
    );
  }
  return flow.render(title, person, null);
}

/** Pitch 27B N6 as shipped: friends first, then a username search. */
function PickAndSend({
  kind,
  id,
  title,
}: {
  kind: WorkoutShareKindValue;
  id: string;
  title: string;
}) {
  const { colors, spacing } = useTheme();
  const [q, setQ] = useState("");
  const query = normalizeUsernameQuery(q);
  const friends = useFriends();
  const search = usePeopleSearch(query);
  const [picked, setPicked] = useState<PersonDto | null>(null);
  const flow = useSendFlow(kind, id, null);
  const header = flow.header(title);

  if (picked) return flow.render(title, picked, () => setPicked(null));

  const results =
    query.length >= PEOPLE_QUERY_MIN ? (search.data?.results ?? []) : [];
  const friendRows = friends.data?.friends ?? [];
  return (
    <>
      {header}
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
      >
        <TextField
          label={SOCIAL_COPY.findPeople}
          value={q}
          onChangeText={setQ}
          placeholder={SOCIAL_COPY.searchPlaceholder}
          autoCapitalize="none"
          autoCorrect={false}
          hint={
            query.length < PEOPLE_QUERY_MIN ? SOCIAL_COPY.searchHint : undefined
          }
          error={search.error instanceof ApiError ? search.error.message : null}
        />
        {query.length >= PEOPLE_QUERY_MIN ? (
          results.length > 0 ? (
            <GroupedList header="Results">
              {results.map((p) => (
                <ListRow
                  key={p.username}
                  title={p.displayName ?? `@${p.username}`}
                  subtitle={`@${p.username}`}
                  accessory="chevron"
                  onPress={() => setPicked(p)}
                />
              ))}
            </GroupedList>
          ) : search.isFetching ? null : (
            <Text variant="callout" tone="muted">
              {SOCIAL_COPY.noResults}
            </Text>
          )
        ) : null}
        {friendRows.length > 0 ? (
          <GroupedList header={SOCIAL_COPY.friends}>
            {friendRows.map((p) => (
              <ListRow
                key={p.username}
                title={p.displayName ?? `@${p.username}`}
                subtitle={`@${p.username}`}
                accessory="chevron"
                onPress={() => setPicked(p)}
              />
            ))}
          </GroupedList>
        ) : null}
      </ScrollView>
    </>
  );
}

/**
 * The shipped confirm step and sent state (Pitch 27B N6), shared by both
 * ways in. `onDone` replaces the plain close once sent (Overload 2.0 B:
 * from a profile's sheet, Done returns to the profile); before a send,
 * Cancel always closes just this screen.
 */
function useSendFlow(
  kind: WorkoutShareKindValue,
  id: string,
  onDone: (() => void) | null,
) {
  const { colors, spacing } = useTheme();
  const close = useModalClose();
  const send = useSendInvitation();
  const [sentLine, setSentLine] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  async function submit(picked: PersonDto) {
    setFailure(null);
    try {
      const r = await send.mutateAsync({
        username: picked.username,
        kind,
        sourceId: id,
      });
      void haptic.success();
      const line = r.refreshed
        ? SOCIAL_COPY.refreshed(picked.username)
        : SOCIAL_COPY.sent(picked.username);
      setSentLine(line);
      AccessibilityInfo.announceForAccessibility(line);
    } catch (error) {
      void haptic.warning();
      setFailure(
        error instanceof ApiError && error.code !== "internal_error"
          ? error.message
          : changeFailureMessage(error, "send it"),
      );
    }
  }

  const finish = sentLine && onDone ? onDone : close;
  const header = (title: string) => (
    <Stack.Screen
      options={{
        title: SOCIAL_COPY.sendTo(title),
        ...headerActions({
          left: (
            <Button
              label={sentLine ? "Done" : "Cancel"}
              variant="text"
              onPress={finish}
            />
          ),
        }),
      }}
    />
  );

  const render = (
    title: string,
    picked: PersonDto,
    chooseAgain: (() => void) | null,
  ) => {
    if (sentLine) {
      return (
        <>
          {header(title)}
          <View
            style={{
              flex: 1,
              padding: spacing.lg,
              backgroundColor: colors.background,
            }}
          >
            <StateView
              icon="paperplane"
              title={sentLine}
              message={SOCIAL_COPY.sentHelp}
              action={{ label: "Done", onPress: finish }}
            />
          </View>
        </>
      );
    }
    const who = picked.displayName ?? `@${picked.username}`;
    return (
      <>
        {header(title)}
        <ScrollView
          style={{ backgroundColor: colors.background }}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
        >
          <Surface>
            <View style={{ padding: spacing.md, gap: spacing.xs }}>
              <Text variant="caption" tone="muted">
                {SOCIAL_COPY.pickRecipient}
              </Text>
              <Text variant="headline">{personLabel(picked)}</Text>
            </View>
          </Surface>
          <Text variant="body">{SOCIAL_COPY.confirmBody(who, title)}</Text>
          {failure ? <Banner message={failure} /> : null}
          <View style={{ gap: spacing.sm }}>
            <Button
              label={SOCIAL_COPY.send}
              size="lg"
              loading={send.isPending}
              accessibilityHint={`Sends ${title} to @${picked.username}`}
              onPress={() => void submit(picked)}
            />
            {chooseAgain ? (
              <Button
                label="Choose someone else"
                variant="text"
                onPress={() => {
                  setFailure(null);
                  chooseAgain();
                }}
              />
            ) : null}
          </View>
        </ScrollView>
      </>
    );
  };

  return { header, render };
}
