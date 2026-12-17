import { useState } from "react";
import {
  AccessibilityInfo,
  Alert,
  ScrollView,
  Share,
  View,
} from "react-native";
import { PullRefresh } from "../ui/PullRefresh";
import { Stack } from "expo-router";
import { formatShareCode } from "@overload/shared/sharing/code";
import {
  SHARE_COPY,
  SHARE_KIND_LABEL,
  SHARE_PAGES,
  shareExpiryLine,
  shareSheetMessage,
} from "@overload/shared/sharing/copy";
import type { ShareDto } from "@overload/shared/contracts/sharing";
import { useRevokeShare, useSharesPage } from "../api/sharing";
import { Pager } from "../ui/Pager";
import { usePageParam } from "../ui/usePageParam";
import { usePageScroll } from "../ui/usePageScroll";
import { Banner } from "../ui/Banner";
import { GroupedList, ListRow } from "../ui/GroupedList";
import { haptic } from "../ui/haptics";
import { LoadErrorState } from "../ui/LoadErrorState";
import { SkeletonCard } from "../ui/Skeleton";
import { Text } from "../ui/Text";
import { useTheme } from "../ui/ThemeProvider";
import { changeFailureMessage } from "../workout/messages";

/**
 * M5 Shared workouts (Pitch 27 design §15): the live links, each with a
 * choice to send it again or stop sharing (confirmed). Nothing about who
 * opened or used a link exists to show.
 *
 * GainPeak 2.0 E5b (RD-E-70, RD-E-81): 20 a page (`GET /shares?page=`), the
 * pager under the list, the page in the route's `page` param.
 */
export function SharedWorkoutsScreen() {
  const { colors, spacing } = useTheme();
  const [page, setPage] = usePageParam("page");
  const query = useSharesPage(page);
  const revoke = useRevokeShare();
  const [failure, setFailure] = useState<string | null>(null);
  const shares = query.data?.items ?? null;
  const { scrollRef, onListLayout } = usePageScroll(
    String(query.data?.page ?? page),
    query.data !== undefined && !query.isPlaceholderData,
  );

  function choose(s: ShareDto) {
    Alert.alert(
      s.title,
      `${SHARE_KIND_LABEL[s.kind]} · ${shareExpiryLine(s.expiresAt)}`,
      [
        {
          text: SHARE_COPY.shareLink,
          onPress: () =>
            void Share.share({
              message: shareSheetMessage(s.url, formatShareCode(s.code)),
            }).catch(() => setFailure("Couldn't open the share sheet.")),
        },
        {
          text: SHARE_COPY.stop,
          style: "destructive",
          onPress: () => confirmStop(s),
        },
        { text: "Cancel", style: "cancel" },
      ],
    );
  }

  function confirmStop(s: ShareDto) {
    Alert.alert(SHARE_COPY.stopConfirmTitle, SHARE_COPY.stopConfirmBody, [
      { text: SHARE_COPY.keep, style: "cancel" },
      {
        text: SHARE_COPY.stop,
        style: "destructive",
        onPress: () => {
          setFailure(null);
          revoke
            .mutateAsync({ shareId: s.id })
            .then(() => {
              void haptic.light();
              AccessibilityInfo.announceForAccessibility(
                `Stopped sharing ${s.title}.`,
              );
            })
            .catch((error: unknown) => {
              void haptic.warning();
              setFailure(changeFailureMessage(error, "stop sharing"));
            });
        },
      },
    ]);
  }

  return (
    <>
      <Stack.Screen options={{ title: SHARE_COPY.listTitle }} />
      <ScrollView
        ref={scrollRef}
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
        refreshControl={<PullRefresh onRefresh={() => query.refetch()} />}
      >
        <Text variant="callout" tone="muted">
          {SHARE_COPY.listHelp}
        </Text>
        {failure ? <Banner message={failure} /> : null}
        {shares === null ? (
          query.isError ? (
            <LoadErrorState
              error={query.error}
              subject="Your shared workouts"
              request="GET /shares"
              onRetry={() => void query.refetch()}
              retrying={query.isFetching}
            />
          ) : (
            <SkeletonCard rows={3} />
          )
        ) : shares.length === 0 ? (
          <Text tone="muted">{SHARE_COPY.listEmpty}</Text>
        ) : (
          <View onLayout={onListLayout} style={{ gap: spacing.md }}>
            <GroupedList>
              {shares.map((s) => (
                <ListRow
                  key={s.id}
                  title={s.title}
                  subtitle={`${SHARE_KIND_LABEL[s.kind]} · ${shareExpiryLine(s.expiresAt)}`}
                  accessory="chevron"
                  accessibilityHint="Send it again or stop sharing"
                  onPress={() => choose(s)}
                />
              ))}
            </GroupedList>
            {query.data ? (
              <Pager
                meta={query.data}
                onChange={setPage}
                label={SHARE_PAGES.links}
                testID="shares-pager"
              />
            ) : null}
          </View>
        )}
      </ScrollView>
    </>
  );
}
