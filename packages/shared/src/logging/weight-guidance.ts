/**
 * The weight box and the progression call, side by side (Pitch 21g
 * correction OVE-229). Pure and shared, so the web card and the iPhone card
 * say exactly the same thing. It never decides a call or a number: the call
 * and its suggested load are the SERVER's (gated); the box's offer is the
 * existing offer rule (offerFor). It only says how the two relate:
 *
 *  - Under a call that asks for a change (Progress, a reactive Deload,
 *    Reassess, the deload week), a box still holding last time's weight
 *    untouched is captioned "last time's weight, not adjusted", so it can't
 *    be read as already changed. A hold needs nothing: the box is the
 *    weight to stay at.
 *  - Where the server supplies a number (Progress's +5, the deload week's
 *    90%), the lifter may put it in the ACTIVE, UNSAVED box with one tap:
 *    "Use 185 lb", or "Replace 175 with 185 lb" over a weight they typed.
 *    It is offered only before the card's first saved set, and never when the
 *    box already holds that number. Nothing is saved by it.
 *
 * Weight Units (A4c design Screen 3): with a `unit`, the box, the offer and
 * the suggestion are all in that unit ("Use 102.5 kg"); pounds by default.
 * A suggestion above the largest weight the unit accepts (GainPeak
 * RD-E-102) is still the server's number to read, but it is not offered for
 * the box, because the box would refuse it.
 */
import { formatWeightLbs, weightMax } from "./weight";
import { offerCaption, offerValue, type Offer } from "./set-entry";
import { formatWeightWithUnit } from "../units/format";
import type { WeightUnit } from "../units/weight-unit";

/** The call kinds that ask the lifter to change the weight. */
const CHANGE_CALLS = new Set([
  "progress",
  "deload",
  "reassess",
  "scheduled_deload",
]);

export const NOT_ADJUSTED_CAPTION = "last time's weight, not adjusted";

export type WeightGuidanceInput = {
  /** The box's offer (offerFor), or null. */
  offer: Offer | null;
  /** What the lifter typed into the active box, or null while untouched. */
  typed: string | null;
  /** The server's call kind for this card (gated: null on Free). */
  callKind: string | null;
  /** The server's suggested load in lb (gated: null on Free), or null. */
  suggestedLbs: number | null;
  /**
   * Weight Units: the unit the box is typed in (pounds by default), and the
   * suggestion in it (`SuggestedLoadDto.byUnit[unit]`). Without `suggested`
   * the pound number is used, which is only right in pounds.
   */
  unit?: WeightUnit;
  suggested?: number | null;
  /** The exercise takes an external weight (not bodyweight). */
  externalLoad: boolean;
  /** A set is saved on this card already. */
  anySaved: boolean;
};

export type WeightGuidance = {
  /** The caption under an untouched box, or null (typed, or nothing offered). */
  caption: string | null;
  /**
   * The one-tap action, or null when there is no number to apply. `value` is
   * the number for the box, in the input's unit; `lbs` is the server's pound
   * suggestion it came from.
   */
  use: { lbs: number; value: number; label: string } | null;
};

/** A typed weight as a number ("182,5" → 182.5); null when it isn't one. */
function typedNumber(typed: string): number | null {
  const t = typed.trim().replace(",", ".");
  if (t === "" || !/^\d*\.?\d*$/.test(t) || t === ".") return null;
  return Number(t);
}

export function weightGuidance(input: WeightGuidanceInput): WeightGuidance {
  const untouched = input.typed === null;
  const change = input.callKind !== null && CHANGE_CALLS.has(input.callKind);
  const unit = input.unit ?? "lb";
  // The suggestion in the box's unit: the server's per-unit number when
  // given, else its pounds (the shipped behaviour).
  const suggested =
    input.suggestedLbs === null
      ? null
      : input.suggested !== undefined
        ? input.suggested
        : input.suggestedLbs;

  let caption: string | null = null;
  if (untouched && input.offer) {
    const lastTime = input.offer.source.kind === "working_weight";
    const alreadyThere =
      suggested !== null && offerValue(input.offer) === suggested;
    caption =
      change && lastTime && !alreadyThere
        ? NOT_ADJUSTED_CAPTION
        : offerCaption(input.offer);
  }

  let use: WeightGuidance["use"] = null;
  const lbs = input.suggestedLbs;
  if (
    input.externalLoad &&
    !input.anySaved &&
    lbs !== null &&
    suggested !== null &&
    suggested > 0 &&
    suggested <= weightMax(unit) &&
    (input.callKind === "progress" || input.callKind === "scheduled_deload")
  ) {
    const inBox = untouched
      ? input.offer
        ? offerValue(input.offer)
        : null
      : typedNumber(input.typed as string);
    if (inBox !== suggested) {
      const n = formatWeightWithUnit(suggested, unit);
      use = {
        lbs,
        value: suggested,
        label:
          !untouched && inBox !== null
            ? `Replace ${formatWeightLbs(inBox)} with ${n}`
            : `Use ${n}`,
      };
    }
  }
  return { caption, use };
}
