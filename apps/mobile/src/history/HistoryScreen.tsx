import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { parseMonth } from "@overload/shared/history/month";
import type {
  HistoryWeekDto,
  LoggedHistoryDay,
} from "@overload/shared/contracts/history";
import {
  cardioHref,
  cardioLabel,
  cardioTarget,
  type CardioTarget,
} from "../cardio/cardio-model";
import type {
  WeekDayDto,
  WeekDayState,
} from "@overload/shared/contracts/logging";
import { useHistoryWeek, useRefetchWhenFocused } from "../api/training";
import {
  HISTORY_COPY,
  HISTORY_SEGMENTS,
  historyBlockLine,
  historyRowChip,
  historyRowMeta,
  historyWeekLabel,
  dateColumnParts,
  NEW_BEST_COPY,
} from "@overload/shared/progression/logged-exercise-list";
import { CARDIO_LABEL, STATE_LABEL, STATE_TONE } from "./day-state";
import { useAccountToday } from "./account-today";
import { HistoryCalendarScreen } from "./HistoryCalendarScreen";
import { HistoryExercisesView } from "./HistoryExercisesView";
import { HistoryFrame } from "./HistoryFrame";
import {
  historyViewParam,
  setHistoryView,
  useHistoryView,
  type HistoryView,
} from "./view-store";
import { SegmentedControl } from "../ui/SegmentedControl";
import { icons } from "@overload/shared/design/icons";
import { parsePositiveInt } from "@overload/shared/pagination/pager";
import {
  WORKOUT_ARCHIVE_COPY,
  parseFilterMonth,
  parseFilterYear,
} from "@overload/shared/history/workout-filter";
import {
  WorkoutArchiveSection,
  type ArchiveState,
} from "./WorkoutArchiveSection";
import { Banner } from "../ui/Banner";
import { Button } from "../ui/Button";
import { DateColumnRow } from "../ui/DateColumnRow";
import { TourAnchor } from "../tour/anchors";
import { GroupedList, ListRow } from "../ui/GroupedList";
import { NewBestTag } from "../ui/NewBestTag";
import { SectionLabel } from "../ui/SectionLabel";
import { Chip, Surface } from "../ui/Surface";
import { Skeleton, SkeletonCard } from "../ui/Skeleton";
import { LoadErrorState } from "../ui/LoadErrorState";
import { StateView } from "../ui/StateView";
import { Text } from "../ui/Text";
import { useTheme } from "../ui/ThemeProvider";
import { loggedWorkoutHref } from "../workout/routes";

/** One row of the week list: a workout or a cardio line. */
export type HistoryRow =
  | {
      kind: "workout";
      key: string;
      dateIso: string;
      dateLabel: string;
      sessionName: string;
      state: WeekDayState;
      loggedSessionId: string | null;
    }
  | {
      kind: "cardio";
      key: string;
      dateIso: string;
      dateLabel: string;
      label: string;
      state: string | null;
      /**
       * What tapping the line opens (Pitch 21f): a record to correct, or a
       * due day to log. Null for a day that hasn't come.
       */
      target: CardioTarget | null;
    };

/**
 * The week's rows in date order, lifting before cardio on the same date (the
 * web's grouping). Only what the server sent: nothing is inferred here.
 */
