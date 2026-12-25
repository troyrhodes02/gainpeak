import fs from "node:fs";
import path from "node:path";

/**
 * GainPeak E1 review: `primary` (#2563eb) is a fill. As a text or line-icon
 * color it is 3.37:1 on the dark card, so blue text and blue glyphs use
 * `primaryText` (the `accentText` token; `<Text tone="primary">` already
 * does). The web holds the same rule for `text-primary`
 * (apps/web/tests/unit/web-accessibility-guards.test.ts).
 *
 * The guard: no `color` prop or style property in src takes
 * `colors.primary`. Fills, borders, strokes of drawn shapes, the selection
 * caret and the tab badge are not `color` and stay on primary.
 */
const SRC = path.join(__dirname, "..", "src");

function files(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return files(p);
    return /\.tsx?$/.test(e.name) ? [p] : [];
  });
}

/** The one listed exception, with its reason. */
const ALLOWED: Record<string, string> = {
  // A filled star: the glyph is solid primary, a fill like the web's
  // `fill-primary` star, and carries no text.
  [path.join("library", "FavoriteStar.tsx")]: "star.fill",
};

/** `color={…colors.primary…}` or `color: …colors.primary…`, not primaryText etc. */
const PRIMARY_COLOR =
  /(?<![\w-])color(?:=\{|:)[^}\n,;]*\bcolors\.primary(?![\w])/g;

describe("blue text and glyphs are primaryText, never primary (E1 review)", () => {
  it("no color prop or style takes colors.primary", () => {
    const offenders: string[] = [];
    for (const f of files(SRC)) {
      const rel = path.relative(SRC, f);
      const hits = fs.readFileSync(f, "utf8").match(PRIMARY_COLOR) ?? [];
      if (!hits.length) continue;
      if (ALLOWED[rel]) {
        expect(fs.readFileSync(f, "utf8")).toContain(ALLOWED[rel]);
        continue;
      }
      offenders.push(`${rel}: ${hits.join(" | ")}`);
    }
    expect(offenders).toEqual([]);
  });

  it("the rule catches what it should", () => {
    const hits = (s: string) => s.match(PRIMARY_COLOR) ?? [];
    expect(hits("color={colors.primary}")).toHaveLength(1);
    expect(hits("color: colors.primary,")).toHaveLength(1);
    expect(hits("color={on ? colors.primary : colors.muted}")).toHaveLength(1);
    expect(hits("color={colors.primaryText}")).toHaveLength(0);
    expect(hits("backgroundColor: colors.primary,")).toHaveLength(0);
    expect(hits("borderColor: colors.primary,")).toHaveLength(0);
    expect(hits("selectionColor={colors.primary}")).toHaveLength(0);
  });

  it("Text's primary tone is primaryText", () => {
    const text = fs.readFileSync(path.join(SRC, "ui", "Text.tsx"), "utf8");
    expect(text).toMatch(/primary: colors\.primaryText/);
  });
});
