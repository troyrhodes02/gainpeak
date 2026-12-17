/**
 * The set-entry number fields' numeral size (UX-02, RD-E-40; GainPeak
 * design.md §6.4), shared so the web and the iPhone step down at the same
 * lengths. Pure values: no React, no platform style.
 *
 * The numeral is `typeScale.display` (46 at weight 500) for a value of up to
 * four characters ("185", "1000", "45.5"), then steps down so the whole
 * value and its unit always fit the half-width box: 40 at five ("102.5"), 34
 * at six ("102.25") and 30 at seven or more ("9999.99"). Measured in E2 on
 * the preview with Geist 500, tabular figures and −0.04em tracking (the
 * widths below): the widest value at each step is 105 ("1000" at 46), 98,
 * 103 and 108 ("9999.99" at 30), which fit the box's numeral room at 390 pt
 * (about 112 pt once the unit and its gap are taken: "lb" 13, "kg" 17,
 * "reps" 31 at 15 px). Where the room is smaller (a narrower screen or a
 * longer unit), `fittedSetEntryNumeralSize` steps further down rather than
 * clipping.
 */

/** The display size for each value length; the last step takes any longer value. */
export const SET_ENTRY_NUMERAL_STEPS = [
  { maxChars: 4, size: 46 },
  { maxChars: 5, size: 40 },
  { maxChars: 6, size: 34 },
  { maxChars: Number.POSITIVE_INFINITY, size: 30 },
] as const;

/** The largest a numeral grows with Dynamic Type or zoom (design.md §6.4 item 5). */
export const SET_ENTRY_TEXT_SCALE_CAP = 1.3;

/** The number box (design.md §3.6): one height and radius, focused or not. */
export const SET_ENTRY_BOX = {
  height: 62,
  radius: 14,
  /** The focus outline, always drawn: transparent unless focused. */
  outlineWidth: 1.5,
} as const;

/**
 * Measured advance widths in em of Geist 500 with tabular figures at −0.04em
 * tracking (Chromium, the E2 preview): a digit 0.572, the decimal point (and
 * a thousands comma) 0.173.
 */
const DIGIT_EM = 0.572;
const POINT_EM = 0.173;

/** The en dash placeholder's advance in em (measured with the digits). */
const DASH_EM = 0.553;
/** Room for the caret after the value, so a field never scrolls its text. */
const CARET_EM = 0.1;

/** The smallest a numeral steps to when its room is narrow. */
const SET_ENTRY_NUMERAL_MIN = 20;

/** The characters a value shows: what the lifter typed, minus spaces. */
function shown(value: string): string {
  return value.replace(/\s/g, "");
}

/** The step size for a value (no text scaling): 46, 40, 34 or 30. */
export function setEntryNumeralSize(value: string): number {
  const length = shown(value).length;
  for (const step of SET_ENTRY_NUMERAL_STEPS)
    if (length <= step.maxChars) return step.size;
  return SET_ENTRY_NUMERAL_STEPS[SET_ENTRY_NUMERAL_STEPS.length - 1].size;
}

/** A value's width in em at the display role (an estimate from the measured advances). */
export function setEntryNumeralEm(value: string): number {
  let em = 0;
  for (const ch of shown(value))
    em += ch === "." || ch === "," ? POINT_EM : DIGIT_EM;
  return em;
}

/**
 * The numeral size at the lifter's text size (iPhone Dynamic Type): the step
 * grown by the text scale up to `SET_ENTRY_TEXT_SCALE_CAP`, and never wider
 * than `availableWidth` (the box's content width less its unit) when that is
 * known, so a value never clips: it steps below its step only when the room
 * is too narrow for it (never below 20). With the room the box has at
 * 390 pt, the default size is exactly the step.
 */
export function fittedSetEntryNumeralSize(
  value: string,
  opts: { fontScale?: number; availableWidth?: number } = {},
): number {
  const step = setEntryNumeralSize(value);
  const scale = Math.min(
    SET_ENTRY_TEXT_SCALE_CAP,
    Math.max(
      1,
      Number.isFinite(opts.fontScale) ? (opts.fontScale as number) : 1,
    ),
  );
  const grown = step * scale;
  const em = setEntryNumeralEm(value);
  if (!opts.availableWidth || opts.availableWidth <= 0 || em === 0)
    return Math.round(grown);
  const fit = Math.floor(opts.availableWidth / em);
  return Math.max(SET_ENTRY_NUMERAL_MIN, Math.min(Math.round(grown), fit));
}

/**
 * A number field's width in em at its numeral size: the typed value (never
 * narrower than two digits, so a one-digit value doesn't jitter the unit), or
 * the placeholder alone when it is empty (so an empty reps field keeps "–"
 * beside "reps"), plus caret room. Both clients size their field with it.
 */
export function setEntryFieldEm(value: string, placeholder = ""): number {
  const typed = shown(value);
  if (!typed) {
    const hint = shown(placeholder);
    return (hint ? hint.length * DASH_EM : 2 * DIGIT_EM) + CARET_EM;
  }
  return Math.max(setEntryNumeralEm(typed), 2 * DIGIT_EM) + CARET_EM;
}