export function historyRows(week: HistoryWeekDto): HistoryRow[] {
  const rows: (HistoryRow & { order: number })[] = [];
  if (week.view.kind === "active") {
    week.view.days.forEach((d: WeekDayDto, i) =>
      rows.push({
        kind: "workout",
        key: `w-${d.dateIso}-${i}`,
        dateIso: d.dateIso,
        order: 0,
        dateLabel: d.dayLabel,
        sessionName: d.sessionName,
        state: d.state,
        loggedSessionId: d.loggedSessionId,
      }),
    );
    // Pitch 25: Wing-It workouts belong to no block, so the planned days
    // never show them; each sits on its day, after that day's workout.
    (week.view.wingItWorkouts ?? []).forEach((w) =>
      rows.push({
        kind: "workout",
        key: `wi-${w.loggedSessionId}`,
        dateIso: w.dateIso,
        order: 0.5,
        dateLabel: w.dayLabel,
        sessionName: w.sessionName,
        state: w.state,
        loggedSessionId: w.loggedSessionId,
      }),
    );
    week.view.cardio.forEach((c, i) => {
      const shown = c.log ?? c.planned;
      rows.push({
        kind: "cardio",
        key: `c-${c.dateIso}-${i}`,
        dateIso: c.dateIso,
        order: 1,
        dateLabel: c.dateLabel,
        label: cardioLabel(shown),
        state: CARDIO_LABEL[c.state] ?? null,
        target: cardioTarget(c),
      });
    });
  } else {
    week.view.days.forEach((d: LoggedHistoryDay) => {
      d.workouts.forEach((w, i) =>
        rows.push({
          kind: "workout",
          key: `w-${w.loggedSessionId}-${i}`,
          dateIso: d.dateIso,
          order: 0,
          dateLabel: d.dayLabel,
          sessionName: w.sessionName,
          state: w.state,
          loggedSessionId: w.loggedSessionId,
        }),
      );
      d.cardio.forEach((c, i) =>
        rows.push({
          kind: "cardio",
          key: `c-${c.cardioLogId}-${i}`,
          dateIso: d.dateIso,
          order: 1,
          dateLabel: d.dayLabel,
          label: cardioLabel(c),
          state: "Done",
          // An earlier block's record: its plan isn't part of this read.
          target: {
            mode: "edit",
            cardioLogId: c.cardioLogId,
            dateLabel: d.dayLabel,
            logged: { type: c.type, durationMin: c.durationMin },
            planned: null,
          },
        }),
      );
    });
  }
  return rows
    .sort((a, b) =>
      a.dateIso === b.dateIso
        ? a.order - b.order
        : a.dateIso < b.dateIso
          ? -1
          : 1,
    )
    .map(({ order: _o, ...row }) => row as HistoryRow);
}

/** The week header's second line (the shared block line, A4 design H1). */
export function weekSubtitle(week: HistoryWeekDto): string {
  return historyBlockLine(week.view);
}

/**
 * A week's rows newest date first (A4 design H1: the boards stack the week
 * newest first); on one date, lifting stays before cardio.
 */
export function newestFirst(rows: HistoryRow[]): HistoryRow[] {
  return rows
    .map((row, i) => ({ row, i }))
    .sort((a, b) =>
      a.row.dateIso === b.row.dateIso
        ? a.i - b.i
        : a.row.dateIso < b.row.dateIso
          ? 1
          : -1,
    )
    .map((x) => x.row);
}

const openable = (row: HistoryRow) =>
  row.kind === "workout" &&
  row.loggedSessionId !== null &&
  (row.state === "complete" || row.state === "in_progress");

/**
 * H1 History (Pitch 21e design §6; Overload 2.0 A4 design H1, RD-A4-1):
 * Workouts · Calendar · Exercises. `/history?view=exercises` (the Spotlight's
 * "All exercises") selects a segment; the choice is then kept for the run.
 * `/history?view=calendar&month=2026-11` (your profile's Calendar, Overload
 * 2.0 B RD-B-12) opens the calendar at that month; with no month, at this
 * month. A link's `link` nonce makes a repeated link take effect again
 * (RD-B-117): the segment and the month move even if the lifter changed
 * them since.
 */
export function HistoryScreen() {
  const view = useHistoryView();
  const params = useLocalSearchParams<{
    view?: string;
    month?: string;
    link?: string;
  }>();
  const fromLink = historyViewParam(params?.view);
  const nonce = typeof params?.link === "string" ? params.link : "";
  // A calendar link: its month (null is this month: no month, or not a
  // month) and what makes it a new link.
  const calendarLink =
    fromLink === "calendar"
      ? {
          month: parseMonth(params?.month),
          key: `${String(params?.month ?? "")}|${nonce}`,
        }
      : undefined;
  useEffect(() => {
    if (fromLink) setHistoryView(fromLink);
  }, [fromLink, nonce]);
  const viewSwitch = (
    <SegmentedControl<HistoryView>
      label={HISTORY_COPY.segmentsLabel}
      options={HISTORY_SEGMENTS.map((s) => ({ value: s.key, label: s.label }))}
      value={view}
      onChange={setHistoryView}
    />
  );
  if (view === "calendar") {
    return (
      <HistoryCalendarScreen viewSwitch={viewSwitch} openLink={calendarLink} />
    );
  }
  if (view === "exercises") {
    return <HistoryExercisesView viewSwitch={viewSwitch} />;
  }
  return <HistoryListScreen viewSwitch={viewSwitch} />;
}

