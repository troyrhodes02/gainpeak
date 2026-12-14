import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  monthWorkouts,
  profileMonthName,
  workoutTile,
  workoutTileDate,
  type ProfileWorkout,
} from "@overload/shared/profile/blocks";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { CallsFailedLine } from "../insights/CallsFailedLine";
import { TRAINING_KEYS, useHistoryMonths } from "../api/training";
import { Button } from "../ui/Button";
import { useLargeText } from "../ui/dynamic-type";
import { Skeleton } from "../ui/Skeleton";
import { Surface } from "../ui/Surface";
import { Symbol } from "../ui/Symbol";
import { Text } from "../ui/Text";
import { useTheme } from "../ui/ThemeProvider";
import { earliestWorkoutMonth, inRows, readFailed } from "./profile-model";

/**
 * A Workouts tile (Overload 2.0 B design §4 "Workout tile", §6.5, §10;
 * `p3s-meWorkouts-*`; RD-B-47): "Fri · Dec 4", the session's name in
 * `headline`, a dot row of working sets against planned (filled `accent`,
 * empty `surfaceInset`, hidden from VoiceOver) and its label ("9 sets",
 * "14 sets, 12 planned"). One button, read as "Friday, Dec 4, Lower A, 9 of
 * 12 planned sets"; it opens the workout's record in the You stack.
 */
export function WorkoutTile({
  workout,
  todayIso,
  onPress,
}: {
  workout: ProfileWorkout;
  todayIso: string;
  onPress: () => void;
}) {
  const { colors, radius, spacing } = useTheme();
  const tile = workoutTile(workout.working, workout.planned);
  const date = workoutTileDate(workout.dateIso, todayIso);
  return (
    <Pressable
      testID="workout-tile"
      accessibilityRole="button"
      accessibilityLabel={`${date.spoken}, ${workout.sessionName}, ${tile.a11y}`}
      onPress={onPress}
      style={{ flex: 1 }}
    >
      {({ pressed }) => (
        <Surface
          radius={radius.panel}
          style={{
            flex: 1,
            minHeight: 118,
            paddingHorizontal: spacing.sm + 2,
            paddingTop: spacing.sm + 2,
            paddingBottom: spacing.md,
            gap: spacing.sm + 2,
            justifyContent: "space-between",
            ...(pressed ? { backgroundColor: colors.surfaceRaised } : null),
          }}
        >
          <View style={{ gap: spacing.sm + 2 }}>
            <Text variant="caption" tone="muted">
              {date.label}
            </Text>
            <Text variant="headline">{workout.sessionName}</Text>
          </View>
          <View style={{ gap: spacing.xs + 2 }}>
            <View
              testID="workout-dots"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{ flexDirection: "row", flexWrap: "wrap", gap: 3 }}
            >
              {new Array<number>(tile.dots).fill(0).map((_, i) => (
                <View
                  key={i}
                  testID={i < tile.filled ? "dot-filled" : "dot-empty"}
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor:
                      i < tile.filled ? colors.primary : colors.surfaceInset,
                  }}
                />
              ))}
            </View>
            <Text variant="caption" tone="muted">
              {tile.label}
            </Text>
          </View>
        </Surface>
      )}
    </Pressable>
  );
}

