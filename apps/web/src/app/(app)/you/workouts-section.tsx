import "server-only";
import type { Account } from "@/lib/data/account";
import { listRecentFinishedWorkouts } from "@/lib/logging/workout-archive";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { ReadFailedLine } from "@/components/profile/read-failed-line";
import { RecentWorkouts } from "@/components/profile/workout-grid";
import { settle } from "./reads";

/**
 * The Workouts tab's panel (GainPeak 2.0 E5b, PROFILE-02; RD-E-72, RD-E-78):
 * its own async server component, streamed inside `<Suspense>` so it never
 * holds up the rest of You. One bounded read of this account's own four most
 * recent finished workouts; History owns the rest. Fails on its own line.
 */
export async function YouWorkouts({
  account,
  todayIso,
}: {
  account: Account;
  todayIso: string;
}) {
  const recent = await settle("workouts", listRecentFinishedWorkouts(account));
  if (!recent.ok) {
    return (
      <ReadFailedLine
        message={PROFILE_COPY.workoutsFailed}
        testId="workouts-failed"
      />
    );
  }
  return <RecentWorkouts workouts={recent.value} todayIso={todayIso} />;
}
