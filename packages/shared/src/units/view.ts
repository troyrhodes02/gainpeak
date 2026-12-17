import { WEIGHT_UNITS_HEADER_VALUE } from "../contracts/units";
import type { WeightUnit } from "./weight-unit";

/**
 * Weight Units (A4c spec §11.2, §11.3; RD-U9, RD-U10; GainPeak RD-E-97): how
 * one response prints and carries weights.
 *
 *  - `unit`: the display unit of server-built text ("Try 102.5 kg today").
 *  - `byUnit`: whether the response carries the additive unit fields
 *    (`WeightDto` beside every stored weight, `LoadByUnitDto` beside every
 *    derived load).
 *
 * The web always reads the account's preference with the fields. The mobile
 * API does the same only when the app says it understands units
 * (`X-Overload-Weight-Units: 1`); without it the response is the legacy one,
 * byte for byte: pound text and no new field (`LEGACY_WEIGHT_VIEW`).
 *
 * A view, never an input: nothing here interprets a number a client sends.
 */
export type WeightView = {
  readonly unit: WeightUnit;
  readonly byUnit: boolean;
};

/** What an installed app that has never heard of kilograms reads. */
export const LEGACY_WEIGHT_VIEW: WeightView = Object.freeze({
  unit: "lb",
  byUnit: false,
});

/** The account's own unit, with the unit fields (the web; unit-aware apps). */
export function preferenceView(unit: WeightUnit): WeightView {
  return { unit, byUnit: true };
}

/**
 * The view for a mobile request: the preference when the request carries the
 * units header with its one accepted value, otherwise the legacy view.
 */
export function weightViewForHeader(
  headerValue: string | null,
  preference: WeightUnit,
): WeightView {
  return headerValue?.trim() === WEIGHT_UNITS_HEADER_VALUE
    ? preferenceView(preference)
    : LEGACY_WEIGHT_VIEW;
}