/** One month: "December · 4 workouts", Calendar, and the grid. */
function MonthSection({
  month,
  workouts,
  todayIso,
  onOpenWorkout,
  onCalendar,
}: {
  month: string;
  workouts: ProfileWorkout[];
  todayIso: string;
  onOpenWorkout: (loggedSessionId: string) => void;
  onCalendar: (month: string) => void;
}) {
  const { colors, spacing } = useTheme();
  const columns = useLargeText() ? 2 : 3;
  const name = profileMonthName(month, todayIso);
  if (workouts.length === 0) {
    return (
      <Text testID="month-empty" variant="callout" tone="muted">
        {PROFILE_COPY.monthEmpty(name)}
      </Text>
    );
  }
  return (
    <View testID={`month-${month}`} style={{ gap: spacing.md }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: spacing.md,
        }}
      >
        <Text
          variant="callout"
          tone="muted"
          accessibilityRole="header"
          style={{ flexShrink: 1 }}
        >
          {PROFILE_COPY.monthLine(name, workouts.length)}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${PROFILE_COPY.calendar}, ${name}`}
          onPress={() => onCalendar(month)}
          style={{
            minHeight: 44,
            paddingHorizontal: spacing.xs,
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.xs + 2,
          }}
        >
          <Symbol name="calendar" size={16} color={colors.textSecondary} />
          <Text variant="callout" tone="muted">
            {PROFILE_COPY.calendar}
          </Text>
        </Pressable>
      </View>
      <View style={{ gap: spacing.sm }}>
        {inRows(workouts, columns).map((row, r) => (
          <View key={r} style={{ flexDirection: "row", gap: spacing.sm }}>
            {row.map((w, i) =>
              w ? (
                <WorkoutTile
                  key={w.loggedSessionId}
                  workout={w}
                  todayIso={todayIso}
                  onPress={() => onOpenWorkout(w.loggedSessionId)}
                />
              ) : (
                <View key={`empty-${i}`} style={{ flex: 1 }} />
              ),
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

/** The tab while a month loads: a month line and a row of tile shapes. */
function MonthSkeleton() {
  const { spacing } = useTheme();
  return (
    <View
      testID="workouts-loading"
      accessibilityLabel="Loading"
      style={{ gap: spacing.md }}
    >
      <Skeleton width={160} height={20} />
      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={{ flex: 1 }}>
            <Skeleton height={104} />
          </View>
        ))}
      </View>
    </View>
  );
}

/**
 * The Workouts tab (Overload 2.0 B design §6.5, §6.11; `p3s-meWorkouts-*`;
 * RD-B-11, RD-B-12, RD-B-76, RD-B-81): this month first, as "December · 4
 * workouts" with Calendar over a grid of tiles (three columns, two at
 * accessibility text sizes), or "No workouts finished in December yet."
 * for a month with none, which loads the month before at once. "Show
 * November" loads the earlier month below while there is one, at most
 * twelve months back (as on the web). Each month is the shipped calendar
 * read with its two optional set counts (spec §7.7), and fails on its own
 * line with Retry.
 *
 * `finishedWorkouts` is the profile summary's count, or null when the
 * summary is unknown. Zero means nothing was ever finished: "Finished
 * workouts show here." with Go to Today, and no month is read. With no
 * count, the months decide it (nothing in any loaded month and no month
 * before them).
 */
export function WorkoutsPanel({
  finishedWorkouts,
  todayIso,
  onOpenWorkout,
  onCalendar,
  onToday,
}: {
  finishedWorkouts: number | null;
  todayIso: string;
  onOpenWorkout: (loggedSessionId: string) => void;
  onCalendar: (month: string | null) => void;
  onToday: () => void;
}) {
  if (finishedWorkouts === 0) return <NeverFinished onToday={onToday} />;
  return (
    <WorkoutMonths
      finishedWorkouts={finishedWorkouts}
      todayIso={todayIso}
      onOpenWorkout={onOpenWorkout}
      onCalendar={onCalendar}
      onToday={onToday}
    />
  );
}

function NeverFinished({ onToday }: { onToday: () => void }) {
  const { spacing } = useTheme();
  return (
    <View
      testID="workouts-empty"
      style={{
        alignItems: "center",
        gap: spacing.md + 2,
        paddingVertical: spacing.xl,
        paddingHorizontal: spacing.sm,
      }}
    >
      <Text variant="callout" tone="muted" align="center">
        {PROFILE_COPY.workoutsEmpty}
      </Text>
      <Button label={PROFILE_COPY.goToToday} size="md" onPress={onToday} />
    </View>
  );
}

function WorkoutMonths({
  finishedWorkouts,
  todayIso,
  onOpenWorkout,
  onCalendar,
  onToday,
}: {
  finishedWorkouts: number | null;
  todayIso: string;
  onOpenWorkout: (loggedSessionId: string) => void;
  onCalendar: (month: string | null) => void;
  onToday: () => void;
}) {
  const { spacing } = useTheme();
  const client = useQueryClient();
  // This month is the plain read (null), shared with History's calendar.
  const [top] = useHistoryMonths([null]);
  const topData = top?.data;
  // This month has nothing finished yet: the month before loads at once.
  const topEmpty = topData ? monthWorkouts(topData).length === 0 : false;
  const auto = topEmpty && topData?.prevMonth ? [topData.prevMonth] : [];
  // Earlier months the lifter loaded with Show {month}, newest first.
  const [shown, setShown] = useState<string[]>([]);
  const earlier = [...auto, ...shown.filter((m) => !auto.includes(m))];
  const rest = useHistoryMonths(earlier);
  const months: (string | null)[] = [null, ...earlier];
  const queries = [top, ...rest];

  // A month a training write marked stale re-reads when You is shown again.
  const keys = JSON.stringify(months.map((m) => TRAINING_KEYS.historyMonth(m)));
  useFocusEffect(
    useCallback(() => {
      for (const queryKey of JSON.parse(keys) as unknown[][]) {
        void client.refetchQueries({ queryKey, exact: true, stale: true });
      }
    }, [client, keys]),
  );

  if (!top || !topData) {
    return readFailed(
      top ?? { data: undefined, isError: false, isPaused: false },
    ) ? (
      <CallsFailedLine
        testID="workouts-failed"
        message={PROFILE_COPY.workoutsFailed}
        retrying={top?.isFetching ?? false}
        onRetry={() => void top?.refetch()}
      />
    ) : (
      <MonthSkeleton />
    );
  }

  const floor = earliestWorkoutMonth(topData.thisMonth);
  const last = queries[queries.length - 1]?.data;
  const before =
    last && last.prevMonth && last.prevMonth >= floor && last.month !== null
      ? last.prevMonth
      : null;
  const loaded = queries.map((q) => q.data).filter((d) => d !== undefined);
  const neverFinished =
    finishedWorkouts === null &&
    queries.every((q) => q.data !== undefined) &&
    before === null &&
    (last?.prevMonth ?? null) === null &&
    loaded.every((d) => monthWorkouts(d).length === 0);
  if (neverFinished) return <NeverFinished onToday={onToday} />;

  return (
    <View testID="workouts-panel" style={{ gap: spacing.xl }}>
      {queries.map((q, i) => {
        const key = months[i] ?? "current";
        if (q.data) {
          return (
            <MonthSection
              key={key}
              month={q.data.month}
              workouts={monthWorkouts(q.data)}
              todayIso={todayIso}
              onOpenWorkout={onOpenWorkout}
              // This month's calendar is the plain link (RD-B-12).
              onCalendar={(m) => onCalendar(m === topData.thisMonth ? null : m)}
            />
          );
        }
        return readFailed(q) ? (
          <CallsFailedLine
            key={key}
            testID="workouts-failed"
            message={PROFILE_COPY.workoutsFailed}
            retrying={q.isFetching}
            onRetry={() => void q.refetch()}
          />
        ) : (
          <MonthSkeleton key={key} />
        );
      })}
      {before && !earlier.includes(before) && last ? (
        <View style={{ alignItems: "center" }}>
          <Button
            label={PROFILE_COPY.showMonth(profileMonthName(before, todayIso))}
            variant="secondary"
            size="md"
            onPress={() => setShown((e) => [...e, before])}
          />
        </View>
      ) : null}
    </View>
  );
}
