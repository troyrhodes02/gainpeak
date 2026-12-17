import {
  fittedSetEntryNumeralSize,
  setEntryFieldEm,
  SET_ENTRY_BOX,
  SET_ENTRY_NUMERAL_STEPS,
  SET_ENTRY_TEXT_SCALE_CAP,
  setEntryNumeralEm,
  setEntryNumeralSize,
} from "@overload/shared/design/set-entry";
import { typeScale } from "@overload/shared/design/tokens";

/**
 * GainPeak E2, UX-02 (RD-E-40; design.md §6.4): the set-entry numeral steps
 * both clients share. Measured on the E2 preview with Geist 500, tabular
 * figures and −0.04em tracking: a digit is 0.572 em and the point 0.173 em,
 * so "9999.99" is 108.1 px at 30. The number box's numeral room at 390 pt is
 * about 112 once its unit and gap are taken ("lb" 13, "kg" 17 at 15 px): 46
 * fits four characters, 40 five, 34 six and 30 seven. A narrower room steps
 * further down rather than clipping.
 */
describe("set-entry numeral steps (UX-02)", () => {
  it("is the display role (46) up to four characters", () => {
    expect(typeScale.display.size).toBe(46);
    for (const v of ["", "8", "20", "185", "1000", "45.5"])
      expect(setEntryNumeralSize(v)).toBe(46);
  });

  it("steps down by length: 40 at five, 34 at six, 30 at seven and more", () => {
    expect(setEntryNumeralSize("102.5")).toBe(40);
    expect(setEntryNumeralSize("102.25")).toBe(34);
    expect(setEntryNumeralSize("9999.99")).toBe(30);
    expect(setEntryNumeralSize("9,999.99")).toBe(30);
  });

  it("pins the steps", () => {
    expect(SET_ENTRY_NUMERAL_STEPS.map((s) => s.size)).toEqual([
      46, 40, 34, 30,
    ]);
    expect(SET_ENTRY_NUMERAL_STEPS.map((s) => s.maxChars)).toEqual([
      4,
      5,
      6,
      Number.POSITIVE_INFINITY,
    ]);
    expect(SET_ENTRY_BOX).toEqual({
      height: 62,
      radius: 14,
      outlineWidth: 1.5,
    });
    expect(SET_ENTRY_TEXT_SCALE_CAP).toBe(1.3);
  });

  it("every step fits the 390-pt box with its unit (the measured widths)", () => {
    const room = 112;
    for (const v of ["1000", "102.5", "102.25", "9999.99"]) {
      const width = setEntryNumeralEm(v) * setEntryNumeralSize(v);
      expect(width).toBeLessThanOrEqual(room);
    }
    // The estimate tracks the measurement: "9999.99" at 30 is 108.1 px, "1000"
    // at 46 is 105.3.
    expect(setEntryNumeralEm("9999.99") * 30).toBeCloseTo(108.1, 0);
    expect(setEntryNumeralEm("1000") * 46).toBeCloseTo(105.3, 0);
  });

  it("larger text grows the numeral up to 1.3×; a narrow room shrinks it, never clipping", () => {
    expect(fittedSetEntryNumeralSize("185")).toBe(46);
    expect(fittedSetEntryNumeralSize("185", { fontScale: 0.8 })).toBe(46);
    expect(fittedSetEntryNumeralSize("185", { fontScale: 1.2 })).toBe(55);
    expect(fittedSetEntryNumeralSize("185", { fontScale: 3 })).toBe(60);
    // At the default size with the 390-pt room, exactly the step.
    for (const v of ["1000", "102.5", "102.25", "9999.99"])
      expect(fittedSetEntryNumeralSize(v, { availableWidth: 112 })).toBe(
        setEntryNumeralSize(v),
      );
    // Larger text is capped by the room.
    expect(
      fittedSetEntryNumeralSize("1000", { fontScale: 3, availableWidth: 112 }),
    ).toBe(48);
    expect(
      fittedSetEntryNumeralSize("9999.99", {
        fontScale: 3,
        availableWidth: 112,
      }),
    ).toBe(31);
    // A narrower room steps below the step so the value never clips…
    expect(fittedSetEntryNumeralSize("1000", { availableWidth: 100 })).toBe(43);
    // …but never below 20.
    expect(fittedSetEntryNumeralSize("9999.99", { availableWidth: 40 })).toBe(
      20,
    );
  });

  it("sizes a field from its value plus caret room, and an empty one from its placeholder", () => {
    // Typed: never under two digits, plus 0.1 em for the caret.
    expect(setEntryFieldEm("8")).toBeCloseTo(2 * 0.572 + 0.1, 3);
    expect(setEntryFieldEm("185")).toBeCloseTo(3 * 0.572 + 0.1, 3);
    expect(setEntryFieldEm("9999.99")).toBeCloseTo(
      setEntryNumeralEm("9999.99") + 0.1,
      3,
    );
    // Empty with the "–" placeholder: the dash alone (measured 0.553 em), so
    // "–" sits beside "reps" with no wide gap (PR #533 review).
    expect(setEntryFieldEm("", "–")).toBeCloseTo(0.653, 3);
    expect(setEntryFieldEm("", "–")).toBeLessThan(setEntryFieldEm("8"));
    // Empty with no placeholder keeps the two-digit width.
    expect(setEntryFieldEm("")).toBeCloseTo(setEntryFieldEm("8"), 3);
  });
});
