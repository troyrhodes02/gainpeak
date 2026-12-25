import fs from "node:fs";
import path from "node:path";
import { MARK_ASPECT } from "@/components/brand/gainpeak-lockup";

/**
 * GainPeak 2.0 E1 review (RD-E-25): the brand mark is wide, not square, on
 * purpose (the symbol's ink box plus a small margin), so the lockup sizes it
 * by height at the file's own aspect. This reads the derived files
 * (`npm run brand:derive`) and holds the constant to them, so a re-derived
 * mark with a new shape cannot be drawn squashed.
 */
const PUBLIC = path.resolve(__dirname, "..", "..", "public", "brand");

/** A PNG's width and height from its IHDR chunk. */
function pngSize(file: string): { width: number; height: number } {
  const b = fs.readFileSync(file);
  expect(b.subarray(1, 4).toString("latin1")).toBe("PNG");
  expect(b.subarray(12, 16).toString("latin1")).toBe("IHDR");
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

describe("the web mark's aspect is the derived files' (RD-E-25)", () => {
  const svg = fs.readFileSync(path.join(PUBLIC, "gainpeak-mark.svg"), "utf8");
  const viewBox = /viewBox="([\d.\s-]+)"/.exec(svg)![1].trim().split(/\s+/);
  const [, , w, h] = viewBox.map(Number);

  it("the lockup's MARK_ASPECT is the SVG's viewBox", () => {
    expect(w / h).toBeCloseTo(MARK_ASPECT, 6);
    expect([w, h]).toEqual([834, 472]);
  });

  it("the PNG (the progress-card mark) has the same proportions, 905 × 512", () => {
    const png = pngSize(path.join(PUBLIC, "gainpeak-mark.png"));
    expect(png).toEqual({ width: 905, height: 512 });
    // Rounded to whole pixels: within half a pixel of the SVG's aspect.
    expect(Math.abs(png.width - png.height * MARK_ASPECT)).toBeLessThan(0.5);
  });

  it("the mark is wide, not square", () => {
    expect(MARK_ASPECT).toBeGreaterThan(1.7);
  });
});
