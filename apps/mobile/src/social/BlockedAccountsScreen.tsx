import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Stack } from "expo-router";
import type { PersonDto } from "@overload/shared/contracts/social";
import { PROFILE_COPY, personName } from "@overload/shared/profile/copy";
import { FRIENDS_PAGES, SOCIAL_COPY } from "@overload/shared/social/copy";
import { useBlockedPage } from "../api/social";
import { Pager } from "../ui/Pager";
import { usePageParam } from "../ui/usePageParam";
import { usePageScroll } from "../ui/usePageScroll";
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
 *
 * GainPeak 2.0 E5b (RD-E-70, RD-E-79): from `GET /blocks?page=`, newest
 * block first, 20 a page, with the pager under the list (route param
 * `page`).
 */
export function BlockedAccountsScreen() {
  const { colors, spacing } = useTheme();
  const [page, setPage] = usePageParam("page");
  const query = useBlockedPage(page);
  const [failure, setFailure] = useState<string | null>(null);
  const blocked = query.data?.items;
  const { scrollRef, onListLayout } = usePageScroll(
    String(query.data?.page ?? page),
    query.data !== undefined && !query.isPlaceholderData,
  );
  return (
    <>
      <Stack.Screen options={{ title: PROFILE_COPY.blockedAccounts }} />
      <ScrollView
        ref={scrollRef}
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
            <View onLayout={onListLayout} style={{ gap: spacing.md }}>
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
              {query.data ? (
                <Pager
                  meta={query.data}
                  onChange={setPage}
                  label={FRIENDS_PAGES.blocked}
                  testID="blocked-pager"
                />
              ) : null}
            </View>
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
