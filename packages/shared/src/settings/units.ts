import { unitLabel, unitName } from "../units/format";
import type { WeightUnit } from "../units/weight-unit";

/**
 * Settings → Units' words (A4c design Screens 1 and 2), shared so the web's
 * tiles and the iPhone's checked list say the same thing. Every unit word
 * comes from the shared formatters.
 */
export const UNITS_COPY = {
  title: "Units",
  helper:
    "Weights show and are typed in this unit. Your logged sets don't change.",
  failed: "Couldn't save your units. Try again.",
  /** Said once a choice is saved: "Units: Kilograms." */
  spoken: (u: WeightUnit) => `Units: ${unitName(u)}.`,
} as const;

/** A choice's words: "Pounds (lb)", "Kilograms (kg)". */
export function unitChoiceLabel(u: WeightUnit): string {
  return `${unitName(u)} (${unitLabel(u)})`;
}
