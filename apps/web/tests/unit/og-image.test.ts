/**
 * Overload 2.0 D (spec §9.6, §11.1; RD-D-20, RD-D-21, RD-D-58): the social
 * image is the static file convention, a 1200 × 630 PNG under 300 KB with alt
 * text, composed by the committed script from the dark tokens, the shipped
 * lockup and a real capture. Metadata chunks are image-metadata.test.ts.
 */
import fs from "node:fs";
import path from "node:path";
import { colors, radius } from "@overload/shared/design/tokens";
import {
  OG_FRAME,
  OG_HEIGHT,
  OG_LOCKUP_CLEARANCE,
  OG_LOCKUP_LEFT,
  OG_MARK_HEIGHT,
  OG_WIDTH,
  TRANSPARENT_HEADER_CSS,
  assertLockupFits,
  composeOgHtml,
  lockupScale,
} from "../../scripts/marketing-shots/og-compose";

import {
  PUBLIC_SITE_ORIGIN,
  SOCIAL_IMAGE,
  canonicalUrl,
  publicPageMetadata,
} from "@/lib/marketing/site";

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

  it("has alt text that says it is a demo account, the same as SOCIAL_IMAGE's", () => {
    const alt = fs
      .readFileSync(path.join(APP, "opengraph-image.alt.txt"), "utf8")
      .trim();
    expect(alt).toBe(SOCIAL_IMAGE.alt);
    expect(alt).toBe(
      "GainPeak's Today screen from a demo account, beside the GainPeak logo.",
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

  it("captures the shipped lockup (the mark), never the black logo or the glow icon", () => {
    // og.ts captures the marketing header's home link's first child, which
    // is the GainPeakLockup, whose image is the mark.
    const og = fs.readFileSync(path.join(SCRIPTS, "og.ts"), "utf8");
    expect(og).toContain(`page.locator('header a[href="/"] > span').first()`);
    const frame = fs.readFileSync(
      path.join(WEB, "src", "components", "marketing", "marketing-frame.tsx"),
      "utf8",
    );
    const header = frame.slice(frame.indexOf("<header"));
    expect(header.indexOf('<Link href="/"')).toBeGreaterThan(0);
    expect(header.indexOf("<GainPeakLockup")).toBeGreaterThan(
      header.indexOf('<Link href="/"'),
    );
    expect(header.indexOf("<GainPeakLockup")).toBeLessThan(
      header.indexOf("</Link>"),
    );
    const lockup = fs.readFileSync(
      path.join(WEB, "src", "components", "brand", "gainpeak-lockup.tsx"),
      "utf8",
    );
    expect(lockup).toMatch(
      /<span[^>]*>\s*<Image\s+src="\/brand\/gainpeak-mark\.svg"/,
    );
    for (const source of [template, og]) {
      expect(source).not.toContain("overload-logo.png");
      expect(source).not.toContain("overload-icon-glow.png");
    }
    expect(template).not.toMatch(/text-shadow|drop-shadow/i);
  });

  it("never types the word: the lockup is an image", () => {
    const body = template.slice(template.indexOf("<body>"));
    expect(body).not.toMatch(/>\s*(GainPeak|Overload)\s*</);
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
    expect(html).toContain(`border-radius: ${radius.card}px`);
  });

  it("refuses a placeholder it cannot fill", () => {
    expect(() =>
      composeOgHtml("{{NOPE}}", {
        lockup: { src: "", width: 1, height: 1 },
        shot: { src: "", width: 1, left: 0, top: 0 },
      }),
    ).toThrow(/NOPE/);
  });

  it("scales the lockup so the mark is 48 px tall (RD-E-125)", () => {
    expect(OG_MARK_HEIGHT).toBe(48);
    expect(lockupScale(22) * 22).toBeCloseTo(48);
    expect(() => lockupScale(0)).toThrow();
  });

  it("refuses a lockup that would reach the screenshot frame (RD-E-125)", () => {
    // The template's lockup starts where OG_LOCKUP_LEFT says.
    expect(template).toMatch(
      new RegExp(`\\.lockup \\{[^}]*left: ${OG_LOCKUP_LEFT}px;`),
    );
    const room = OG_FRAME.left - OG_LOCKUP_LEFT - OG_LOCKUP_CLEARANCE;
    expect(() => assertLockupFits(room)).not.toThrow();
    expect(() => assertLockupFits(room + 1)).toThrow(/runs into the frame/);
    // The 2026-12-17 capture: 380 px at 56 px tall did not fit.
    expect(() => assertLockupFits(380)).toThrow();
    const og = fs.readFileSync(path.join(SCRIPTS, "og.ts"), "utf8");
    expect(og).toContain("assertLockupFits(lockupMeta.width!)");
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

describe("every public page names the social image (RD-D-112)", () => {
  it("SOCIAL_IMAGE is the served file at its real size", () => {
    expect(SOCIAL_IMAGE).toEqual({
      // Absolute on the canonical origin: never resolved against a
      // metadataBase that may be localhost.
      url: `${PUBLIC_SITE_ORIGIN}/opengraph-image.png`,
      width: 1200,
      height: 630,
      alt: "GainPeak's Today screen from a demo account, beside the GainPeak logo.",
    });
    expect(PUBLIC_SITE_ORIGIN).toMatch(/^https:\/\/[^/]+$/);
    expect(SOCIAL_IMAGE.url).not.toMatch(/localhost/);
    expect(fs.existsSync(path.join(APP, "opengraph-image.png"))).toBe(true);
  });

  it("the root layout's metadataBase is the canonical origin, never localhost (GAIN-373)", () => {
    const layout = fs.readFileSync(path.join(APP, "layout.tsx"), "utf8");
    expect(layout).toContain("metadataBase: new URL(PUBLIC_SITE_ORIGIN)");
    expect(layout).toContain(
      'import { PUBLIC_SITE_ORIGIN } from "@overload/shared/site/origin";',
    );
    expect(layout).not.toMatch(/NEXT_PUBLIC_SITE_URL|localhost/);
  });

  it("publicPageMetadata puts it in openGraph with its alt text", () => {
    const metadata = publicPageMetadata({
      path: "/pricing",
      title: "Pricing",
      description: "Free and Pro.",
    });
    expect(metadata.openGraph?.images).toEqual([
      {
        url: `${PUBLIC_SITE_ORIGIN}/opengraph-image.png`,
        width: 1200,
        height: 630,
        alt: SOCIAL_IMAGE.alt,
      },
    ]);
    // The rest of the page's own card is unchanged.
    expect(metadata.openGraph).toMatchObject({
      title: "Pricing",
      description: "Free and Pro.",
      url: canonicalUrl("/pricing"),
      siteName: "GainPeak",
      type: "website",
    });
  });

  it("every public page's metadata goes through publicPageMetadata", () => {
    const marketing = path.join(APP, "(marketing)");
    const pages: string[] = [];
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.name === "page.tsx") pages.push(p);
      }
    };
    walk(marketing);
    expect(pages.length).toBeGreaterThanOrEqual(5);
    for (const page of pages) {
      const src = fs.readFileSync(page, "utf8");
      if (!/export (const metadata|async function generateMetadata)/.test(src))
        continue;
      expect([
        path.relative(WEB, page),
        src.includes("publicPageMetadata"),
      ]).toEqual([path.relative(WEB, page), true]);
      expect(src).not.toMatch(/openGraph\s*:/);
    }
  });
});
