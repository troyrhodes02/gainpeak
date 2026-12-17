import "server-only";
import type { Account } from "@/lib/data/account";
import { listRecentBlocks } from "@/lib/plan/queries";
import { listRecentFinishedWorkouts } from "@/lib/logging/workout-archive";
import { todayIso } from "@overload/shared/plan/calendar";
import type { ProfileRecentDto } from "@overload/shared/contracts/profile";

/**
 * You's compact Blocks and Workouts (GainPeak 2.0 E5b, PROFILE-01/02;
 * RD-E-72, RD-E-78): the active block then the most recently changed others
 * (at most 3) with the block count for View all blocks, and the 4 most recent
 * finished workouts for View workout history. The acting account's own rows
 * only, through its scoped client; every read is bounded. Owner-only: a
 * friend's profile never calls this (it shows only the C showcase).
 */
export async function getProfileRecent(
  account: Account,
): Promise<ProfileRecentDto> {
  const [recent, workouts] = await Promise.all([
    listRecentBlocks(account),
    listRecentFinishedWorkouts(account),
  ]);
  return {
    today: todayIso(account.timeZone),
    blocks: recent.blocks,
    totalBlocks: recent.total,
    workouts,
  };
}
