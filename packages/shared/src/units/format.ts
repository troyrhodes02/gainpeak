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

/** The unit as a screen reader names it without a number: "pounds", "kilograms". */
export function unitSpokenName(unit: WeightUnit): "pounds" | "kilograms" {
  return unit === "kg" ? "kilograms" : "pounds";
}

/**
 * A STORED weight's number as printed in the reader's unit (GainPeak
 * RD-E-101). A stored weight is always above 0, but the one pound value
 * whose kilograms round to 0.00 (0.01 lb is 0.0045 kg) would print "0",
 * which reads as no weight at all, so it prints "<0.01". Every other value
 * prints as `formatWeightLbs` does (trailing zeros trimmed), and pounds are
 * never affected.
 */
export function formatStoredWeight(value: number): string {
  return value === 0 ? "<0.01" : formatWeightLbs(value);
}

/** "100 kg", "220.46 lb", "<0.01 kg": a stored weight with its unit. */
export function formatStoredWeightWithUnit(
  value: number,
  unit: WeightUnit,
): string {
  return `${formatStoredWeight(value)} ${unitLabel(unit)}`;
}

/** "100 kilograms", "less than 0.01 kilograms": a stored weight, spoken. */
export function storedWeightSpoken(value: number, unit: WeightUnit): string {
  return value === 0
    ? `less than 0.01 ${unitSpokenName(unit)}`
    : unitSpoken(value, unit);
}
