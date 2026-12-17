import fs from "node:fs";
import path from "node:path";
import { colors } from "@overload/shared/design/tokens";
import { contrastRatio } from "@overload/shared/design/contrast";
import { WEB_SRC, walkTs } from "../support/code-roots";

/**
 * Overload 2.0 A6 PR 5, web accessibility (spec §10.1, §15 "Keyboard" guard
 * tests; RD-A6-19 to RD-A6-22, RD-A6-25). Static guards over the web source,
 * so the fixes cannot quietly come undone:
 *
 * - keyboard focus is one global outline (globals.css). No file under
 *   `src` may switch it off (`outline-none`, `outline-hidden`, `outline-0`,
 *   `outline-transparent`, or an inline `outline: none` / `outline: 0`)
 *   unless it is listed below with its reason, and none may draw a
 *   box-shadow focus ring, which forced-colors mode removes;
 * - the focus outline holds 3:1 where it lands: menu items draw it on the
 *   popover, and an inset outline never sits on the accent hover fill;
 * - every overlay primitive and the skeleton honour Reduce Motion;
 * - no hand-rolled `backdrop-blur`: translucent bars use the `glass`
 *   utility, which falls back to `glassSolid` under Reduce Transparency;
 * - small controls keep a 44 px hit area.
 */
const rel = (f: string) => path.relative(WEB_SRC, f).replace(/\\/g, "/");
/** Every .ts and .tsx file under `apps/web/src`. */
const SRC_FILES = walkTs(WEB_SRC);
const UI_FILES = [
  ...walkTs(path.join(WEB_SRC, "components")),
  ...walkTs(path.join(WEB_SRC, "app")),
].filter((f) => f.endsWith(".tsx"));
const read = (f: string) => fs.readFileSync(f, "utf8");
const css = read(path.join(WEB_SRC, "app", "globals.css"));

/** Class tokens anywhere in a file (a variant prefix is part of the token). */
function tokens(src: string, re: RegExp): string[] {
  return [...src.matchAll(re)].map((m) => m[0]);
}

/**
 * Every way a file can switch the focus outline off: the Tailwind utilities
 * (`outline-none`, `outline-hidden`, `outline-0`, `outline-transparent`, with
 * any variant prefix, since a prefix ends in `:`), and an inline or
 * arbitrary-property `outline: none` / `outline: 0` (or its `-style` /
 * `-width` longhand).
 */
