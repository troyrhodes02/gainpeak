/**
 * GainPeak 2.0 E7 (RD-E-30, RD-E-31; design.md §9): the landing's photo
 * bands keep their text legible. The scrims are data
 * (lib/marketing/photo-bands.ts) that the band component turns into CSS, so
 * this measures exactly what the page draws.
 *
 * Method, per band, per modelled box (width × height, 360 to 1920 px wide):
 * the derived file the browser picks at that width (the tall crop under
 * 768 px, the wide frame from it) is laid out as `object-fit: cover` at the
 * slot's `object-position`; every source pixel that lands in the text-safe
 * area (the left 55% from 768 px; everything above the reserved photo zone on
 * phones) is composited under the canvas scrims at its position, as the
 * browser does (sRGB, alpha linear between stops); the brightest result is
 * the worst case. Every text colour the bands use must reach 4.5:1 on it
 * (body size, so large text's 3:1 is met too), and the focus ring 3:1.
 * Nearest-pixel sampling is conservative: a browser's resampling only
 * averages bright pixels down.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { contrastRatio, TEXT_PAIRS } from "@overload/shared/design/contrast";
import { colors } from "@overload/shared/design/tokens";
import {
  PHONE_PHOTO_ZONE_VW,
  PHOTO_BANDS,
  PHOTO_SCRIM,
  WIDE_SAFE_SHARE,
  scrimGradient,
  type PhotoSlot,
  type ScrimStop,
} from "@/lib/marketing/photo-bands";

const WEB = path.resolve(__dirname, "..", "..");
const SLOTS: PhotoSlot[] = ["boundary", "effort", "closing"];
const dark = colors.dark;
const CANVAS = [16, 17, 20] as const;

/** Text colours inside a band (its scope is dark): title and body, label and the call to action's note, the closed-mode link. */
const TEXT = {
  foreground: dark.foreground,
  textSecondary: dark.textSecondary,
  accentText: dark.accentText,
} as const;

/** The modelled boxes: phones by text height above the photo zone; wider by band height. */
const PHONE_BOXES = [
  [360, 260],
  [390, 260],
  [390, 600],
  [430, 420],
].map(([w, textHeight]) => [w, textHeight + (w * PHONE_PHOTO_ZONE_VW) / 100]);
const WIDE_BOXES = [
  [768, 560],
  [768, 800],
  [1024, 640],
  [1024, 800],
  [1280, 640],
  [1440, 640],
  [1440, 800],
  [1920, 640],
  [1920, 800],
];

/** A stop list's alpha at `pos` px along a gradient `length` px long. */
function alphaAt(
  stops: readonly ScrimStop[],
  pos: number,
  length: number,
  viewport: number,
): number {
  const at = stops.map((s) => ({
    p: s.at * length + ((s.vw ?? 0) * viewport) / 100,
    a: s.alpha,
  }));
  if (pos <= at[0].p) return at[0].a;
  for (let i = 1; i < at.length; i++) {
    if (pos <= at[i].p) {
      const t = (pos - at[i - 1].p) / Math.max(1e-9, at[i].p - at[i - 1].p);
      return at[i - 1].a + (at[i].a - at[i - 1].a) * t;
    }
  }
  return at[at.length - 1].a;
}

const lin = (c: number) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const lum = (r: number, g: number, b: number) =>
  0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const hex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;

type Raw = { data: Buffer; width: number; height: number; channels: number };

async function raw(src: string): Promise<Raw> {
  const { data, info } = await sharp(path.join(WEB, "public", src))
    .raw()
    .toBuffer({ resolveWithObject: true });
  return {
    data,
    width: info.width,
    height: info.height,
    channels: info.channels,
  };
}

/** The brightest scrimmed pixel in the text-safe area, as #rrggbb. */
function worstBackground(
  img: Raw,
  box: { width: number; height: number },
  position: readonly [number, number],
  safe: (x: number, y: number) => boolean,
  alpha: (x: number, y: number) => number,
): { color: string; x: number; y: number } {
  const s = Math.max(box.width / img.width, box.height / img.height);
  const ox = (box.width - img.width * s) * (position[0] / 100);
  const oy = (box.height - img.height * s) * (position[1] / 100);
  let best = { l: -1, color: "#000000", x: 0, y: 0 };
  for (let iy = 0; iy < img.height; iy++) {
    const y = oy + (iy + 0.5) * s;
    if (y < 0 || y > box.height) continue;
    for (let ix = 0; ix < img.width; ix++) {
      const x = ox + (ix + 0.5) * s;
      if (x < 0 || x > box.width || !safe(x, y)) continue;
      const a = alpha(x, y);
      const k = (iy * img.width + ix) * img.channels;
      const r = img.data[k] * (1 - a) + CANVAS[0] * a;
      const g = img.data[k + 1] * (1 - a) + CANVAS[1] * a;
      const b = img.data[k + 2] * (1 - a) + CANVAS[2] * a;
      const l = lum(r, g, b);
      if (l > best.l) best = { l, color: hex(r, g, b), x, y };
    }
  }
  return { color: best.color, x: Math.round(best.x), y: Math.round(best.y) };
}

