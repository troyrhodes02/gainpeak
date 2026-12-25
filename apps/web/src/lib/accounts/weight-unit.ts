import "server-only";
import { DomainError } from "@/lib/actions/result";
import type { Account } from "@/lib/data/account";
import type { AccountTx } from "@/lib/data/account-db";
import {
  isWeightUnit,
  WEIGHT_UNIT_MESSAGE,
  type WeightUnit,
} from "@overload/shared/units/weight-unit";

/**
 * The acting account's weight unit (A4c spec §11.1; RD-U11, mirroring
 * appearance.ts): pounds (the default) or kilograms. Stored on the account's
 * own Profile and reached only through the account-scoped client, so one
 * account can never read or change another's. The read is `account.weightUnit`
 * (requireAccount() selects it with the timezone).
 *
 * A view preference only: changing it writes `profiles.weight_unit` and
 * nothing else. It never rewrites a logged set, a goal or a baseline, and no
 * write path reads it to interpret a number.
 */

/** Saves the weight unit for the acting account only. */
export async function updateWeightUnit(
  account: Account,
  raw: unknown,
  tx?: AccountTx,
): Promise<WeightUnit> {
  if (!isWeightUnit(raw)) {
    throw new DomainError("validation_error", WEIGHT_UNIT_MESSAGE);
  }
  const { count } = await (tx ?? account.db).profile.updateMany({
    where: { userId: account.userId },
    data: { weightUnit: raw },
  });
  if (count !== 1) throw new DomainError("not_found", "Profile not found.");
  return raw;
}
