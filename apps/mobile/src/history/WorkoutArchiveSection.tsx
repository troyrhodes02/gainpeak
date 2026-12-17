import { useContext, useEffect, useRef, type ComponentRef } from "react";
import { ActionSheetIOS, Pressable, View } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import type { WorkoutArchiveRowDto } from "@overload/shared/contracts/history";
import { icons } from "@overload/shared/design/icons";
import {
  MONTH_NAMES,
  WORKOUT_ARCHIVE_COPY,
  archiveDateLabel,
  isFiltered,
  type WorkoutFilter,
} from "@overload/shared/history/workout-filter";
import { spokenDay } from "@overload/shared/progression/logged-exercise-list";
import { plural } from "@overload/shared/words";
import { ApiError } from "../api/errors";
import { useWorkoutArchive } from "../api/training";
import { useScreenScroller } from "../tour/anchors";
import { Button } from "../ui/Button";
import { haptic } from "../ui/haptics";
import { Pager } from "../ui/Pager";
import { SectionLabel } from "../ui/SectionLabel";
import { SkeletonCard } from "../ui/Skeleton";
import { Surface } from "../ui/Surface";
import { Symbol } from "../ui/Symbol";
import { Text } from "../ui/Text";
import { useTheme } from "../ui/ThemeProvider";

/** History → Workouts' list state (route params on the History screen). */
export type ArchiveState = WorkoutFilter & { page: number };

/**
 * History → Workouts, the all-time archive on iPhone (GainPeak 2.0 E5a;
 * design.md §10.2, preview.tsx §2; RD-E-70, RD-E-71, RD-E-73): "All
 * workouts", the Year and Month menu pills (a native action sheet each),
 * Clear while a filter is on, ten workouts a page newest first in one card,
 * and the pager under it. The state comes from the screen's route params
 * (`onChange` writes them), so a workout opened from a row and closed again
 * returns to the same page and filters. A new page or filter replaces the
 * rows and scrolls the list's top into view.
 */
export function WorkoutArchiveSection({
  state,
  onChange,
  today,
  onOpen,
  tourRow,
}: {
  state: ArchiveState;
  onChange: (next: ArchiveState) => void;
  today: string;
  onOpen: (row: WorkoutArchiveRowDto) => void;
  /**
   * Wraps the page's newest finished workout in the tours' Open a workout
   * anchor (History's own, so the anchor stays in one screen file); null
   * while the week above holds the target.
   */
  tourRow: ((row: React.ReactNode, key: string) => React.ReactNode) | null;
}) {
  const { spacing } = useTheme();
  const topInset = useContext(SafeAreaInsetsContext)?.top ?? 0;
  const query = useWorkoutArchive(state);
  const data = query.isPlaceholderData ? undefined : query.data;
  const shown = data ?? query.data;
  const heading = useRef<ComponentRef<typeof View>>(null);
  const scroller = useScreenScroller();
  const key = `${state.page}|${state.year ?? ""}|${state.month ?? ""}`;
  const shownKey = useRef(key);
  // A new page or filter, once its rows are shown: the list's top into view.
  useEffect(() => {
    if (!data || shownKey.current === key) return;
    shownKey.current = key;
    heading.current?.measureInWindow?.((_x: number, y: number) => {
      if (Number.isFinite(y)) scroller?.scrollBy(y - topInset - spacing.md);
    });
  }, [data, key, scroller, topInset, spacing.md]);

  const firstFinished =
    data?.items.find((w) => w.state === "complete")?.loggedSessionId ?? null;

  // An older server without this read: the week view alone, as before.
  if (query.error instanceof ApiError && query.error.code === "not_found") {
    return null;
  }
  if (shown && !shown.hasAnyWorkout) return null;

  const filter: WorkoutFilter = { year: state.year, month: state.month };
  const set = (next: Partial<ArchiveState>) => {
    void haptic.selection();
    onChange({ ...state, page: 1, ...next });
  };
  const years = shown?.years ?? [];
  const months = shown?.monthsWithWorkouts ?? null;
  const pickYear = () => {
    const options = [WORKOUT_ARCHIVE_COPY.allYears, ...years.map(String)];
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: WORKOUT_ARCHIVE_COPY.year,
        options: [...options, "Cancel"],
        cancelButtonIndex: options.length,
      },
      (i) => {
        if (i === options.length) return;
        set({ year: i === 0 ? null : years[i - 1] });
      },
    );
  };
  const pickMonth = () => {
    const options = [WORKOUT_ARCHIVE_COPY.allMonths, ...MONTH_NAMES];
    // With a year chosen, its months with no workout are disabled.
    const disabled =
      months === null
        ? []
        : MONTH_NAMES.flatMap((_, m) =>
            months.includes(m + 1) || state.month === m + 1 ? [] : [m + 1],
          );
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: WORKOUT_ARCHIVE_COPY.month,
        options: [...options, "Cancel"],
        cancelButtonIndex: options.length,
        disabledButtonIndices: disabled,
      },
      (i) => {
        if (i === options.length) return;
        set({ month: i === 0 ? null : i });
      },
    );
  };

  const body = (() => {
    if (!data) {
      if (query.isError) {
        return (
          <Surface style={{ gap: spacing.sm }}>
            <Text variant="callout" tone="muted">
              {WORKOUT_ARCHIVE_COPY.failed}
            </Text>
            <View style={{ alignItems: "flex-start" }}>
              <Button
                label={WORKOUT_ARCHIVE_COPY.retry}
                variant="secondary"
                loading={query.isFetching}
                onPress={() => void query.refetch()}
              />
            </View>
          </Surface>
        );
      }
      // Loading a page: the skeleton in the list's place, the pager kept.
      return (
        <View testID="archive-loading" accessibilityLabel="Loading">
          <SkeletonCard rows={5} />
        </View>
      );
    }
    if (data.items.length === 0) {
      return (
        <Surface style={{ alignItems: "center", gap: spacing.sm }}>
          <Text align="center">
            {isFiltered(filter)
              ? WORKOUT_ARCHIVE_COPY.emptyFiltered(filter)
              : "No workouts yet."}
          </Text>
          {isFiltered(filter) ? (
            <Button
              label={WORKOUT_ARCHIVE_COPY.clearFilters}
              variant="secondary"
              onPress={() => set({ year: null, month: null })}
            />
          ) : null}
        </Surface>
      );
    }
    return (
      <Surface padded={false} testID="archive-list">
        {data.items.map((w, i) => {
          const row = (
            <ArchiveRow
              key={w.loggedSessionId}
              row={w}
              first={i === 0}
              today={today}
              onPress={() => onOpen(w)}
            />
          );
          return tourRow && w.loggedSessionId === firstFinished
            ? tourRow(row, w.loggedSessionId)
            : row;
        })}
      </Surface>
    );
  })();

  const meta = data ?? shown;
  return (
    <View style={{ gap: spacing.sm }}>
      <View ref={heading} collapsable={false}>
        <SectionLabel>{WORKOUT_ARCHIVE_COPY.heading}</SectionLabel>
      </View>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          gap: spacing.sm,
        }}
      >
        <FilterPill
          label={WORKOUT_ARCHIVE_COPY.year}
          value={
            state.year === null
              ? WORKOUT_ARCHIVE_COPY.allYears
              : String(state.year)
          }
          onPress={pickYear}
        />
        <FilterPill
          label={WORKOUT_ARCHIVE_COPY.month}
          value={
            state.month === null
              ? WORKOUT_ARCHIVE_COPY.allMonths
              : MONTH_NAMES[state.month - 1]
          }
          onPress={pickMonth}
        />
        {isFiltered(filter) ? (
          <Button
            label={WORKOUT_ARCHIVE_COPY.clear}
            variant="text"
            onPress={() => set({ year: null, month: null })}
          />
        ) : null}
      </View>
      {body}
      {meta && meta.items.length > 0 ? (
        <Pager
          meta={meta}
          onChange={(page) => onChange({ ...state, page })}
          testID="archive-pager"
        />
      ) : null}
    </View>
  );
}

