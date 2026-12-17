import "server-only";
import type { LoggedSet } from "@prisma/client";
import type { LoggedSetDto } from "@overload/shared/contracts/views";
import type { Account } from "@/lib/data/account";
import { decimalOrNull, nullableWeightField } from "@/lib/units/view";

/**
 * A stored LoggedSet as the mobile API sends it (Pitch 21e spec §6): exactly
 * as entered, no derived value. A bodyweight set's weight stays null (never
 * 0) and an unrecorded RIR stays null; the Decimal becomes a number and the
 * instants ISO strings (wire conventions, contracts/wire.ts).
 *
 * Weight Units (A4c §11.3): on a unit-aware request (`account.weightView`)
 * `weight` carries the stored weight in both units and the unit it was typed
 * in; an installed app's response is exactly as before.
 */
export function toLoggedSetDto(account: Account, set: LoggedSet): LoggedSetDto {
  return {
    id: set.id,
    loggedExerciseId: set.loggedExerciseId,
    setNumber: set.setNumber,
    weightLbs: set.weightLbs === null ? null : Number(set.weightLbs),
    ...nullableWeightField(
      account,
      "weight",
      decimalOrNull(set.weightLbs),
      decimalOrNull(set.weightKg),
    ),
    reps: set.reps,
    rir: set.rir,
    createdAt: set.createdAt.toISOString(),
    updatedAt: set.updatedAt.toISOString(),
  };
}