/** A `?week=` route param as a date, or null (this week). */
function weekParam(raw: unknown): string | null {
  return typeof raw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? raw
    : null;
}

/**
 * Workouts (A4 design H1; GainPeak 2.0 E5a, RD-E-73): the week view, ONE
 * week at a time (this week by default; Earlier week and Later week replace
 * it, each one read of `GET /history?week=`), then All workouts, the paged
 * all-time archive with its Year and Month filters, then Earlier blocks
 * (each moves the week view to a past block's first week). The cumulative
 * "Show the week before" scroll is gone (PAG-01).
 *
 * The week and the archive's page and filters live in the route's params
 * (`week`, `archivePage`, `archiveYear`, `archiveMonth`; never `month`,
 * which the calendar's links use), so a workout opened from either and
 * closed again returns to exactly what was shown.
 */
function HistoryListScreen({ viewSwitch }: { viewSwitch: React.ReactNode }) {
  const { spacing } = useTheme();
  const client = useQueryClient();
  const today = useAccountToday();
  const params = useLocalSearchParams<{
    week?: string;
    archivePage?: string;
    archiveYear?: string;
    archiveMonth?: string;
  }>();
  const [week, setWeekState] = useState<string | null>(() =>
    weekParam(params?.week),
  );
  const [archive, setArchiveState] = useState<ArchiveState>(() => ({
    page: parsePositiveInt(params?.archivePage) ?? 1,
    year: parseFilterYear(params?.archiveYear),
    month: parseFilterMonth(params?.archiveMonth),
  }));
  const persist = (w: string | null, a: ArchiveState) =>
    router.setParams?.({
      week: w ?? undefined,
      archivePage: a.page > 1 ? String(a.page) : undefined,
      archiveYear: a.year !== null ? String(a.year) : undefined,
      archiveMonth: a.month !== null ? String(a.month) : undefined,
    });
  const setWeek = (w: string | null) => {
    setWeekState(w);
    persist(w, archive);
  };
  const setArchive = (a: ArchiveState) => {
    setArchiveState(a);
    persist(week, a);
  };

  const head = useHistoryWeek(week);
  useRefetchWhenFocused(["history-week"]);
  useRefetchWhenFocused(["history", "workouts"]);
  const headData = head.isPlaceholderData ? undefined : head.data;
  // Overload 2.0 A5 (RD-A5-125): the tour's Open a workout step points at
  // the week's newest finished workout, else the archive page's.
  const [weekHasFinished, setWeekHasFinished] = useState<boolean | null>(null);
  const reportFinished = useCallback(
    (_key: string, has: boolean | null) => setWeekHasFinished(has),
    [],
  );

  const refresh = () =>
    Promise.all([
      client.refetchQueries({ queryKey: ["history-week"], type: "active" }),
      client.refetchQueries({
        queryKey: ["history", "workouts"],
        type: "active",
      }),
    ]);

  const body = (() => {
    if (!headData) {
      // A failed week never strands the lifter (review #3): retry it, or go
      // back to this week.
      return head.isError ? (
        <LoadErrorState
          error={head.error}
          subject={week ? "That week" : "History"}
          request={week ? `GET /history?week=${week}` : "GET /history"}
          onRetry={() => void head.refetch()}
          retrying={head.isFetching}
          secondaryAction={
            week
              ? {
                  label: WORKOUT_ARCHIVE_COPY.backToThisWeek,
                  onPress: () => setWeek(null),
                }
              : undefined
          }
        />
      ) : (
        <SkeletonCard rows={5} />
      );
    }
    if (!headData.hasAnyHistory) {
      return (
        <StateView
          icon="clock.arrow.circlepath"
          title={HISTORY_COPY.neverTitle}
          message={HISTORY_COPY.neverBody}
        />
      );
    }
    const later =
      headData.nextWeekStart === null
        ? undefined
        : headData.nextWeekStart === headData.thisWeekStart
          ? null
          : headData.nextWeekStart;
    return (
      <View style={{ gap: spacing.xl }}>
        {head.isError ? (
          <Banner message="Couldn't refresh this week. Pull to try again." />
        ) : null}
        <View style={{ gap: spacing.sm }}>
          <WeekSection
            week={week}
            today={today}
            tourFirstRow={weekHasFinished === true}
            onFinished={reportFinished}
          />
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            {headData.prevWeekStart ? (
              <Button
                label={WORKOUT_ARCHIVE_COPY.earlierWeek}
                variant="text"
                icon={icons.pagePrevious.sf as never}
                onPress={() => setWeek(headData.prevWeekStart)}
              />
            ) : null}
            <View style={{ flex: 1 }} />
            {!headData.isThisWeek ? (
              <Button
                label={WORKOUT_ARCHIVE_COPY.backToThisWeek}
                variant="text"
                onPress={() => setWeek(null)}
              />
            ) : null}
            {later !== undefined && !headData.isThisWeek ? (
              <Button
                label={WORKOUT_ARCHIVE_COPY.laterWeek}
                variant="text"
                icon={icons.pageNext.sf as never}
                iconPlacement="trailing"
                onPress={() => setWeek(later)}
              />
            ) : null}
          </View>
        </View>
        <WorkoutArchiveSection
          state={archive}
          onChange={setArchive}
          today={today}
          tourRow={
            weekHasFinished === false
              ? (row, key) => (
                  <MaybeAnchor key={key} on>
                    {row}
                  </MaybeAnchor>
                )
              : null
          }
          onOpen={(w) =>
            router.push(
              loggedWorkoutHref(w.loggedSessionId) +
                (w.state === "in_progress" ? "?inProgress=1" : ""),
            )
          }
        />
        {headData.earlierBlocks.length > 0 ? (
          <GroupedList header={HISTORY_COPY.earlierBlocks}>
            {headData.earlierBlocks.map((b) => (
              <ListRow
                key={b.mesocycleId}
                title={b.name}
                subtitle={b.rangeLabel}
                accessory="chevron"
                accessibilityHint="Opens this block's first week"
                onPress={() => setWeek(b.weekStart)}
              />
            ))}
          </GroupedList>
        ) : null}
      </View>
    );
  })();

  return (
    <HistoryFrame viewSwitch={viewSwitch} onRefresh={refresh}>
      {body}
    </HistoryFrame>
  );
}