describe("landing photo bands: the scrims are the canvas token (RD-E-31)", () => {
  it("the scrim canvas is the dark canvas token, which the band's dark scope supplies", () => {
    expect(hex(...CANVAS)).toBe(dark.canvas);
    const band = fs.readFileSync(
      path.join(WEB, "src/components/marketing/photo-band.tsx"),
      "utf8",
    );
    // The band's own classes come first; the landing adds only its sheet
    // shape and motion hooks after them (F3, RD-F-34).
    expect(band).toContain('"dark relative isolate overflow-hidden bg-canvas');
    expect(band).toContain(`pb-[${PHONE_PHOTO_ZONE_VW}vw]`);
    expect(band).toContain("md:max-w-[min(55%,32.5rem)]");
    expect(band).not.toMatch(/backdrop-blur|backdrop-filter/);
  });

  it("the closing band's Sign in reads on its glassSolid fill (a measured design pair)", () => {
    expect(TEXT_PAIRS).toContainEqual(["foreground", "glassSolid", 4.5]);
    expect(
      contrastRatio(dark.foreground, dark.glassSolid),
    ).toBeGreaterThanOrEqual(4.5);
    // Opaque: Reduce Transparency has nothing to remove.
    expect(dark.glassSolid).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it("draws the stops as canvas color-mix gradients", () => {
    expect(scrimGradient("to right", PHOTO_SCRIM.wideSide)).toBe(
      "linear-gradient(to right, color-mix(in srgb, var(--canvas) 92%, transparent) 0%, color-mix(in srgb, var(--canvas) 86%, transparent) 55%, color-mix(in srgb, var(--canvas) 0%, transparent) 85%)",
    );
    expect(scrimGradient("to bottom", PHOTO_SCRIM.tall)).toBe(
      "linear-gradient(to bottom, color-mix(in srgb, var(--canvas) 90%, transparent) 0%, color-mix(in srgb, var(--canvas) 90%, transparent) calc(100% - 80vw), color-mix(in srgb, var(--canvas) 0%, transparent) calc(100% - 40vw))",
    );
  });

  it("each slot's position classes are its positions", () => {
    for (const slot of SLOTS) {
      const { position, positionClass } = PHOTO_BANDS[slot];
      expect(positionClass).toBe(
        `object-[${position.tall[0]}%_${position.tall[1]}%] md:object-[${position.wide[0]}%_${position.wide[1]}%]`,
      );
    }
  });

  it("Increase Contrast and Reduce Transparency add the boost layer; it only adds canvas", () => {
    const css = fs.readFileSync(path.join(WEB, "src/app/globals.css"), "utf8");
    const util = /@utility photo-band-boost \{[\s\S]*?\n\}/.exec(css)?.[0];
    expect(util).toBeDefined();
    expect(util).toMatch(/display: none;/);
    expect(util).toMatch(
      /background-color: color-mix\(in srgb, var\(--canvas\) 50%, transparent\);/,
    );
    expect(util).toMatch(
      /@media \(prefers-contrast: more\) \{\s*display: block;/,
    );
    expect(util).toMatch(
      /@media \(prefers-reduced-transparency: reduce\) \{\s*display: block;/,
    );
  });
});

describe("landing photo bands: worst-case text contrast over the real crops", () => {
  const results: string[] = [];
  afterAll(() => {
    // The measured table, for the PR and the runbook (jest --verbose shows it).
    if (process.env.PHOTO_CONTRAST_REPORT) console.log(results.join("\n"));
  });

  it.each(SLOTS)("%s: tall crop under 768 px", async (slot) => {
    const band = PHOTO_BANDS[slot];
    const img = await raw(band.tall.src);
    for (const [width, height] of PHONE_BOXES) {
      const zone = (width * PHONE_PHOTO_ZONE_VW) / 100;
      const worst = worstBackground(
        img,
        { width, height },
        band.position.tall,
        (_x, y) => y <= height - zone,
        (_x, y) => alphaAt(PHOTO_SCRIM.tall, y, height, width),
      );
      for (const [name, fg] of Object.entries(TEXT)) {
        const ratio = contrastRatio(fg, worst.color);
        results.push(
          `${slot} tall ${width}×${Math.round(height)} ${name} ${ratio.toFixed(2)} on ${worst.color}`,
        );
        expect([slot, width, name, ratio >= 4.5]).toEqual([
          slot,
          width,
          name,
          true,
        ]);
      }
      expect(contrastRatio(dark.brand, worst.color)).toBeGreaterThanOrEqual(3);
    }
  });

  it.each(SLOTS)("%s: wide frame from 768 px", async (slot) => {
    const band = PHOTO_BANDS[slot];
    const img = await raw(band.wide.src);
    for (const [width, height] of WIDE_BOXES) {
      const worst = worstBackground(
        img,
        { width, height },
        band.position.wide,
        (x) => x <= WIDE_SAFE_SHARE * width,
        (x, y) => {
          const side = alphaAt(PHOTO_SCRIM.wideSide, x, width, width);
          const bottom = alphaAt(
            PHOTO_SCRIM.wideBottom,
            height - y,
            height,
            width,
          );
          return 1 - (1 - side) * (1 - bottom);
        },
      );
      for (const [name, fg] of Object.entries(TEXT)) {
        const ratio = contrastRatio(fg, worst.color);
        results.push(
          `${slot} wide ${width}×${height} ${name} ${ratio.toFixed(2)} on ${worst.color}`,
        );
        expect([slot, width, height, name, ratio >= 4.5]).toEqual([
          slot,
          width,
          height,
          name,
          true,
        ]);
      }
      expect(contrastRatio(dark.brand, worst.color)).toBeGreaterThanOrEqual(3);
    }
  });
});
