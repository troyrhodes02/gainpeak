import { formatWeightLbs } from "../logging/weight";
import type { WeightDto } from "../contracts/units";
import type { WeightUnit } from "./weight-unit";

/**
 * Weight Units (A4c spec §10.1; RD-U13): the one home of the unit words.
 * On screen "lb" and "kg" (never "lbs"); spoken "pounds" and "kilograms", or
 * "pound" and "kilogram" for exactly 1. Numbers print through the shipped
 * `formatWeightLbs`, which trims trailing zeros for any value.
 */

/** The unit as written on screen. */
export function unitLabel(unit: WeightUnit): "lb" | "kg" {
  return unit;
}

/** The unit's full name, for "Pounds (lb)" style labels. */
export function unitName(unit: WeightUnit): "Pounds" | "Kilograms" {
  return unit === "kg" ? "Kilograms" : "Pounds";
}

/** The unit word a screen reader speaks after `value`. */
function spokenUnit(value: number, unit: WeightUnit): string {
  const one = value === 1;
  if (unit === "kg") return one ? "kilogram" : "kilograms";
  return one ? "pound" : "pounds";
}

/** "1 kilogram", "2.5 kilograms", "225 pounds". */
export function unitSpoken(value: number, unit: WeightUnit): string {
  return `${formatWeightLbs(value)} ${spokenUnit(value, unit)}`;
}

/** "100 kg", "220.46 lb". */
export function formatWeightWithUnit(value: number, unit: WeightUnit): string {
  return `${formatWeightLbs(value)} ${unitLabel(unit)}`;
}

/** A stored weight as the lifter reads it in `unit`: `w[unit]`. */
export function weightIn(w: WeightDto, unit: WeightUnit): number {
  return w[unit];
}
