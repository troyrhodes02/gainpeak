import Link from "next/link";
import { getHistoryWeek } from "@/lib/logging/history-week";
import { getLoggedWorkoutDetail } from "@/lib/logging/queries";
import { accountToday, requireAccount } from "@/lib/data/account";
import { getHistoryMonth } from "@/lib/logging/history-month";
import { monthOf } from "@overload/shared/history/month";
import { HISTORY_COPY } from "@overload/shared/progression/logged-exercise-list";
import { HistoryHeader } from "@/components/history/history-header";
import { HistoryCalendar } from "@/components/history/history-calendar";
import { calendarHref } from "@/components/history/calendar-links";
import { WeekBrowser } from "@/components/history/history-weeks";
import { WorkoutArchive } from "@/components/history/workout-archive";
import {
  historyHref,
  readArchiveState,
} from "@/components/history/workout-archive-state";
import { listWorkoutArchive } from "@/lib/logging/workout-archive";
import { EarlierBlocks } from "@/components/history/earlier-blocks";
import { WorkoutRecord } from "@/components/history/workout-record";
import { latestFinished, weekRows } from "@/components/history/week-rows";

export const metadata = { title: "History · GainPeak" };

function NoHistory({
  segment,
  calendar,
}: {
  segment: "workouts" | "calendar";
  calendar: string;
}) {
  return (
    <section className="grid gap-6">
      <HistoryHeader segment={segment} calendarHref={calendar} />
      <div className="layered-card grid gap-1 rounded-card p-6 text-center">
        <p className="text-base font-semibold">{HISTORY_COPY.neverTitle}</p>
        <p className="text-[15px] text-text-secondary">
          {HISTORY_COPY.neverBody}
        </p>
        <Link
          href="/plan"
          className="mt-2 inline-flex min-h-11 items-center justify-center self-center text-[15px] font-medium text-accent-text hover:underline"
        >
          Plan →
        </Link>
      </div>
    </section>
  );
}

/**
 * History (Overload 2.0 A4 design.md §6 H1, H2; RD-A4-1, RD-A4-25; GainPeak
 * 2.0 E5a RD-E-73): Workouts · Calendar · Exercises. Workouts is two parts:
 * the week view, ONE week at a time (this week by default, `?week=` for
 * another; Earlier week / Later week replace it), with the active block's
 * plan, and below it All workouts, the all-time archive: Year and Month
 * filters and ten workouts a page (`?year=&month=&page=`). Earlier blocks
 * follow. From 1024 px it is list and detail: the list column (380 px)
 * beside the most recent finished workout (of the week shown, else of the
 * archive page).
 */
export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{
    week?: string;
    view?: string;
    month?: string;
    date?: string;
    year?: string;
    page?: string;
  }>;
}) {
  const account = await requireAccount();
  const sp = await searchParams;

  // Pitch 26: the month calendar, a second view of the same History.
  if (sp.view === "calendar") {
    const month = await getHistoryMonth(account, sp.month ?? null);
    if (!month.hasAnyHistory) {
      return <NoHistory segment="calendar" calendar="/history?view=calendar" />;
    }
    return (
      <section className="grid gap-4">
        <HistoryHeader
          segment="calendar"
          calendarHref="/history?view=calendar"
        />
        <HistoryCalendar
          key={month.month}
          month={month}
          requestedDate={typeof sp.date === "string" ? sp.date : null}
        />
      </section>
    );
  }

  const state = readArchiveState(sp);
  const [week, archive] = await Promise.all([
    getHistoryWeek(account, sp.week ?? null),
    listWorkoutArchive(account, {
      page: state.page,
      filter: { year: state.year, month: state.month },
    }),
  ]);
  // The calendar opens on the month of the week being looked at.
  const toCalendar = week.isThisWeek
    ? "/history?view=calendar"
    : calendarHref(monthOf(week.weekStart));

  if (!week.hasAnyHistory && !archive.hasAnyWorkout) {
    return <NoHistory segment="workouts" calendar={toCalendar} />;
  }

  const today = accountToday(account);
  // The archive's state rides along on every week link, and the week on
  // every archive link (two independent parts of one URL).
  const kept = {
    year: archive.filter.year,
    month: archive.filter.month,
    page: archive.page,
  };
  const weekParam = week.isThisWeek ? null : week.weekStart;
  const weekHref = (w: string | null) => historyHref(kept, w);
  const weekFinished = latestFinished(weekRows(week, today));
  const archiveFinished =
    archive.items.find((w) => w.state === "complete")?.loggedSessionId ?? null;
  // Desktop detail (RD-A4-25): the week's most recent finished workout, else
  // the archive page's newest finished one.
  const defaultId = weekFinished ?? archiveFinished;
  const detail = defaultId
    ? await getLoggedWorkoutDetail(account, defaultId)
    : null;

  return (
    <section data-wide-page className="grid gap-6">
      <HistoryHeader segment="workouts" calendarHref={toCalendar} />
      <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start">
        <div className="grid min-w-0 gap-6">
          <WeekBrowser
            key={week.weekStart}
            week={week}
            todayIso={today}
            selectedId={detail ? detail.loggedSessionId : null}
            selectedWide
            tourRowId={weekFinished}
            earlierHref={
              week.prevWeekStart ? weekHref(week.prevWeekStart) : null
            }
            // History looks back: no Later week past this week (the plan's
            // coming weeks are on Plan and the calendar).
            laterHref={
              week.nextWeekStart && !week.isThisWeek
                ? weekHref(
                    week.nextWeekStart === week.thisWeekStart
                      ? null
                      : week.nextWeekStart,
                  )
                : null
            }
            thisWeekHref={week.isThisWeek ? null : weekHref(null)}
          />
          {archive.hasAnyWorkout ? (
            <WorkoutArchive
              archive={archive}
              todayIso={today}
              week={weekParam}
              selectedId={
                weekFinished === null && detail ? detail.loggedSessionId : null
              }
              selectedWide
              tourRowId={weekFinished === null ? archiveFinished : null}
            />
          ) : null}
          <EarlierBlocks blocks={week.earlierBlocks} />
        </div>
        <div className="hidden min-w-0 lg:block">
          {detail ? (
            <WorkoutRecord detail={detail} pane />
          ) : (
            <p className="layered-card rounded-card p-6 text-center text-[15px] text-text-secondary">
              {HISTORY_COPY.chooseWorkout}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
