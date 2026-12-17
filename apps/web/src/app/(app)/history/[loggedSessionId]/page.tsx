import { notFound } from "next/navigation";
import { getLoggedWorkoutDetail } from "@/lib/logging/queries";
import { getHistoryWeek } from "@/lib/logging/history-week";
import { accountToday, requireAccount } from "@/lib/data/account";
import { historyBackHref } from "@/components/history/calendar-links";
import { WeekBrowser } from "@/components/history/history-weeks";
import { WorkoutArchive } from "@/components/history/workout-archive";
import {
  historyHref,
  readArchiveState,
} from "@/components/history/workout-archive-state";
import { listWorkoutArchive } from "@/lib/logging/workout-archive";
import { WorkoutRecord } from "@/components/history/workout-record";

export const metadata = { title: "Workout · GainPeak" };

/**
 * One workout as recorded (A4 design.md §6 H4). From 1024 px the list it was
 * opened from sits on the left with this row selected (RD-A4-25: one URL per
 * item, so the back button and a shared link both land here): History →
 * Workouts' archive page and filters when opened from it (`from=list`,
 * GainPeak 2.0 E5a), else the workout's own week.
 */
export default async function LoggedWorkoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ loggedSessionId: string }>;
  searchParams: Promise<{
    from?: string;
    month?: string;
    date?: string;
    year?: string;
    page?: string;
    saved?: string;
  }>;
}) {
  const account = await requireAccount();
  const { loggedSessionId } = await params;
  const sp = await searchParams;
  const detail = await getLoggedWorkoutDetail(account, loggedSessionId);
  if (!detail) notFound();
  const today = accountToday(account);
  const fromList = sp.from === "list";
  const state = readArchiveState(sp);
  const [week, archive] = await Promise.all([
    fromList ? null : getHistoryWeek(account, detail.dateIso),
    fromList
      ? listWorkoutArchive(account, {
          page: state.page,
          filter: { year: state.year, month: state.month },
        })
      : null,
  ]);
  const weekHref = (w: string | null) =>
    historyHref({ year: null, month: null }, w);

  return (
    <section
      data-wide-page
      className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start"
    >
      <div className="hidden min-w-0 lg:block">
        {archive ? (
          <WorkoutArchive
            archive={archive}
            todayIso={today}
            week={null}
            selectedId={detail.loggedSessionId}
          />
        ) : week ? (
          <WeekBrowser
            week={week}
            todayIso={today}
            selectedId={detail.loggedSessionId}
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
        ) : null}
      </div>
      <div className="min-w-0">
        <WorkoutRecord
          detail={detail}
          backHref={historyBackHref(detail.dateIso, sp)}
          savedNotice={sp.saved === "1"}
          todayIso={today}
          unit={account.weightUnit}
        />
      </div>
    </section>
  );
}