/** A loaded week's key ("current" for this week). */
const weekKey = (week: string | null) => week ?? "current";

/** The newest finished workout's row in a week's rows, or -1. */
function firstFinishedRow(rows: HistoryRow[]): number {
  return rows.findIndex(
    (r) =>
      r.kind === "workout" &&
      r.state === "complete" &&
      r.loggedSessionId !== null,
  );
}

/** One week of the continuous list: its label, block line, and rows. */
function WeekSection({
  week,
  today,
  tourFirstRow = false,
  onFinished,
}: {
  week: string | null;
  today: string;
  /**
   * Overload 2.0 A5: this week holds the newest finished workout loaded, so
   * its row is the Fix a logged workout tour's "Open a workout" target. With
   * none loaded the step is said in words.
   */
  tourFirstRow?: boolean;
  /** Tells the list whether this week has a finished workout (RD-A5-125). */
  onFinished?: (key: string, has: boolean | null) => void;
}) {
  const { spacing } = useTheme();
  const query = useHistoryWeek(week);
  const data = query.isPlaceholderData ? undefined : query.data;
  const rows = data ? newestFirst(historyRows(data)) : null;
  const has = rows ? firstFinishedRow(rows) >= 0 : null;
  useEffect(() => {
    onFinished?.(weekKey(week), has);
  }, [onFinished, week, has]);
  if (!data || !rows) {
    return query.isError ? (
      <View testID="history-week-failed" style={{ gap: spacing.sm }}>
        <Text variant="callout" tone="muted">
          {HISTORY_COPY.earlierFailed}
        </Text>
        <View style={{ alignItems: "flex-start" }}>
          <Button
            label={HISTORY_COPY.retry}
            variant="secondary"
            loading={query.isFetching}
            onPress={() => void query.refetch()}
          />
        </View>
      </View>
    ) : (
      <View
        testID="history-week-loading"
        accessibilityLabel="Loading"
        style={{ gap: spacing.sm }}
      >
        <Skeleton width={90} height={12} />
        <SkeletonCard rows={1} />
      </View>
    );
  }
  const tourRow = tourFirstRow ? firstFinishedRow(rows) : -1;
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ gap: spacing.xxs, paddingHorizontal: spacing.xs }}>
        <SectionLabel>{historyWeekLabel(data, today)}</SectionLabel>
        <Text variant="caption" tone="muted">
          {weekSubtitle(data)}
        </Text>
      </View>
      {rows.length === 0 ? (
        <Surface>
          <Text tone="muted" align="center">
            {data.view.kind === "active"
              ? HISTORY_COPY.emptyActiveWeek
              : HISTORY_COPY.emptyWeek}
          </Text>
        </Surface>
      ) : (
        <Surface padded={false}>
          {rows.map((row, i) => (
            <MaybeAnchor key={row.key} on={i === tourRow}>
              <HistoryRowView
                row={row}
                week={data}
                today={today}
                first={i === 0}
                onPress={
                  openable(row) && row.kind === "workout"
                    ? () =>
                        router.push(
                          loggedWorkoutHref(row.loggedSessionId!) +
                            (row.state === "in_progress"
                              ? "?inProgress=1"
                              : ""),
                        )
                    : row.kind === "cardio" && row.target
                      ? () => router.push(cardioHref(row.target!))
                      : undefined
                }
              />
            </MaybeAnchor>
          ))}
        </Surface>
      )}
    </View>
  );
}

