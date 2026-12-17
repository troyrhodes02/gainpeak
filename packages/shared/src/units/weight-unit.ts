/**
 * Weight Units (A4c spec §6, §10.1; RD-U11): the unit an account types and
 * reads weights in. A view preference only: it decides how numbers are
 * printed and which unit a new entry is typed in. It never rewrites a stored
 * value and is never used to interpret a number a client sends (a typed
 * weight always travels with its own unit, `WeightInput`).
 *
 * Pure values only. The stored preference is `Profile.weightUnit` (9y); this
 * tuple is checked against Prisma's enum by the enum-parity test.
 */

export const WEIGHT_UNITS = ["lb", "kg"] as const;
export type WeightUnit = (typeof WEIGHT_UNITS)[number];

/** What every existing and new account reads until it chooses. */
export const DEFAULT_WEIGHT_UNIT: WeightUnit = "lb";

export function isWeightUnit(value: unknown): value is WeightUnit {
  return (
    typeof value === "string" &&
    (WEIGHT_UNITS as readonly string[]).includes(value)
  );
}

/** The one message for a unit that is neither pounds nor kilograms (spec §12). */
export const WEIGHT_UNIT_MESSAGE = "Choose pounds or kilograms.";
