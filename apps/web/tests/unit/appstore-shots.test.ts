/**
 * GAIN-384: the App Store screenshot sequence is well formed, stays inside
 * the product boundaries in its copy, and targets one App Store size.
 */
import {
  FORBIDDEN_COPY,
  OUTPUT,
  SHOTS,
  outputName,
  pngColorType,
  pngSize,
  sequenceProblems,
} from "../../scripts/appstore-shots/shots";

describe("App Store screenshot sequence (GAIN-384)", () => {
  it("is a valid 6-8 frame sequence", () => {
    expect(sequenceProblems(SHOTS)).toEqual([]);
  });

  it("targets the 6.3-inch Dynamic Island size only", () => {
    expect(OUTPUT).toEqual({ width: 1206, height: 2622 });
  });

  it("leads with the differentiators: calls and logging in the first three", () => {
    expect(SHOTS.slice(0, 3).map((s) => s.id)).toEqual([
      "today",
      "call",
      "workout",
    ]);
  });

  it("never claims program generation, coaching or guaranteed results", () => {
    const copy = SHOTS.flatMap((s) => [s.headline, s.subline]).join(" ");
    for (const re of FORBIDDEN_COPY)
      expect([re.source, re.test(copy)]).toEqual([re.source, false]);
  });

  it("flags a bad sequence", () => {
    const bad = [
      ...SHOTS.slice(0, 5),
      { ...SHOTS[5], headline: "Your AI coach builds the program" },
    ];
    expect(sequenceProblems(bad).join("\n")).toMatch(/copy matches/);
    expect(sequenceProblems(SHOTS.slice(0, 4))).toContain(
      "expected 6 to 8 shots, found 4",
    );
  });

  it("names outputs in upload order", () => {
    expect(SHOTS.map(outputName)).toEqual([
      "01-today.png",
      "02-call.png",
      "03-workout.png",
      "04-plan.png",
      "05-trend.png",
      "06-goals.png",
    ]);
  });

  it("reads PNG size and colour type from the header", () => {
    const png = new Uint8Array(33);
    png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const view = new DataView(png.buffer);
    view.setUint32(16, 1206);
    view.setUint32(20, 2622);
    png[25] = 2;
    expect(pngSize(png)).toEqual({ width: 1206, height: 2622 });
    expect(pngColorType(png)).toBe(2);
    expect(() => pngSize(new Uint8Array(33))).toThrow("not a PNG");
  });
});
