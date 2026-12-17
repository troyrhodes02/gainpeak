import Link from "next/link";
import type { WorkoutArchiveRowDto } from "@overload/shared/contracts/history";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import {
  archiveDateLabel,
  archiveSetsLabel,
} from "@overload/shared/history/workout-filter";
import { spokenDay } from "@overload/shared/progression/logged-exercise-list";
import { GroupedList, Row } from "@/components/layered/grouped-list";
import { ARCHIVE_ANCHOR } from "@/components/history/workout-archive-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

/** History → Workouts' All workouts, where View workout history lands. */
export const WORKOUT_HISTORY_HREF = `/history#${ARCHIVE_ANCHOR}`;

/**
 * You → Workouts (GainPeak 2.0 E5b, PROFILE-02; design.md §10.4,
 * preview.tsx §4; RD-E-72, RD-E-78): the four most recent finished workouts
 * as rows (session, gym, date and sets, as History's All workouts draws
 * them), each opening the workout, then a quiet **View workout history ›**
 * row to History, which owns the full archive with its pages and filters.
 * The month grid and "Show {month}" are gone. With nothing ever finished:
 * "Finished workouts show here." and Go to Today. Owner-only: a friend's
 * profile never shows this (only the C showcase).
 */
export function RecentWorkouts({
  workouts,
  todayIso,
}: {
  workouts: readonly WorkoutArchiveRowDto[];
  todayIso: string;
}) {
  if (workouts.length === 0) {
    return (
      <div className="grid justify-items-center gap-3.5 px-2 py-7 text-center">
        <p className="text-sm leading-5 text-text-secondary">
          {PROFILE_COPY.workoutsEmpty}
        </p>
        <Button asChild size="sm">
          <Link href="/">{PROFILE_COPY.goToToday}</Link>
        </Button>
      </div>
    );
  }
  return (
    <GroupedList label={PROFILE_COPY.recentWorkouts}>
      {workouts.map((w) => {
        const date = archiveDateLabel(w.dateIso, todayIso);
        const sets = archiveSetsLabel(w, todayIso);
        return (
          <Row
            key={w.loggedSessionId}
            href={`/history/${w.loggedSessionId}`}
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
            trail={
              <span className="grid text-right text-[13.5px] leading-[18px] text-text-secondary tabular-nums">
                <span>{date}</span>
                <span>{sets}</span>
              </span>
            }
          />
        );
      })}
      <Row
        href={WORKOUT_HISTORY_HREF}
        title={PROFILE_COPY.viewWorkoutHistory}
        titleClassName="text-accent-text"
      />
    </GroupedList>
  );
}

/**
 * The Workouts tab while its rows load: four row shapes, hidden from
 * assistive technology; the panel is marked busy.
 */
export function WorkoutsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label={PROFILE_COPY.tabs.workouts}
      data-testid="workouts-loading"
      className="grid gap-2"
    >
      {[0, 1, 2, 3].map((i) => (
        <Skeleton
          key={i}
          aria-hidden
          className="h-[60px] w-full rounded-card"
        />
      ))}
    </div>
  );
}