const OUTLINE_OFF = [
  /(?<![\w-])!?outline-(?:none|hidden|0|transparent)!?(?![\w-])/g,
  /(?<![\w-])outline(?:-style|-width|Style|Width)?\s*:\s*["'`]?\s*(?:none|0(?:px)?)(?![\w.%-])/g,
];

/**
 * The only places the outline stays off, each with the reason its focus is
 * shown some other way or never needs showing. Counts are exact, so a new
 * use is a deliberate edit here.
 */
const OUTLINE_NONE_ALLOWED: Record<string, { count: number; reason: string }> =
  {
    "components/shell/app-shell.tsx": {
      count: 1,
      reason:
        "main#main: the skip link's target, focusable only while the link has moved focus there (spec §10.1 item 1; RD-A6-104)",
    },
    "app/(marketing)/layout.tsx": {
      count: 1,
      reason: "main#main on the public frame: the skip link's target",
    },
    "app/design-system/page.tsx": {
      count: 1,
      reason: "main#main on the gallery: the skip link's target",
    },
    "components/marketing/concepts/concept-frame.tsx": {
      count: 1,
      reason:
        "main#main on the landing concept previews (O2-F F2): the skip link's target",
    },
    "components/ui/dialog.tsx": {
      count: 1,
      reason:
        "the dialog panel: Radix focuses it by script only when it holds no control",
    },
    "components/ui/popover.tsx": {
      count: 1,
      reason:
        "the popover panel (outline-hidden): Radix focuses it by script when it opens, and its own controls show the outline",
    },
    "components/tour/tour-overlay.tsx": {
      count: 1,
      reason: "the coach-mark panel: focused by script to read the step",
    },
    "components/help/help-sheet.tsx": {
      count: 2,
      reason:
        "the sheet panel and its title: focus targets set by script (tabIndex −1)",
    },
    "components/today/today-header.tsx": {
      count: 1,
      reason:
        "Today's h1: where focus lands by script when a card above closes (tabIndex −1)",
    },
    "components/logging/exercise-card.tsx": {
      count: 1,
      reason: "the card title (tabIndex −1, focused by script)",
    },
    "components/workout/set-editor-row.tsx": {
      count: 1,
      reason:
        "the set editor's weight and reps (one shared input class, moved from the exercise card in E8c-1): their number box draws a 1.5 px full-strength ring border on focus, and the outline in forced colors (UX-02, RD-E-40; RD-A6-101)",
    },
    "components/history/logged-exercise-list.tsx": {
      count: 1,
      reason:
        "the search field, whose label draws the outline (has-[:focus-visible]:outline-2)",
    },
    "components/exercises/history/session-history-list.tsx": {
      count: 1,
      reason:
        "the Sessions heading: focused by script after a page change (tabIndex −1)",
    },
    "components/history/workout-archive.tsx": {
      count: 1,
      reason:
        "the All workouts heading: focused by script after a page or filter change (tabIndex −1)",
    },
    // GainPeak 2.0 E5b (RD-E-76): each paged list's heading takes focus by
    // script after a page change, as All workouts does.
    "app/(app)/plan/page.tsx": {
      count: 1,
      reason:
        "the Plan Library heading: focused by script after a page change (tabIndex −1)",
    },
    "app/(app)/plan/clone/page.tsx": {
      count: 1,
      reason:
        "the Clone a mesocycle heading: focused by script after a page change (tabIndex −1)",
    },
    "app/(app)/goals/history/page.tsx": {
      count: 1,
      reason:
        "the Goal history heading: focused by script after a page change (tabIndex −1)",
    },
    "components/sharing/shared-workouts-section.tsx": {
      count: 1,
      reason:
        "the Shared links heading: focused by script after a page change (tabIndex −1)",
    },
    "components/help/tour-cards.tsx": {
      count: 1,
      reason:
        "the guided-tours heading: a scroll and focus target (tabIndex −1)",
    },
    "app/forgot-password/forgot-form.tsx": {
      count: 1,
      reason: "the sent heading: focused by script after submit (tabIndex −1)",
    },
    "components/send-feedback/send-feedback-form.tsx": {
      count: 1,
      reason: "the sent heading: focused by script after submit (tabIndex −1)",
    },
  };

/**
 * A box-shadow focus ring: `ring-*` or `ring-offset-*` under any focus
 * variant, including `group-` and `peer-` focus variants (named or not),
 * `has-[:focus…]` and arbitrary `[&:focus…]` selectors.
 */
const FOCUS_RING =
  /(?<![\w-])(?:(?:group|peer)-(?:focus|focus-visible|focus-within)(?:\/[\w-]+)?|focus|focus-visible|focus-within|has-\[:focus(?:-visible|-within)?\]|\[&:focus(?:-visible|-within)?\]|\[&:has\(:focus(?:-visible)?\)\]):(?:[\w-]+:)*(?:ring|ring-offset)(?:-[\w/[\].]+)?(?![\w-])/g;

describe("web focus (A6 §10.1 item 2)", () => {
  it("globals.css draws one 2 px ring outline at a 2 px offset, Highlight in forced colors", () => {
    expect(css).toMatch(
      /:focus-visible\s*\{\s*outline:\s*2px solid var\(--ring\);\s*outline-offset:\s*2px;\s*\}/,
    );
    expect(css).toMatch(
      /@media \(forced-colors: active\)\s*\{\s*:focus-visible\s*\{\s*outline-color:\s*Highlight;/,
    );
    // The half-opacity outline color on every element is gone.
    expect(css).not.toMatch(/outline-ring\/50/);
  });

  it.each([
    ["outline-none", 1],
    ["focus-visible:outline-none", 1],
    ["[&:focus-visible]:outline-hidden", 1],
    ["outline-0", 1],
    ["focus:outline-transparent", 1],
    ["!outline-none", 1],
    ['style={{ outline: "none" }}', 1],
    ["style={{ outline: 0 }}", 1],
    ["[outline:none]", 1],
    ["outline: none;", 1],
    ["outline-offset-0 outline-2 outline-ring -outline-offset-2", 0],
    ["outline-[Highlight] has-[:focus-visible]:outline-2", 0],
  ])("the outline-off matcher reads %s as %i", (src, n) => {
    expect(OUTLINE_OFF.flatMap((re) => tokens(src, re))).toHaveLength(n);
  });

  it("no file under src switches the outline off, except the listed focus targets and wrapped fields", () => {
    const found: Record<string, number> = {};
    for (const f of SRC_FILES) {
      const src = read(f);
      const n = OUTLINE_OFF.flatMap((re) => tokens(src, re)).length;
      if (n > 0) found[rel(f)] = n;
    }
    const allowed = Object.fromEntries(
      Object.entries(OUTLINE_NONE_ALLOWED).map(([f, v]) => [f, v.count]),
    );
    expect(found).toEqual(allowed);
    for (const v of Object.values(OUTLINE_NONE_ALLOWED)) {
      expect(v.reason.length).toBeGreaterThan(20);
    }
  });

  it("the search field's label carries the outline", () => {
    expect(
      read(path.join(WEB_SRC, "components/history/logged-exercise-list.tsx")),
    ).toMatch(
      /has-\[:focus-visible\]:outline-2 has-\[:focus-visible\]:outline-offset-2 has-\[:focus-visible\]:outline-ring/,
    );
  });

  // UX-02 (RD-E-40; GainPeak design.md §3.6, §6.4) replaces the A6
  // underline (RD-A6-101) with the r3a-workoutKb number box: the focus
  // indicator is a 1.5 px inset ring in the full-strength ring colour.
  it("the set editor's fields draw a 1.5 px inset ring on focus that moves nothing, and the outline in forced colors", () => {
    const card = read(
      path.join(WEB_SRC, "components/workout/set-editor-row.tsx"),
    );
    const frame = card.match(/const SET_FIELD_FRAME =\s*"([^"]+)";/)?.[1];
    expect(frame).toBeDefined();
    const cls = frame!.split(/\s+/);
    expect(cls).toEqual(
      expect.arrayContaining([
        "set-field",
        "forced-colors:has-[:focus-visible]:outline-2",
        "forced-colors:has-[:focus-visible]:outline-offset-2",
        "forced-colors:has-[:focus-visible]:outline-[Highlight]",
      ]),
    );
    // No outline box in normal colors: the inset ring is the indicator.
    expect(cls.filter((c) => /outline/.test(c))).toEqual(
      cls.filter((c) => c.startsWith("forced-colors:")),
    );
    // The box: one height and no border; focus adds only a 1.5 px inset ring
    // drawn as an inset shadow, which takes no layout, so focus shifts
    // nothing (a 1.5 px border is floored to 1 px by Chromium, measured on
    // the E2 preview); the underline hides on focus. Never the primary or
    // accentEdge colour.
    const util = css.match(/@utility set-field \{([\s\S]*?)\n\}/)?.[1];
    expect(util).toBeDefined();
    expect(util).toMatch(/height: 62px;/);
    expect(util).toMatch(
      /&:focus-within \{\s*box-shadow: inset 0 0 0 1\.5px var\(--ring\);/,
    );
    expect(util).not.toMatch(
      /border(-width|-color|-style)?:|padding|accent-edge|--primary/,
    );
    expect(util).toMatch(/&:focus-within::after \{\s*display: none;/);
    // Both fields use it, and nothing else draws their frame.
    expect(card.match(/<label className=\{SET_FIELD_FRAME\}>/g)).toHaveLength(
      2,
    );
  });

  it.each([
    ["focus-visible:ring-2", 1],
    ["focus:ring-ring", 1],
    ["dark:focus-visible:ring-offset-2", 1],
    ["group-focus-visible:ring-2", 1],
    ["group-focus-visible/row:ring-ring", 1],
    ["peer-focus-visible:ring-2", 1],
    ["peer-focus:ring-1", 1],
    ["[&:focus-visible]:ring-2", 1],
    ["has-[:focus-visible]:ring-2", 1],
    ["ring-2 ring-ring ring-inset", 0],
    ["has-[:focus-visible]:outline-ring", 0],
  ])("the focus-ring matcher reads %s as %i", (src, n) => {
    expect(tokens(src, FOCUS_RING)).toHaveLength(n);
  });

  it("no box-shadow focus ring anywhere in src (lost in forced colors; half-opacity fails 3:1)", () => {
    const offenders: string[] = [];
    for (const f of SRC_FILES) {
      const hits = tokens(read(f), FOCUS_RING);
      if (/ring-ring\/50/.test(read(f))) hits.push("ring-ring/50");
      if (hits.length) offenders.push(`${rel(f)}: ${hits.join(" ")}`);
    }
    expect(offenders).toEqual([]);
  });

  it("the dialog close is focus-visible only, 44 px, at full strength and inset when focused", () => {
    const dialog = read(path.join(WEB_SRC, "components", "ui", "dialog.tsx"));
    const close = dialog.match(
      /data-slot="dialog-close"\s*className="([^"]+)"/,
    );
    expect(close?.[1]).toContain("size-11");
    expect(close?.[1]).not.toMatch(/(^|\s)focus:/);
    // Inside its own box, so a scrolling dialog cannot clip it (RD-A6-103),
    // and not faded to 70% with the icon (2.44:1 in dark).
    expect(close?.[1]).toContain("focus-visible:-outline-offset-2");
    expect(close?.[1]).toContain("focus-visible:opacity-100");
  });
});

/**
 * Where the outline lands, measured (RD-A6-94 as amended, RD-A6-101,
 * RD-A6-102). The global outline is `ring` at a 2 px offset; an inset
 * outline (`-outline-offset-2`) draws on the element's own fill instead.
 */
describe("focus outline contrast (A6; WCAG 2.4.13's 3:1)", () => {
  const ratio = (
    scheme: "light" | "dark",
    fg: keyof (typeof colors)["light"],
    bg: keyof (typeof colors)["light"],
    over?: keyof (typeof colors)["light"],
  ) =>
    contrastRatio(
      colors[scheme][fg],
      colors[scheme][bg],
      over ? colors[scheme][over] : undefined,
    );

  it.each(["light", "dark"] as const)(
    "%s: a menu or select item's offset outline lands on the popover (4.32:1 dark, 3.68:1 light)",
    (scheme) => {
      expect(ratio(scheme, "ring", "popover")).toBeGreaterThanOrEqual(3);
    },
  );

  // GainPeak 2.0 E1 (design.md §4.5): with the GainPeak ring (brand blue) the
  // accent hover fill now holds an outline in both themes. The no-inset-outline
  // guard below still refuses one there: it stays stricter than it must.
  it("the accent hover fill holds an outline in dark (3.86:1) and light (3.20:1)", () => {
    expect(ratio("dark", "ring", "accent")).toBeGreaterThanOrEqual(3);
    expect(ratio("dark", "ring", "accent")).toBeCloseTo(3.86, 2);
    expect(ratio("light", "ring", "accent")).toBeGreaterThanOrEqual(3);
    expect(ratio("light", "ring", "accent")).toBeCloseTo(3.2, 2);
    expect(ratio("dark", "ring", "popover")).toBeCloseTo(4.32, 2);
    expect(ratio("light", "ring", "popover")).toBeCloseTo(3.68, 2);
  });

  it.each(["light", "dark"] as const)(
    "%s: an inset row's hover and focused-selected fill (surfaceRaised) holds the outline",
    (scheme) => {
      expect(ratio(scheme, "ring", "surfaceRaised")).toBeGreaterThanOrEqual(3);
    },
  );

  it("a selected row's accent wash holds it at a card's top (3.86:1 dark, 3.36:1 light)", () => {
    expect(
      ratio("dark", "ring", "accentSoft", "surfaceTop"),
    ).toBeGreaterThanOrEqual(3);
    expect(
      ratio("light", "ring", "accentSoft", "surfaceTop"),
    ).toBeGreaterThanOrEqual(3);
  });

  // UX-02: the focused number box fills `surface` in dark and
  // `surfaceRaised` in light; its ring border holds 3:1 on that fill (A6).
  it.each([
    ["dark", "surface", 4.73],
    ["light", "surfaceRaised", 3.44],
  ] as const)(
    "%s: the set editor's focused ring border holds 3:1 on the box's fill (%s, %s:1)",
    (scheme, fill, expected) => {
      expect(ratio(scheme, "ring", fill)).toBeGreaterThanOrEqual(3);
      expect(ratio(scheme, "ring", fill)).toBeCloseTo(expected, 2);
    },
  );

  it("accentEdge would not: it stays the current set's edge, never the field's focus indicator", () => {
    expect(ratio("dark", "accentEdge", "surface")).toBeLessThan(3);
    expect(ratio("light", "accentEdge", "surfaceRaised")).toBeLessThan(3);
  });

  /** Every quoted class string in a file. */
  const classStrings = (src: string) =>
    [...src.matchAll(/"([^"\n]*)"/g)].map((m) => m[1]);
  const LOW_FILLS =
    /(?<![\w-])(?:[\w-]+:)*bg-(?:accent|surface-inset|surface-strong|accent-soft)(?![\w-])/;

  it("no inset outline shares a class string with a fill it cannot hold 3:1 on", () => {
    const offenders: string[] = [];
    for (const f of SRC_FILES) {
      for (const cls of classStrings(read(f))) {
        if (!/-outline-offset-/.test(cls)) continue;
        const low = cls.split(/\s+/).filter((c) => LOW_FILLS.test(c));
        if (low.length) offenders.push(`${rel(f)}: ${low.join(" ")}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("menu and select items draw the outline at its normal offset, inside the panel's 4 px padding", () => {
    for (const [f, pad] of [
      ["dropdown-menu.tsx", /bg-popover p-1/],
      ["select.tsx", /"p-1"/],
    ] as const) {
      const src = read(path.join(WEB_SRC, "components", "ui", f));
      const items = classStrings(src).filter((c) =>
        c.includes("focus:bg-accent"),
      );
      expect(items).toHaveLength(1);
      expect(items[0]).not.toMatch(/outline/);
      expect(src).toMatch(pad);
    }
  });

  it("Today's week strip marks a selected day with the full-strength ring, as the calendar (RD-E-28, RD-E-122)", () => {
    const strip = read(
      path.join(WEB_SRC, "components/logging/this-week-strip.tsx"),
    );
    expect(strip).toContain(
      '"bg-accent-soft ring-[1.5px] ring-ring ring-inset hover:bg-accent-soft md:bg-accent-soft md:ring-[1.5px] md:ring-ring"',
    );
    expect(strip).not.toMatch(/ring-accent-edge/);
    for (const scheme of ["light", "dark"] as const) {
      expect(
        ratio(scheme, "ring", "accentSoft", "surface"),
      ).toBeGreaterThanOrEqual(3);
      expect(ratio(scheme, "accentEdge", "accentSoft", "surface")).toBeLessThan(
        3,
      );
    }
  });

  it("a selected Row takes the hover fill when focused", () => {
    const list = read(
      path.join(WEB_SRC, "components/layered/grouped-list.tsx"),
    );
    expect(list).toMatch(
      /"bg-accent-soft ring-1 ring-accent-edge ring-inset focus-visible:bg-surface-raised"/,
    );
    expect(list).toMatch(
      /"lg:bg-accent-soft lg:ring-1 lg:ring-accent-edge lg:ring-inset lg:focus-visible:bg-surface-raised"/,
    );
  });
});

describe("web targets (A6 §10.1 item 5; RD-A6-25)", () => {
  const ui = (f: string) => read(path.join(WEB_SRC, "components", "ui", f));

  it("Button sm keeps its 36 px look inside a 44 px hit area", () => {
    const button = ui("button.tsx");
    expect(button).toMatch(
      /const HIT_AREA_44 = "relative after:absolute after:-inset-1 after:content-\[''\]";/,
    );
    expect(button).toMatch(/sm: "h-9 px-3\.5 text-sm " \+ HIT_AREA_44,/);
  });

  it("no dialog button drops to 36 px from sm up", () => {
    const offenders = UI_FILES.filter((f) => /\bsm:h-9\b/.test(read(f))).map(
      rel,
    );
    expect(offenders).toEqual([]);
  });

  it("sidebar sub-links and help chips are 44 tall; segmented options take the 44 row", () => {
    expect(
      read(path.join(WEB_SRC, "components/shell/app-nav.tsx")),
    ).not.toMatch(/min-h-9/);
    expect(
      read(path.join(WEB_SRC, "components/help/help-search.tsx")),
    ).not.toMatch(/min-h-10/);
    const rowHit =
      "before:absolute before:inset-x-0 before:-inset-y-1 before:content-['']";
    for (const f of [
      "components/layered/segmented-control.tsx",
      "components/settings/appearance-setting.tsx",
      "app/(app)/shared/page.tsx",
    ]) {
      expect(read(path.join(WEB_SRC, f))).toContain(rowHit);
    }
  });
});

describe("web Reduce Motion (A6 §10.1 item 7; RD-A6-21)", () => {
  const OVERLAYS = [
    "dialog.tsx",
    "sheet.tsx",
    "alert-dialog.tsx",
    "popover.tsx",
    "dropdown-menu.tsx",
    "select.tsx",
  ];

  it.each(OVERLAYS)(
    "%s: every animated part stops under Reduce Motion, over its data-state animation",
    (f) => {
      const src = read(path.join(WEB_SRC, "components", "ui", f));
      const animated = [...src.matchAll(/"([^"]*animate-in[^"]*)"/g)].map(
        (m) => m[1],
      );
      expect(animated.length).toBeGreaterThan(0);
      for (const cls of animated) {
        // `!`: the open/closed animation classes carry an attribute selector,
        // which outranks a plain motion-reduce class.
        expect(cls).toContain("motion-reduce:animate-none!");
      }
    },
  );

  it("every data-state animation in src stops under Reduce Motion (the help sheet too)", () => {
    const offenders: string[] = [];
    for (const f of SRC_FILES) {
      for (const m of read(f).matchAll(
        /"([^"\n]*data-\[state=open\]:animate-in[^"\n]*)"/g,
      )) {
        if (!m[1].includes("motion-reduce:animate-none!"))
          offenders.push(rel(f));
      }
    }
    expect(offenders).toEqual([]);
    expect(
      read(path.join(WEB_SRC, "components/help/help-sheet.tsx")).match(
        /motion-reduce:animate-none!/g,
      ),
    ).toHaveLength(2);
  });

  it("the coach-mark panel stops its fade the same way", () => {
    expect(
      read(path.join(WEB_SRC, "components/tour/tour-overlay.tsx")),
    ).toContain("motion-reduce:animate-none!");
  });

  it("the skeleton is static", () => {
    expect(read(path.join(WEB_SRC, "components/ui/skeleton.tsx"))).toMatch(
      /animate-pulse[^"]*motion-reduce:animate-none/,
    );
  });

  it("the workout's position dots stop; card paging keeps its shipped no-slide behaviour", () => {
    const runner = read(
      path.join(WEB_SRC, "components/logging/workout-runner.tsx"),
    );
    expect(runner).toContain(
      '"h-1.5 rounded-full transition-[width] motion-reduce:transition-none"',
    );
    expect(runner).toContain(
      "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200",
    );
    expect(runner).toMatch(
      /transition-transform duration-280 [^"]*motion-reduce:transition-none/,
    );
  });
});

describe("web Reduce Transparency (A6 §10.1 item 8; RD-A6-22)", () => {
  /**
   * No exemption: the landing's decorative product mock (`components/landing/`)
   * was retired by Overload 2.0 D (RD-D-10), which A6 left it to (RD-A6-22).
   */
  it("no backdrop-blur outside the glass utility", () => {
    const offenders = UI_FILES.filter((f) => /backdrop-blur/.test(read(f))).map(
      rel,
    );
    expect(offenders).toEqual([]);
    expect(fs.existsSync(path.join(WEB_SRC, "components/landing"))).toBe(false);
  });

  it("the glass utility falls back to glassSolid under Reduce Transparency", () => {
    expect(css).toMatch(
      /@utility glass \{[\s\S]*?@media \(prefers-reduced-transparency: reduce\) \{\s*background-color: var\(--glass-solid\);\s*backdrop-filter: none;/,
    );
  });

  it.each([
    ["app/(app)/exercises/page.tsx", "glass"],
    ["app/(app)/gyms/page.tsx", "glass"],
    ["components/plan/plan-bits.tsx", "max-md:glass"],
    ["components/plan/import/source-intake.tsx", "glass"],
    ["components/plan/import/import-flow.tsx", "md:glass"],
    ["components/history/workout-editor.tsx", "max-md:glass"],
    ["components/marketing/marketing-frame.tsx", "glass"],
  ])("%s: the bar is %s", (f, cls) => {
    const src = read(path.join(WEB_SRC, f));
    expect(src).toMatch(new RegExp(`["\\s]${cls.replace(":", "\\:")}[\\s"]`));
    expect(src).not.toMatch(/bg-(canvas|background)\/9\d/);
  });
});

describe("one main landmark (A6 §10.1 item 1)", () => {
  it("plan import's source step has no nested main", () => {
    expect(
      read(path.join(WEB_SRC, "components/plan/import/source-intake.tsx")),
    ).not.toMatch(/<main\b/);
  });

  it("the signed-in shell's main is the skip link's target", () => {
    const shell = read(path.join(WEB_SRC, "components/shell/app-shell.tsx"));
    expect(shell).toMatch(/<main\s+id=\{MAIN_ID\}/);
    // Not focusable all the time: the skip link adds tabindex −1 when it
    // moves focus there and removes it on blur (RD-A6-104).
    for (const f of [
      "components/shell/app-shell.tsx",
      "app/(marketing)/layout.tsx",
      "app/design-system/page.tsx",
    ]) {
      expect(read(path.join(WEB_SRC, f))).not.toMatch(/<main\b[^>]*tabIndex/);
    }
    const skip = read(path.join(WEB_SRC, "components/shell/skip-link.tsx"));
    expect(skip).toContain('main.setAttribute("tabindex", "-1")');
    expect(skip).toMatch(
      /addEventListener\("blur", \(\) => main\.removeAttribute\("tabindex"\)/,
    );
    expect(shell.indexOf("<SkipLink />")).toBeLessThan(
      shell.indexOf("<AppNav"),
    );
  });
});

describe("blue text is accentText, never primary (GainPeak E1 review)", () => {
  /**
   * `primary` (#2563eb) is a fill: white text on it reads 5.17:1, but as a
   * text color it is 3.37:1 on the dark card. Blue text (links, "Goal
   * reached", the selected admin nav item) uses the `accent-text`
   * utility, the AA text blue in each theme. `text-primary-foreground` (the
   * label on a primary fill) is a different token and stays.
   *
   * The rule: a class token `text-primary` (any variant prefix, with or
   * without an opacity) may only sit in a class string that also has
   * `fill-primary` — an icon filled with primary whose stroke matches its
   * fill (the radio dot, a favorited star), which carries no text.
   */
  const TEXT_PRIMARY = /(?<![\w-])(?:[\w[\]&-]+:)*text-primary(?![\w-])/g;
  /** Every single-line string literal in a file: "…", '…' or `…`. */
  const strings = (src: string) =>
    [...src.matchAll(/(["'`])((?:(?!\1)[^\n\\]|\\.)*)\1/g)].map((m) => m[2]);

  it("text-primary only colors a primary-filled icon", () => {
    const offenders: string[] = [];
    for (const f of SRC_FILES) {
      const src = read(f);
      const all = tokens(src, TEXT_PRIMARY).length;
      if (!all) continue;
      for (const s of strings(src)) {
        if (!tokens(s, TEXT_PRIMARY).length) continue;
        if (!/(?<![\w-])fill-primary(?![\w-])/.test(s))
          offenders.push(`${rel(f)}: ${s.trim()}`);
      }
      // A use outside any one-line string (a multi-line template, a CSS
      // @apply) is not checked above, so it fails too.
      const inStrings = strings(src).reduce(
        (n, s) => n + tokens(s, TEXT_PRIMARY).length,
        0,
      );
      if (inStrings !== all) offenders.push(`${rel(f)}: unparsed text-primary`);
    }
    expect(offenders).toEqual([]);
  });

  it("the rule catches what it should and allows the label token", () => {
    const hits = (s: string) => tokens(s, TEXT_PRIMARY);
    expect(hits("text-sm text-primary underline")).toEqual(["text-primary"]);
    expect(hits("hover:text-primary")).toEqual(["hover:text-primary"]);
    expect(hits("text-primary/80")).toEqual(["text-primary"]);
    expect(hits("bg-primary text-primary-foreground")).toEqual([]);
    expect(
      hits("fill-primary border-primary ring-primary bg-primary/10"),
    ).toEqual([]);
  });

  it("no CSS colors text with primary either", () => {
    expect(css).not.toMatch(/@apply[^;]*(?<![\w-])text-primary(?![\w-])/);
  });

  it("why: primary is 3.37:1 as text on the dark card; accentText reads AA on every surface", () => {
    expect(contrastRatio(colors.dark.primary, colors.dark.card)).toBeLessThan(
      4.5,
    );
    for (const t of ["dark", "light"] as const) {
      const c = colors[t];
      for (const bg of [c.background, c.card, c.surfaceRaised, c.popover])
        expect(contrastRatio(c.accentText, bg)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
