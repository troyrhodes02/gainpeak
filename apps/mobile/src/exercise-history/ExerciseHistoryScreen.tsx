import { useCallback, useRef, useState, type ComponentRef } from "react";
import { SafetyNote } from "../help/SafetyNote";
import { ActionSheetIOS, Pressable, ScrollView, View } from "react-native";
import { PullRefresh } from "../ui/PullRefresh";
import { Stack, router, useFocusEffect } from "expo-router";
import type {
  ExerciseHistoryViewDto,
  ExerciseRecordsDto,
} from "@overload/shared/contracts/exercise-history";
import type { ExerciseGoalsDto } from "@overload/shared/contracts/goals";
import { icons } from "@overload/shared/design/icons";
import { formatRepTarget } from "@overload/shared/plan/rep-target";
import { useExerciseHistory } from "../api/goals";
import { ApiError } from "../api/errors";
import { useExercise } from "../api/resources";
import { useRefetchWhenFocused } from "../api/training";
import { goalHref } from "../goals/GoalsScreen";
import { goalTargetText, newGoalHref } from "../goals/goal-model";
import { InsightBlock } from "../insights/InsightBlock";
import { CallsFailedLine } from "../insights/CallsFailedLine";
import { ProNote } from "../insights/ProNote";
import { PLAN_CHECK_COPY, PRO_NOTE } from "@overload/shared/entitlements/copy";
import { ProgressChip } from "../insights/ProgressChip";
import { classificationLine } from "../library/library-model";
import { Banner } from "../ui/Banner";
import { Button } from "../ui/Button";
import { GroupedList, ListRow } from "../ui/GroupedList";
import { haptic } from "../ui/haptics";
import { LoadErrorState } from "../ui/LoadErrorState";
import { clearNotice, useNotice } from "../ui/notice-store";
import { RecordTile } from "../ui/RecordTile";
import { Pager } from "../ui/Pager";
import {
  DEFAULT_PAGE_SIZE,
  slicePage,
} from "@overload/shared/pagination/pager";
import { SectionLabel } from "../ui/SectionLabel";
import { Symbol } from "../ui/Symbol";
import { SkeletonCard } from "../ui/Skeleton";
import { StateView } from "../ui/StateView";
import { Chip, Surface } from "../ui/Surface";
import { Text } from "../ui/Text";
import { useTheme } from "../ui/ThemeProvider";
import { useWeightUnit } from "../units/weight-unit";
import { weightValueIn } from "@overload/shared/units/dto";
import { formatStoredWeightWithUnit } from "@overload/shared/units/format";
import { useLargeText } from "../ui/dynamic-type";
import { callView } from "../workout/insight-model";
import { TrendChart } from "./TrendChart";
import { HelpButton } from "../help/HelpButton";
import { TrendCard } from "./TrendCard";
import {
  exerciseDetailHrefIn,
  historySections,
  isNoGymScope,
  loggedWorkoutHrefIn,
  recordTiles,
  scopeName,
  scopeOptions,
  sessionCall,
  sessionLines,
  tileRows,
  withoutProParts,
  type HistoryStack,
} from "./history-model";

/** The Pro note's words: the shared `PRO_NOTE` (A6), name kept for the tests. */
export const HISTORY_PRO_NOTE = PRO_NOTE.exerciseHistory.message;

/**
 * X2 Exercise history (Pitch 21i design §6, §15): what this lift has done,
 * in the web page's order — Next time, the Pro note, Records, Trend,
 * Sessions, Goals. Everything is the server's gated answer; a Free account
 * gets the plain history and one quiet note. Read-only: nothing here starts,
 * changes, or reorders a workout. `stack` keeps every link in the stack the
 * lifter is in (RD-12); over a workout (`root`) session dates aren't links.
 */
