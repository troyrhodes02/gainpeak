import fs from "node:fs";
import path from "node:path";
import {
  readableStrings,
  type ReadableString,
} from "../support/readable-strings";

/**
 * Weight Units' unit-word guard (A4c spec §14.10; GainPeak E8c-1, RD-E-106).
 * Once a lifter can read weights in kilograms, a unit word written into a
 * screen ("lb", "pounds", "kg") is wrong for half of them. Every unit a
 * lifter reads in the web app, the iPhone app or the shared code comes from the shared
 * formatters (`packages/shared/src/units/format.ts`: `unitLabel`,
 * `formatWeightWithUnit`, `unitSpoken`, `unitSpokenName`, …), so this reads
 * every readable string with the TypeScript parser and fails on a unit word
 * anywhere else.
 *
 * What counts: JSX text and a JSX attribute's string with a unit word, and
 * any other string or template part with one, except a plain literal that
 * is exactly the unit's value ("lb", "kg": a `WeightUnit` in code, never
 * prose). Exactly: " lb" with a space is prose, and so is a bare "lb" put
 * straight into JSX (`{"lb"}`) or concatenated (`x + "lb"`). The iPhone
 * (`apps/mobile/src`) joined in its own slice (A4c S5, GainPeak E8c-2).
 *
 * The allow-list, and why each entry is allowed:
 *   - `packages/shared/src/units/`: the formatters own the words.
 *   - `packages/shared/src/logging/weight.ts`: the validation messages name
 *     each unit's limit ("Enter a weight of 4,535.92 kg or less.", spec §12).
 *   - `packages/shared/src/help/articles/logging.ts` and `progress.ts`:
 *     the articles that explain units name both of them in words ("pounds
 *     or kilograms", A4c S6, E8c-2), and `help/values.ts` holds each unit's
 *     constants and search patterns.
 *   - `packages/shared/src/release-notes/entries.ts`: the What's New entry
 *     that announces kilograms names the units (E8c-2).
 *   - `packages/shared/src/progression/spotlight.ts`: the Spotlight's
 *     server sentence speaks its unit in words (E8b, one place).
 *   - `apps/web/src/lib/import/`: plan import reads the units a lifter
 *     wrote in their plan; its words describe input, not a display.
 *   - `apps/web/src/lib/marketing/`: the landing screenshots' alt text
 *     describes a demo account's screens as captured, in pounds.
 *   - `apps/web/src/app/design-system/`: the internal component gallery's
 *     fixed fixtures.
 */

const MONOREPO = path.resolve(__dirname, "../../../..");
const ROOTS = ["apps/web/src", "apps/mobile/src", "packages/shared/src"];

const ALLOWED_PREFIXES = [
  "packages/shared/src/units/",
  "packages/shared/src/logging/weight.ts",
  "packages/shared/src/help/articles/logging.ts",
  "packages/shared/src/help/articles/progress.ts",
  "packages/shared/src/help/values.ts",
  "packages/shared/src/release-notes/entries.ts",
  "packages/shared/src/progression/spotlight.ts",
  "apps/web/src/lib/import/",
  "apps/web/src/lib/marketing/",
  "apps/web/src/app/design-system/",
] as const;

const UNIT_WORD = /(^|[^A-Za-z_])(lbs?|pounds?|kgs?|kilograms?)(?![A-Za-z_])/i;
const UNIT_VALUE = new Set(["lb", "kg"]);

/** Whether one readable string writes a unit word into what a lifter reads. */
export function writesUnitWord(s: Pick<ReadableString, "text" | "kind">) {
  if (!UNIT_WORD.test(s.text)) return false;
  if (s.kind !== "literal") return true;
  return !UNIT_VALUE.has(s.text);
}

export type UnitFinding = { file: string; line: number; text: string };

export function findUnitWords(file: string, source: string): UnitFinding[] {
  if (!UNIT_WORD.test(source)) return [];
  return readableStrings(file, source)
    .filter(writesUnitWord)
    .map((s) => ({ file, line: s.line, text: s.text.trim() }));
}

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== "node_modules") sourceFiles(p, out);
    } else if (
      /\.(ts|tsx)$/.test(e.name) &&
      !/\.test\.tsx?$/.test(e.name) &&
      !e.name.endsWith(".d.ts")
    ) {
      out.push(p);
    }
  }
  return out;
}

const FILES = ROOTS.flatMap((r) => sourceFiles(path.join(MONOREPO, r)));
const rel = (p: string) => path.relative(MONOREPO, p).split(path.sep).join("/");

describe("the unit-word guard finds a written unit (probe)", () => {
  it("fails on JSX text, a JSX attribute, a sentence and a template", () => {
    const probe = [
      "export function A() { return <span>lb</span>; }",
      'export function B() { return <Tile unit="lb" />; }',
      'export const c = "Target weight in pounds";',
      "export const d = `${w} lb × ${r}`;",
      'export const e = "Use 102.5 kg";',
      "export function F() { return <p>Weight (lbs)</p>; }",
      'export const g = " lb";',
      'export const h = x + " lb";',
      'export function I() { return <span>{"lb"}</span>; }',
      'export const j = w + "kg";',
    ].join("\n");
    expect(findUnitWords("probe.tsx", probe).map((f) => f.line)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
  });

  it("ignores a unit value in code, comments, identifiers and module paths", () => {
    const probe = [
      "// 225 lb in a comment is not copy",
      'export const u: WeightUnit = "lb";',
      'export const k = unit === "kg" ? 1 : 2;',
      "export const weightLbs = 1;",
      'import { unitLabel } from "@overload/shared/units/format";',
      'export const label = "Pounds-free"; // a unit word in prose still counts',
    ].join("\n");
    expect(findUnitWords("probe.ts", probe).map((f) => f.line)).toEqual([6]);
  });
});

describe("no written unit word in the web, iPhone or shared code (A4c §14.10)", () => {
  it("reads the web, iPhone and shared files it should", () => {
    const names = FILES.map(rel);
    for (const f of [
      "apps/web/src/components/logging/exercise-card.tsx",
      "apps/web/src/components/logging/edit-set-dialog.tsx",
      "apps/web/src/components/history/workout-editor.tsx",
      "apps/web/src/components/goals/goal-target-form.tsx",
      "apps/web/src/components/exercises/history/exercise-records.tsx",
      "apps/mobile/src/workout/ExerciseCard.tsx",
      "apps/mobile/src/workout/EditSetScreen.tsx",
      "apps/mobile/src/goals/NewGoalScreen.tsx",
      "apps/mobile/src/exercise-history/history-model.ts",
      "apps/mobile/src/account/UnitsScreen.tsx",
      "packages/shared/src/logging/set-entry.ts",
      "packages/shared/src/cards/content.ts",
      "packages/shared/src/goals/goal-card.ts",
    ]) {
      expect(names).toContain(f);
    }
  });

  it("every unit a lifter reads comes from the shared formatters", () => {
    const findings: UnitFinding[] = [];
    for (const file of FILES) {
      const name = rel(file);
      if (ALLOWED_PREFIXES.some((p) => name.startsWith(p))) continue;
      findings.push(...findUnitWords(name, fs.readFileSync(file, "utf8")));
    }
    expect(findings).toEqual([]);
  });
});
