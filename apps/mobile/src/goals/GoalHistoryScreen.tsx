import { ScrollView, View } from "react-native";
import { PullRefresh } from "../ui/PullRefresh";
import { Stack, router } from "expo-router";
import {
  GOALS_COPY,
  goalContextArchived,
  goalHistoryRow,
} from "@overload/shared/goals/goal-card";
import { GOAL_KEYS, useGoalHistoryPage } from "../api/goals";
import { Pager } from "../ui/Pager";
import { usePageParam } from "../ui/usePageParam";
import { usePageScroll } from "../ui/usePageScroll";
import { useRefetchWhenFocused } from "../api/training";
import { Banner } from "../ui/Banner";
import { GroupedList, ListRow } from "../ui/GroupedList";
import { LoadErrorState } from "../ui/LoadErrorState";
import { SkeletonCard } from "../ui/Skeleton";
import { StateView } from "../ui/StateView";
import { useTheme } from "../ui/ThemeProvider";
import { goalHref } from "./GoalsScreen";

/**
 * G2 Goal history (Pitch 21i design §6; Overload 2.0 A4 design.md G2):
 * grouped rows "Exercise · target · outcome", most recent first, archived
 * exercises and gyms named and marked "Archived".
 *
 * GainPeak 2.0 E5b (RD-E-70, RD-E-77): 10 a page (`GET /goals/history?page=`)
 * with the pager under the list; the page lives in the route's `page` param
 * so a goal opened from page 2 returns to page 2.
 */
export function GoalHistoryScreen() {
  const { colors, spacing } = useTheme();
  const [page, setPage] = usePageParam("page");
  const query = useGoalHistoryPage(page);
  useRefetchWhenFocused(GOAL_KEYS.history);
  const goals = query.data?.items;
  const { scrollRef, onListLayout } = usePageScroll(
    String(query.data?.page ?? page),
    query.data !== undefined && !query.isPlaceholderData,
  );

  const body = (() => {
    if (!goals) {
      return query.isError ? (
        <LoadErrorState
          error={query.error}
          subject="Goal history"
          request="GET /goals/history"
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : (
        <SkeletonCard rows={4} />
      );
    }
    if (goals.length === 0) {
      return <StateView icon="clock" title="No goals in your history yet." />;
    }
    return (
      <View style={{ gap: spacing.lg }} onLayout={onListLayout}>
        {query.isError ? (
          <Banner
            tone="info"
            message="Can't reach GainPeak. Showing what was last loaded."
          />
        ) : null}
        <GroupedList>
          {goals.map((g) => {
            const row = goalHistoryRow(g);
            return (
              <ListRow
                key={g.goalId}
                title={row.title}
                subtitle={row.subtitle}
                value={goalContextArchived(g) ? GOALS_COPY.archived : undefined}
                accessory="chevron"
                onPress={() => router.push(goalHref(g.goalId))}
              />
            );
          })}
        </GroupedList>
        {query.data ? (
          <Pager
            meta={query.data}
            onChange={setPage}
            label={GOALS_COPY.historyPagesLabel}
            testID="goal-history-pager"
          />
        ) : null}
      </View>
    );
  })();

  return (
    <>
      <Stack.Screen options={{ title: GOALS_COPY.history }} />
      <ScrollView
        ref={scrollRef}
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
        refreshControl={<PullRefresh onRefresh={() => query.refetch()} />}
      >
        {body}
      </ScrollView>
    </>
  );
}