export function ExerciseHistoryScreen({
  exerciseId,
  initialScope,
  stack,
}: {
  exerciseId: string;
  initialScope: string | null;
  stack: HistoryStack;
}) {
  const { colors, spacing } = useTheme();
  const [scope, setScope] = useState<string | null>(initialScope);
  // GainPeak 2.0 E5a (RD-E-70, RD-E-74): each list pages on its own. Kept
  // while the screen is in the stack, so a workout opened from a session
  // and closed again returns to the same pages.
  const [sessionsPage, setSessionsPage] = useState(1);
  const [recordsPage, setRecordsPage] = useState(1);
  const query = useExerciseHistory(exerciseId, { scope, sessionsPage });
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  // Each list's top, measured in the scroll content (paging scrolls there).
  const tops = useRef<{ sessions: number; records: number }>({
    sessions: 0,
    records: 0,
  });
  const toTop = (list: "sessions" | "records") =>
    scroller.current?.scrollTo({
      y: Math.max(0, tops.current[list] - 8),
      animated: false,
    });
  const exercise = useExercise(exerciseId);
  useRefetchWhenFocused(["exercise-history", exerciseId]);
  const notice = useNotice("exercise-history");
  useFocusEffect(useCallback(() => () => clearNotice("exercise-history"), []));
  const data = query.data;
  const notFound =
    query.error instanceof ApiError && query.error.code === "not_found";

  const body = (() => {
    if (!data) {
      if (notFound) {
        return (
          <StateView
            icon="questionmark.circle"
            title="This exercise isn't available"
            action={{ label: "Go back", onPress: () => router.back() }}
          />
        );
      }
      return query.isError ? (
        <LoadErrorState
          error={query.error}
          subject="This exercise's history"
          request="GET /exercises/{id}/history"
          byId
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : (
        <SkeletonCard rows={5} />
      );
    }
    // Overload 2.0 A6 (RD-A6-12): a cached answer whose latest refresh
    // failed or is waiting for a connection keeps its Free parts under the
    // stale banner, and never its Pro parts.
    const stale = query.isError || query.isPaused;
    return (
      <HistoryBody
        view={stale ? withoutProParts(data) : data}
        stack={stack}
        stale={stale}
        retrying={query.isFetching}
        onRetry={() => void query.refetch()}
        changing={query.isPlaceholderData}
        onScope={(key) => {
          void haptic.selection();
          setScope(key);
          // Another gym's book starts on its first page.
          setSessionsPage(1);
          setRecordsPage(1);
        }}
        recordsPage={recordsPage}
        onSessionsPage={(p) => {
          setSessionsPage(p);
          toTop("sessions");
        }}
        onRecordsPage={(p) => {
          setRecordsPage(p);
          toTop("records");
        }}
        onListTop={(list, y) => {
          tops.current[list] = y;
        }}
      />
    );
  })();

  const e = exercise.data;
  return (
    <>
      {/* A4 (design H5): the nav title is the exercise's name, truncated. */}
      <Stack.Screen options={{ title: e?.name ?? "History" }} />
      <ScrollView
        ref={scroller}
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.xl }}
        refreshControl={<PullRefresh onRefresh={() => query.refetch()} />}
      >
        {notice ? (
          <Banner
            tone="info"
            announce
            message={notice.message}
            action={
              notice.viewHref && stack !== "root"
                ? {
                    label: "View",
                    onPress: () => {
                      const href = notice.viewHref!;
                      clearNotice("exercise-history");
                      router.push(href);
                    },
                  }
                : undefined
            }
          />
        ) : null}
        <View style={{ gap: spacing.xs, paddingHorizontal: spacing.xs }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              gap: spacing.xs,
            }}
          >
            <Text
              variant="title2"
              tone={e?.isArchived ? "muted" : "default"}
              accessibilityRole="header"
              style={{ flex: 1 }}
            >
              {e?.name ?? " "}
            </Text>
            {/* A5 CX3: how this page reads (records, trend, the call). */}
            <View style={{ marginVertical: -spacing.sm }}>
              <HelpButton context="exercise.header" place="page" />
            </View>
          </View>
          {e ? (
            <Text variant="caption" tone="muted">
              {classificationLine(e)}
            </Text>
          ) : null}
          {e && (e.isCustom || e.isArchived) ? (
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              {e.isCustom ? <Chip label="Custom" /> : null}
              {e.isArchived ? <Chip label="Archived" /> : null}
            </View>
          ) : null}
        </View>
        {body}
        <View style={{ gap: spacing.sm }}>
          <SectionLabel>About</SectionLabel>
          <GroupedList>
            <ListRow
              title="About this exercise"
              accessory="chevron"
              onPress={() =>
                router.push(exerciseDetailHrefIn(stack, exerciseId))
              }
            />
          </GroupedList>
        </View>
      </ScrollView>
    </>
  );
}