/** The tour's "Open a workout" target (Overload 2.0 A5), or the row alone. */
function MaybeAnchor({
  on,
  children,
}: {
  on: boolean;
  children: React.ReactNode;
}) {
  if (!on) return <>{children}</>;
  return <TourAnchor name="history-first-row">{children}</TourAnchor>;
}

/**
 * A server date's column: "Mon" over "9" (the server's date, UTC-formatted).
 * Sentence case since GainPeak E3 (Balanced day cells, design.md §3.2).
 */
export function dateColumn(iso: string): { weekday: string; day: string } {
  const parts = dateColumnParts(iso);
  return { weekday: parts.weekday, day: parts.day };
}

/**
 * One row of the week (A4 design H1): the date column, the name, the meta
 * line from the server's facts ("Northside Strength · 9 sets"), New best,
 * and the state chip for anything but Done. Without facts (an older server)
 * a row shows its name and state only.
 */
function HistoryRowView({
  row,
  week,
  today,
  first,
  onPress,
}: {
  row: HistoryRow;
  week: HistoryWeekDto;
  today: string;
  first: boolean;
  onPress?: () => void;
}) {
  if (row.kind === "cardio") {
    const chip = row.state && row.state !== "Done" ? row.state : null;
    return (
      <DateColumnRow
        dateIso={row.dateIso}
        title="Cardio"
        meta={row.label}
        first={first}
        trailing={chip ? <Chip label={chip} /> : null}
        onPress={onPress}
        accessibilityLabel={`${row.label}, ${row.dateLabel}${row.state ? `, ${row.state}` : ""}`}
        accessibilityHint={
          row.target?.mode === "edit"
            ? "Opens this cardio to correct it"
            : "Opens this cardio to log it"
        }
      />
    );
  }
  const facts = row.loggedSessionId
    ? week.rowFacts?.[row.loggedSessionId]
    : undefined;
  const isToday = row.dateIso === today;
  const meta = historyRowMeta({ state: row.state, facts, isToday });
  const chip = historyRowChip(row.state, isToday);
  const newBest = facts?.newBest === true;
  const label = [
    row.sessionName,
    row.dateLabel,
    meta,
    newBest ? NEW_BEST_COPY.spoken : null,
    STATE_LABEL[row.state],
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <DateColumnRow
      dateIso={row.dateIso}
      title={row.sessionName}
      accentTitle={isToday && row.state === "upcoming"}
      meta={meta}
      first={first}
      trailing={
        newBest ? (
          <NewBestTag />
        ) : chip ? (
          <Chip label={STATE_LABEL[chip]} tone={STATE_TONE[chip]} />
        ) : null
      }
      onPress={onPress}
      accessibilityLabel={label}
      accessibilityHint="Opens this workout"
    />
  );
}