/** "Year 2026 ▾": a 44-point pill that opens the native menu. */
function FilterPill({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string;
  onPress: () => void;
}) {
  const { colors, spacing } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      accessibilityHint="Opens a menu"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 44,
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.xs + 2,
        paddingLeft: spacing.md + 2,
        paddingRight: spacing.md,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: colors.edgeStrong,
        backgroundColor: pressed ? colors.surfaceRaised : "transparent",
      })}
    >
      <Text weight="medium" tone="muted">
        {label}
      </Text>
      <Text weight="medium">{value}</Text>
      <Symbol
        name={icons.menuOpen.sf as never}
        size={14}
        color={colors.textSecondary}
      />
    </Pressable>
  );
}

/** One workout: name and gym, then the date over the sets (preview §2). */
function ArchiveRow({
  row,
  first,
  today,
  onPress,
}: {
  row: WorkoutArchiveRowDto;
  first: boolean;
  today: string;
  onPress: () => void;
}) {
  const { colors, spacing } = useTheme();
  const date = archiveDateLabel(row.dateIso, today);
  const sets =
    row.state === "in_progress"
      ? WORKOUT_ARCHIVE_COPY.unfinished
      : plural(row.workingSetCount, "set", "sets");
  const spokenDate =
    row.dateIso.slice(0, 4) === today.slice(0, 4)
      ? spokenDay(row.dateIso)
      : `${spokenDay(row.dateIso)}, ${row.dateIso.slice(0, 4)}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[row.sessionName, spokenDate, row.gymName, sets]
        .filter(Boolean)
        .join(", ")}
      accessibilityHint="Opens this workout"
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.md,
        minHeight: 52,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: colors.edge,
        backgroundColor: pressed ? colors.surfaceRaised : "transparent",
      })}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong">{row.sessionName}</Text>
        {row.gymName ? (
          <Text variant="caption" tone="muted">
            {row.gymName}
          </Text>
        ) : null}
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <Text variant="caption" tone="muted">
          {date}
        </Text>
        <Text variant="caption" tone="muted">
          {sets}
        </Text>
      </View>
      <Symbol
        name={icons.disclosure.sf as never}
        size={14}
        color={colors.textSecondary}
      />
    </Pressable>
  );
}