/** The gym pill (A4 design H5): the selected gym, opening the others. */
function GymPill({
  label,
  options,
  selected,
  onScope,
}: {
  label: string;
  options: { value: string; label: string }[];
  selected: string;
  onScope: (key: string) => void;
}) {
  const { colors, spacing, radius } = useTheme();
  const many = options.length > 1;
  const choose = () => {
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: "Records and trend for",
        options: [...options.map((o) => o.label), "Cancel"],
        cancelButtonIndex: options.length,
      },
      (index) => {
        const chosen = options[index];
        if (chosen && chosen.value !== selected) onScope(chosen.value);
      },
    );
  };
  const face = (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.xs,
        minHeight: 36,
        paddingHorizontal: spacing.md,
        borderRadius: radius.full,
        borderWidth: 1,
        borderColor: colors.edge,
        backgroundColor: colors.surfaceRaised,
      }}
    >
      <Symbol
        name={icons.gym.sf as never}
        size={13}
        color={colors.textSecondary}
      />
      <Text variant="callout" weight="medium">
        {label}
      </Text>
      {many ? (
        <Symbol
          name={icons.moveDown.sf as never}
          size={11}
          color={colors.textSecondary}
        />
      ) : null}
    </View>
  );
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: spacing.sm,
      }}
    >
      {many ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Gym: ${label}`}
          accessibilityHint="Chooses the gym whose records and trend are shown"
          onPress={choose}
          hitSlop={4}
          style={({ pressed }) => ({
            minHeight: 44,
            justifyContent: "center",
            opacity: pressed ? 0.7 : 1,
          })}
        >
          {face}
        </Pressable>
      ) : (
        <View accessible accessibilityLabel={`Gym: ${label}`}>
          {face}
        </View>
      )}
      <Text variant="caption" tone="muted" style={{ flexShrink: 1 }}>
        Records and trend for this gym
      </Text>
    </View>
  );
}

function HistoryBody({
  view,
  stack,
  stale,
  retrying,
  onRetry,
  changing,
  onScope,
  recordsPage,
  onSessionsPage,
  onRecordsPage,
  onListTop,
}: {
  view: ExerciseHistoryViewDto;
  stack: HistoryStack;
  /** The latest read failed or is paused: `view` holds Free parts only. */
  stale: boolean;
  retrying: boolean;
  onRetry: () => void;
  changing: boolean;
  onScope: (key: string) => void;
  recordsPage: number;
  onSessionsPage: (page: number) => void;
  onRecordsPage: (page: number) => void;
  /** Where each list starts in the scroll content (body-relative + offset). */
  onListTop: (list: "sessions" | "records", y: number) => void;
}) {
  const { spacing } = useTheme();
  // Weight Units (A4c design Screen 7): records, sets, trend and goals in
  // the account's unit.
  const unit = useWeightUnit();
  const h = view.history;
  const s = historySections(view, unit);
  const gymName = scopeName(h);
  const noGym = isNoGymScope(h);
  const [expanded, setExpanded] = useState<number | null>(null);

  // The body's own offset in the scroll content, so a list's top is known.
  const bodyY = useRef(0);
  return (
    <View
      style={{ gap: spacing.xl, opacity: changing ? 0.5 : 1 }}
      onLayout={(e) => {
        bodyY.current = e.nativeEvent.layout.y;
      }}
    >
      {stale ? (
        <Banner
          tone="info"
          message="Can't reach GainPeak. Showing what was last loaded."
        />
      ) : null}
      {h.gymVariable && h.selectedScope ? (
        <GymPill
          label={h.selectedScope.label}
          options={scopeOptions(h)}
          selected={h.selectedScope.key}
          onScope={onScope}
        />
      ) : null}

      {s.empty ? (
        <StateView
          icon="clock"
          title="No sets logged yet."
          message="Log it in a workout and its sessions, records, and trend show up here."
        />
      ) : s.next.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <SectionLabel>Next time</SectionLabel>
          <Surface style={{ gap: spacing.md }}>
            {s.next.map((line, i) => (
              <View key={i} style={{ gap: spacing.xs }}>
                {line.label ? (
                  <Text variant="bodyStrong">{line.label}</Text>
                ) : null}
                {line.kind === "no_gym" ? (
                  <Text variant="callout" tone="muted">
                    Calls for machines are made per gym.
                  </Text>
                ) : line.next.recommendation ? (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "flex-end",
                      gap: spacing.xs,
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <InsightBlock
                        view={{
                          kind: "call",
                          ...callView(line.next.recommendation, line.next.tag),
                        }}
                        expanded={expanded === i}
                        onToggle={() =>
                          setExpanded((x) => (x === i ? null : i))
                        }
                        onRetry={() => {}}
                      />
                    </View>
                    {/* A5 CX1: only beside the call the server returned
                        (withheld on Free). The page's call has no RIR
                        qualifier in its answer, so the sheet uses the
                        general Hold and Progress words (RD-A5-96,
                        RD-A5-109); with several lines each "?" names its
                        own (RD-A5-112). */}
                    <View style={{ margin: -spacing.sm }}>
                      <HelpButton
                        context="exercise.call"
                        place="page"
                        labelSuffix={line.spokenLabel}
                        call={{
                          recommendation: line.next.recommendation,
                          tag: line.next.tag,
                          rirEffect: "unknown",
                          repTarget: line.repRange
                            ? formatRepTarget(
                                line.repRange.min,
                                line.repRange.max,
                              )
                            : null,
                          when: "next",
                          externalLoad: h.externalLoad,
                          unit,
                        }}
                      />
                    </View>
                  </View>
                ) : line.next.insufficientNote ? (
                  <Text variant="callout" tone="muted">
                    {line.next.insufficientNote}
                  </Text>
                ) : null}
              </View>
            ))}
          </Surface>
          {/* Launch readiness (GAIN-379): once, under the calls. */}
          {s.next.some((l) => l.kind !== "no_gym" && l.next.recommendation) ? (
            <SafetyNote />
          ) : null}
        </View>
      ) : null}

      {stale && !s.empty ? (
        // In the Pro note's place: no cached call, record, trend or note.
        <Surface>
          <CallsFailedLine
            testID="insights-failed"
            message={PLAN_CHECK_COPY.insights}
            retrying={retrying}
            onRetry={onRetry}
          />
        </Surface>
      ) : s.locked ? (
        <ProNote surface="exerciseHistory" />
      ) : null}

      {s.records ? (
        <View
          onLayout={(e) =>
            onListTop("records", bodyY.current + e.nativeEvent.layout.y)
          }
        >
          <Records
            records={s.records}
            planUnknown={stale}
            page={recordsPage}
            onPage={onRecordsPage}
          />
        </View>
      ) : null}

      {!s.empty ? (
        <TrendCard
          history={h}
          scopeName={gymName}
          noGymScope={noGym}
          planUnknown={stale}
          chart={(v) => (
            <TrendChart
              // A new scope or series starts on its own newest point (review 5c).
              key={`${h.selectedScope?.key ?? "none"}:${v.series}:${v.trend.points.length}`}
              points={v.trend.points}
              unit={v.unit}
              title={v.title}
            />
          )}
        />
      ) : null}

      {!s.empty ? (
        <View
          style={{ gap: spacing.sm }}
          onLayout={(e) =>
            onListTop("sessions", bodyY.current + e.nativeEvent.layout.y)
          }
        >
          <SectionLabel>Sessions</SectionLabel>
          <Text variant="caption" tone="muted">
            {noGym
              ? "Machine calls are made per gym, so these sessions have none."
              : "The call each session led to, from your sets as they are now."}
          </Text>
          <Surface padded={false}>
            {s.sessions.rows.map((row, i) => (
              <SessionRow
                key={row.loggedExerciseId}
                row={row}
                first={i === 0}
                externalLoad={h.externalLoad}
                href={loggedWorkoutHrefIn(stack, row.loggedSessionId)}
              />
            ))}
          </Surface>
          {s.sessions.page ? (
            <Pager
              meta={s.sessions.page}
              label="Session pages"
              onChange={onSessionsPage}
              testID="sessions-pager"
            />
          ) : null}
        </View>
      ) : null}

      <Goals
        goals={s.goals}
        overWorkout={stack === "root"}
        exerciseId={h.exerciseId}
        gym={
          h.gymVariable && h.selectedScope && h.selectedScope.key !== "none"
            ? { id: h.selectedScope.key, archived: h.selectedScope.archived }
            : null
        }
      />
    </View>
  );
}

function SessionRow({
  row,
  first,
  externalLoad,
  href,
}: {
  row: ExerciseHistoryViewDto["history"]["sessions"]["rows"][number];
  first: boolean;
  externalLoad: boolean;
  href: string | null;
}) {
  const { colors, spacing } = useTheme();
  const unit = useWeightUnit();
  const lines = sessionLines(row, externalLoad, unit);
  const call = sessionCall(row.call);
  const content = (
    <View style={{ gap: spacing.xxs }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: spacing.sm,
        }}
      >
        <Text
          size="sm"
          tone={href ? "primary" : "default"}
          style={{ flexShrink: 1 }}
        >
          {lines.head}
        </Text>
        {call?.kind === "chip" ? (
          <ProgressChip chip={call.chip} />
        ) : call?.kind === "word" ? (
          <Text size="xs" tone="muted">
            {call.word}
          </Text>
        ) : null}
      </View>
      <Text>{lines.sets}</Text>
      {lines.rir ? (
        <Text size="sm" tone="muted">
          {lines.rir}
        </Text>
      ) : null}
      {lines.notCounted ? (
        <Text size="sm" tone="muted">
          {lines.notCounted}
        </Text>
      ) : null}
      {lines.swap ? (
        <Text size="sm" tone="muted">
          {lines.swap}
        </Text>
      ) : null}
    </View>
  );
  const frame = {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: first ? 0 : 1,
    borderTopColor: colors.edge,
  };
  if (!href) {
    return (
      <View accessible accessibilityLabel={lines.label} style={frame}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={lines.label}
      accessibilityHint="Opens this workout"
      onPress={() => router.push(href)}
      style={({ pressed }) => [frame, { opacity: pressed ? 0.7 : 1 }]}
    >
      {content}
    </Pressable>
  );
}

/**
 * Records as tiles (A4 design H5, RD-A4-10): two by two; a Pro value the
 * server withheld is a locked tile, never a number. "All rep records" (Pro
 * only: the server sent the table) opens the full list in place.
 */
function Records({
  records,
  planUnknown,
  page,
  onPage,
}: {
  records: ExerciseRecordsDto;
  /** A6: the Pro tiles are not drawn (no number, no lock). */
  planUnknown: boolean;
  /**
   * GainPeak 2.0 E5a (RD-E-75): the rep-record page shown. The tiles count
   * every record; only the list pages (ten a page). The frontier is capped
   * at REP_RECORDS_MAX (6), so today it is one page and no pager shows.
   */
  page: number;
  onPage: (page: number) => void;
}) {
  const { spacing } = useTheme();
  const large = useLargeText();
  const unit = useWeightUnit();
  const [allReps, setAllReps] = useState(false);
  const tiles = recordTiles(records, { planUnknown, unit });
  // Two across, or one per row at accessibility sizes (A6 RD-A6-31).
  const pairs = tileRows(tiles, large);
  const reps =
    records.kind === "loaded" && records.repRecords !== null
      ? records.repRecords
      : null;
  const repPage = reps ? slicePage(reps, page, DEFAULT_PAGE_SIZE) : null;
  return (
    <View style={{ gap: spacing.sm }}>
      <SectionLabel>Records</SectionLabel>
      <View style={{ gap: spacing.sm }}>
        {pairs.map((pair, i) => (
          <View
            key={i}
            testID="record-tile-row"
            style={{ flexDirection: "row", gap: spacing.sm }}
          >
            {pair.map((t) => (
              <RecordTile
                key={t.key}
                label={t.label}
                value={t.value}
                unit={t.unit}
                note={t.note}
                locked={t.locked}
                spoken={t.spoken}
              />
            ))}
            {pair.length === 1 && tiles.length > 1 && !large ? (
              <View style={{ flex: 1 }} />
            ) : null}
          </View>
        ))}
      </View>
      {reps && reps.length > 0 ? (
        <View style={{ alignItems: "flex-start" }}>
          <Button
            label={allReps ? "Hide rep records" : "All rep records"}
            variant="text"
            accessibilityState={{ expanded: allReps }}
            onPress={() => setAllReps((v) => !v)}
          />
        </View>
      ) : null}
      {reps && allReps && repPage ? (
        <GroupedList footer="Most reps at this weight or heavier">
          {repPage.items.map((r) => (
            <ListRow
              key={`${r.weightLbs}-${r.reps}`}
              title={formatStoredWeightWithUnit(weightValueIn(r, unit), unit)}
              value={`× ${r.reps}`}
            />
          ))}
        </GroupedList>
      ) : null}
      {reps && allReps && repPage ? (
        <Pager
          meta={repPage}
          label="Rep record pages"
          onChange={onPage}
          testID="records-pager"
        />
      ) : null}
      <Text variant="caption" tone="muted">
        {"Working sets of finished workouts. Deload weeks don't count."}
      </Text>
    </View>
  );
}

function Goals({
  goals,
  overWorkout,
  exerciseId,
  gym,
}: {
  goals: ExerciseGoalsDto;
  /**
   * Over a live workout (root stack), goal rows aren't links: a goal lives in
   * the Goals tab, and opening it would leave the workout (review 5b).
   */
  overWorkout: boolean;
  exerciseId: string;
  gym: { id: string; archived: boolean } | null;
}) {
  const { spacing } = useTheme();
  const unit = useWeightUnit();
  if (goals.bodyweight && !goals.active && goals.past.length === 0) {
    return (
      <View style={{ gap: spacing.sm }}>
        <SectionLabel>Goals</SectionLabel>
        <Text variant="caption" tone="muted">
          {"Bodyweight lifts don't take weight × reps goals."}
        </Text>
      </View>
    );
  }
  return (
    <View style={{ gap: spacing.sm }}>
      <SectionLabel>Goals</SectionLabel>
      <GroupedList>
        {goals.active ? (
          <ListRow
            title={goalTargetText(goals.active, unit)}
            subtitle={goals.active.gymName ?? undefined}
            value={
              goals.active.percent === null
                ? "No performance yet"
                : `${goals.active.percent}%`
            }
            accessory={overWorkout ? "none" : "chevron"}
            onPress={
              overWorkout
                ? undefined
                : () => router.push(goalHref(goals.active!.goalId))
            }
          />
        ) : null}
        {goals.newGoalEligible ? (
          <ListRow
            title="Set a goal"
            accessory="chevron"
            onPress={() =>
              router.push(
                newGoalHref(
                  {
                    kind: "exercise",
                    exerciseId,
                    gymId: gym && !gym.archived ? gym.id : null,
                  },
                  overWorkout ? "workout" : "history",
                ),
              )
            }
          />
        ) : null}
        {goals.past.map((g) => (
          <ListRow
            key={g.goalId}
            title={goalTargetText(g, unit)}
            subtitle={`${g.outcome === "completed" ? "Reached" : "Archived"} ${g.archivedLabel}`}
            accessory={overWorkout ? "none" : "chevron"}
            onPress={
              overWorkout ? undefined : () => router.push(goalHref(g.goalId))
            }
          />
        ))}
        {!goals.active && !goals.newGoalEligible && goals.past.length === 0 ? (
          <ListRow title="No goals on this lift." />
        ) : null}
      </GroupedList>
    </View>
  );
}
