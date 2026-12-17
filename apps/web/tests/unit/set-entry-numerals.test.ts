import {
  fittedSetEntryNumeralSize,
  SET_ENTRY_BOX,
  SET_ENTRY_NUMERAL_STEPS,
  SET_ENTRY_TEXT_SCALE_CAP,
  setEntryNumeralEm,
  setEntryNumeralSize,
} from "@overload/shared/design/set-entry";
import { typeScale } from "@overload/shared/design/tokens";

/**
 * GainPeak E2, UX-02 (RD-E-40; design.md §6.4): the set-entry numeral steps
 * both clients share. Measured with Geist 500, tabular figures and −0.04em
 * tracking in Chromium (E2): "9999.99" is 136.6 px at 46, 118.8 at 40, 101.0
 * at 34 and 89.1 at 30. The box's content width at 390 pt is about 115 pt,
 * less the widest weight unit ("kg", 15 + gap) leaves about 97: so 46 fits
 * four characters, 40 five, 34 six and 30 seven.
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
    // About 97 pt is left for the number beside "kg" (design.md §6.4).
    const room = 97;
    for (const v of ["1000", "102.5", "102.25", "9999.99"]) {
      const width = setEntryNumeralEm(v) * setEntryNumeralSize(v);
      expect(width).toBeLessThanOrEqual(room);
    }
    // The estimate tracks the measurement: "9999.99" at 30 is 89.1 px.
    expect(setEntryNumeralEm("9999.99") * 30).toBeCloseTo(89.1, 0);
  });

  it("larger text grows the numeral up to 1.3×, never past the box", () => {
    expect(fittedSetEntryNumeralSize("185")).toBe(46);
    expect(fittedSetEntryNumeralSize("185", { fontScale: 0.8 })).toBe(46);
    expect(fittedSetEntryNumeralSize("185", { fontScale: 1.2 })).toBe(55);
    expect(fittedSetEntryNumeralSize("185", { fontScale: 3 })).toBe(60);
    // Measured room caps it, but never below its step.
    expect(
      fittedSetEntryNumeralSize("1000", { fontScale: 3, availableWidth: 97 }),
    ).toBe(52);
    expect(
      fittedSetEntryNumeralSize("9999.99", {
        fontScale: 3,
        availableWidth: 97,
      }),
    ).toBe(32);
    expect(
      fittedSetEntryNumeralSize("9999.99", {
        fontScale: 1,
        availableWidth: 40,
      }),
    ).toBe(30);
  });
});
