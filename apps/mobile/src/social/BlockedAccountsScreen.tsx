import { useState } from "react";
import { ScrollView } from "react-native";
import { Stack } from "expo-router";
import type { PersonDto } from "@overload/shared/contracts/social";
import { PROFILE_COPY, personName } from "@overload/shared/profile/copy";
import { SOCIAL_COPY } from "@overload/shared/social/copy";
import { useFriends } from "../api/social";
import { CallsFailedLine } from "../insights/CallsFailedLine";
import { readFailed } from "../profile/profile-model";
import { Banner } from "../ui/Banner";
import { GroupedList } from "../ui/GroupedList";
import { PullRefresh } from "../ui/PullRefresh";
import { SkeletonCard } from "../ui/Skeleton";
import { Text } from "../ui/Text";
import { useTheme } from "../ui/ThemeProvider";
import { PERSON_ROW_INSET, PersonRow, Pill } from "./PersonRow";
import { usePersonActions } from "./RelationshipControl";

/**
 * Blocked accounts (Overload 2.0 B design §6.6: reached from the Friends
 * list's last row; the iPhone form of the web's shipped `/people/blocked`,
 * RD-B-120): the account's own blocks from the shipped `GET /friends`, each
 * with Unblock. Before B the iPhone listed them at the end of Friends; the
 * same people and the same write moved here, so nothing is lost (OD-5).
 */
export function BlockedAccountsScreen() {
  const { colors, spacing } = useTheme();
  const query = useFriends();
  const [failure, setFailure] = useState<string | null>(null);
  const blocked = query.data?.blocked;
  return (
    <>
      <Stack.Screen options={{ title: PROFILE_COPY.blockedAccounts }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
        refreshControl={<PullRefresh onRefresh={() => query.refetch()} />}
      >
        {failure ? <Banner message={failure} /> : null}
        {blocked ? (
          blocked.length === 0 ? (
            <Text
              testID="no-blocked"
              variant="callout"
              tone="muted"
              style={{ paddingHorizontal: spacing.xs }}
            >
              {SOCIAL_COPY.noBlocked}
            </Text>
          ) : (
            <GroupedList>
              {blocked.map((p) => (
                <PersonRow
                  key={p.username}
                  testID={`blocked-${p.username}`}
                  person={p}
                  subtitle={`@${p.username}`}
                  dividerInset={PERSON_ROW_INSET}
                  trailing={<UnblockPill person={p} onFailure={setFailure} />}
                />
              ))}
            </GroupedList>
          )
        ) : readFailed(query) ? (
          <CallsFailedLine
            testID="blocked-failed"
            message={PROFILE_COPY.friendsFailed}
            retrying={query.isFetching}
            onRetry={() => void query.refetch()}
          />
        ) : (
          <SkeletonCard rows={2} />
        )}
      </ScrollView>
    </>
  );
}

function UnblockPill({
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
      label={SOCIAL_COPY.unblock}
      accessibilityLabel={`${SOCIAL_COPY.unblock} ${personName(person)}`}
      disabled={busy}
      onPress={() => void run("unblock")}
    />
  );
}
