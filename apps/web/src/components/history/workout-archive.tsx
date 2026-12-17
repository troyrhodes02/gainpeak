import Link from "next/link";
import type { WorkoutArchiveDto } from "@overload/shared/contracts/history";
import {
  WORKOUT_ARCHIVE_COPY,
  archiveDateLabel,
  isFiltered,
} from "@overload/shared/history/workout-filter";
import { plural } from "@overload/shared/words";
import { spokenDay } from "@overload/shared/progression/logged-exercise-list";
import { GroupedList, Row } from "@/components/layered/grouped-list";
import { Pagination } from "@/components/layered/pagination";
import { PageFocus } from "@/components/layered/page-focus";
import { tourAnchor } from "@/lib/tour/steps";
import { WorkoutFilters } from "./workout-filters";
import {
  ARCHIVE_ANCHOR,
  historyHref,
  workoutFromListHref,
} from "./workout-archive-state";

/**
 * History → Workouts, the all-time archive (GainPeak 2.0 E5a; design.md
 * §10.2, preview.tsx §2; RD-E-70, RD-E-71, RD-E-73): the "All workouts"
 * heading, the Year and Month filters, ten workouts a page newest first, and
 * the numbered pager under the card. Each row opens the workout with the way
 * back to this very page and filter. Paging and filtering replace the rows
 * and move focus to the heading (PageFocus).
 *
 * Empty under a filter: "No workouts in March 2025." with Clear filters.
 * Never shown when nothing has ever been logged (the page's own empty state).
 */
export function WorkoutArchive({
  archive,
  todayIso,
  week,
  selectedId = null,
  selectedWide = false,
  tourRowId = null,
}: {
  archive: WorkoutArchiveDto;
  todayIso: string;
  /** The week view's week (null: this week), kept in every link. */
  week: string | null;
  /** The workout a desktop detail pane shows. */
  selectedId?: string | null;
  selectedWide?: boolean;
  /** The row the tours' Open a workout step points at, if it is here. */
  tourRowId?: string | null;
}) {
  const { filter, page } = archive;
  const state = { year: filter.year, month: filter.month, page };
  const filtered = isFiltered(filter);
  return (
    <section aria-labelledby={ARCHIVE_ANCHOR} className="grid gap-3">
      <h2
        id={ARCHIVE_ANCHOR}
        tabIndex={-1}
        className="scroll-mt-4 px-1 text-[17px] leading-[22px] font-medium tracking-[-0.01em] text-foreground focus:outline-none"
      >
        {WORKOUT_ARCHIVE_COPY.heading}
      </h2>
      <PageFocus
        targetId={ARCHIVE_ANCHOR}
        page={page}
        filterKey={`${filter.year ?? ""}-${filter.month ?? ""}`}
      />
      <WorkoutFilters
        filter={filter}
        years={archive.years}
        monthsWithWorkouts={archive.monthsWithWorkouts}
        week={week}
      />
      {archive.items.length === 0 ? (
        <div className="layered-card grid gap-2 rounded-card p-5 text-center">
          <p className="text-[15px]">
            {filtered
              ? WORKOUT_ARCHIVE_COPY.emptyFiltered(filter)
              : "No workouts yet."}
          </p>
          {filtered ? (
            <Link
              href={historyHref({ year: null, month: null }, week, {
                anchor: true,
              })}
              className="inline-flex min-h-11 items-center justify-center self-center rounded-full px-4 text-[14px] font-medium text-foreground ring-1 ring-edge-strong ring-inset hover:bg-surface-raised"
            >
              {WORKOUT_ARCHIVE_COPY.clearFilters}
            </Link>
          ) : null}
        </div>
      ) : (
        <>
          <GroupedList label={WORKOUT_ARCHIVE_COPY.heading}>
            {archive.items.map((w) => {
              const date = archiveDateLabel(w.dateIso, todayIso);
              const sets =
                w.state === "in_progress"
                  ? WORKOUT_ARCHIVE_COPY.unfinished
                  : plural(w.workingSetCount, "set", "sets");
              return (
                <Row
                  key={w.loggedSessionId}
                  href={workoutFromListHref(w.loggedSessionId, state)}
                  title={w.sessionName}
                  subtitle={w.gymName ?? undefined}
                  label={[
                    w.sessionName,
                    w.dateIso.slice(0, 4) === todayIso.slice(0, 4)
                      ? spokenDay(w.dateIso)
                      : `${spokenDay(w.dateIso)}, ${w.dateIso.slice(0, 4)}`,
                    w.gymName,
                    sets,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                  selected={
                    selectedId === w.loggedSessionId
                      ? selectedWide
                        ? "wide"
                        : true
                      : false
                  }
                  data={
                    tourRowId === w.loggedSessionId
                      ? tourAnchor("history-first-row")
                      : undefined
                  }
                  trail={
                    <span className="grid text-right text-[13.5px] leading-[18px] text-text-secondary tabular-nums">
                      <span>{date}</span>
                      <span>{sets}</span>
                    </span>
                  }
                />
              );
            })}
          </GroupedList>
          <Pagination
            meta={archive}
            hrefFor={(p) =>
              historyHref({ ...state, page: p }, week, { anchor: true })
            }
          />
        </>
      )}
    </section>
  );
}
