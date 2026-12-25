/**
 * Weight Units (A4c spec §6, §11): the wire shapes for weights in either
 * unit. Additive within API v1: every field that carries one of these on an
 * existing contract is optional, and the legacy `*Lbs` fields keep their
 * meaning, so an installed app that has never heard of kilograms keeps
 * working entirely in pounds (RD-U8, RD-U10).
 */
import type { WeightUnit } from "../units/weight-unit";

/**
 * A STORED weight in both units, at most two decimals each, plus the unit it
 * was typed in. The entered unit's value is exact (from `weight_kg`, or from
 * `weight_lbs` for a pound entry); the other is converted once on the server.
 * A client shows `dto[preference]` and never converts a stored weight itself.
 */
export type WeightDto = { lb: number; kg: number; unit: WeightUnit };

/**
 * A DERIVED load (an e1RM, a suggestion) in both units, each rounded once
 * from the exact canonical number, the way its legacy field is rounded.
 */
export type LoadByUnitDto = { lb: number; kg: number };

/**
 * A typed weight in a request. The unit always travels with the value: the
 * server never reads the account's preference to interpret a number. When a
 * request carries `weight` (even null) it wins over a legacy `weightLbs`;
 * a legacy `weightLbs: x` is the input `{ value: x, unit: "lb" }` (RD-U8).
 */
export type WeightInput = { value: number; unit: WeightUnit };

/** `PUT /me/weight-unit` (RD-U11): an absolute write, no idempotency key. */
export type UpdateWeightUnitRequest = { weightUnit: WeightUnit };

/** `PUT /me/weight-unit` → 200. */
export type UpdateWeightUnitResponseDto = { weightUnit: WeightUnit };

/**
 * The display-unit signal (RD-U9): a unit-aware app sends
 * `X-Overload-Weight-Units: 1`. Server-built text in a response then uses the
 * account's preference; without it, text stays in pounds, so installed builds
 * stay consistent. A header rather than the app version, because a
 * JavaScript update can make an older native build unit-aware. The name keeps
 * the internal Overload name (GainPeak RD-E-60).
 */
export const WEIGHT_UNITS_HEADER = "X-Overload-Weight-Units";
export const WEIGHT_UNITS_HEADER_VALUE = "1";
