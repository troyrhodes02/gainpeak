/**
 * Overload 2.0 D (spec §9.6, §11.1; RD-D-20, RD-D-21, RD-D-58): the social
 * image is the static file convention, a 1200 × 630 PNG under 300 KB with alt
 * text, composed by the committed script from the dark tokens, the shipped
 * lockup and a real capture. Metadata chunks are image-metadata.test.ts.
 */
import fs from "node:fs";
import path from "node:path";
import { colors } from "@overload/shared/design/tokens";
import {
  OG_HEIGHT,
  OG_WIDTH,
  TRANSPARENT_HEADER_CSS,
  composeOgHtml,
  lockupScale,
} from "../../scripts/marketing-shots/og-compose";

const WEB = path.resolve(__dirname, "..", "..");
const APP = path.join(WEB, "src", "app");
const SCRIPTS = path.join(WEB, "scripts", "marketing-shots");

describe("opengraph-image.png", () => {
  const bytes = fs.readFileSync(path.join(APP, "opengraph-image.png"));

  it("is a PNG of exactly 1200 × 630, under 300 KB", () => {
    expect(bytes.subarray(0, 8)).toEqual(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );
    expect(bytes.toString("latin1", 12, 16)).toBe("IHDR");
    expect(bytes.readUInt32BE(16)).toBe(1200);
    expect(bytes.readUInt32BE(20)).toBe(630);
    expect(bytes.length).toBeLessThan(300 * 1024);
    expect([OG_WIDTH, OG_HEIGHT]).toEqual([1200, 630]);
  });

  it("has alt text that says it is a demo account", () => {
    const alt = fs
      .readFileSync(path.join(APP, "opengraph-image.alt.txt"), "utf8")
      .trim();
    expect(alt).toBe(
      "Overload's Today screen from a demo account, beside the Overload logo.",
    );
    expect(alt).toContain("demo account");
    expect(alt).not.toMatch(/staging|tester|@|iphone/i);
  });

  it("has no twitter-image file (X falls back to og:image)", () => {
    expect(
      fs.readdirSync(APP).filter((f) => f.startsWith("twitter-image")),
    ).toEqual([]);
  });
});

describe("og-template.html and its composition (RD-D-58)", () => {
  const template = fs.readFileSync(
    path.join(SCRIPTS, "og-template.html"),
    "utf8",
  );

  it("uses the mark, never the black logo or the glow icon", () => {
    expect(template).toContain("overload-mark.png");
    expect(template).not.toContain("overload-logo.png");
    expect(template).not.toContain("overload-icon-glow.png");
    expect(template).not.toMatch(/text-shadow|drop-shadow/i);
  });

  it("never types the word: the lockup is an image", () => {
    const body = template.slice(template.indexOf("<body>"));
    expect(body).not.toMatch(/>\s*Overload\s*</);
    expect(body).toMatch(/class="lockup"\s+src="\{\{LOCKUP_SRC\}\}"/);
  });

  it("fills every placeholder from the dark tokens", () => {
    const html = composeOgHtml(template, {
      lockup: { src: "data:image/png;base64,AA==", width: 300, height: 71 },
      shot: {
        src: "data:image/png;base64,BB==",
        width: 1440,
        left: -260,
        top: -20,
      },
    });
    expect(html).not.toMatch(/\{\{[A-Z_]+\}\}/);
    expect(html).toContain(`background-color: ${colors.dark.canvas}`);
    expect(html).toContain(colors.dark.canvasWash);
    expect(html).toContain(colors.dark.surface);
    expect(html).toContain("border-radius: 20px");
  });

  it("refuses a placeholder it cannot fill", () => {
    expect(() =>
      composeOgHtml("{{NOPE}}", {
        lockup: { src: "", width: 1, height: 1 },
        shot: { src: "", width: 1, left: 0, top: 0 },
      }),
    ).toThrow(/NOPE/);
  });

  it("scales the lockup so the mark is 56 px tall", () => {
    expect(lockupScale(22) * 22).toBeCloseTo(56);
    expect(() => lockupScale(0)).toThrow();
  });

  it("clears the canvas, body, header, glass fill and hairline before the lockup capture", () => {
    const css = TRANSPARENT_HEADER_CSS;
    const rule = (selector: string) => {
      const start = css.indexOf(`${selector} {`);
      expect(start).toBeGreaterThanOrEqual(0);
      return css.slice(start, css.indexOf("}", start));
    };
    const page = rule("html, body");
    expect(page).toContain("background: transparent !important");
    expect(page).toContain("background-color: transparent !important");
    expect(page).toContain("background-image: none !important");
    const header = rule("header, header.glass, header *");
    for (const decl of [
      "background: transparent !important",
      "background-color: transparent !important",
      "background-image: none !important",
      "backdrop-filter: none !important",
      "-webkit-backdrop-filter: none !important",
    ]) {
      expect(header).toContain(decl);
    }
    const hairline = rule("header");
    expect(hairline).toContain("border-bottom-color: transparent !important");
    expect(hairline).toContain("border-bottom-width: 0 !important");
  });
});
