import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { RELEASE_NOTES } from "@overload/shared/release-notes/entries";
import { INVITATION_COPY } from "@overload/shared/help/invitation";
import { HELP_ARTICLES, visibleTexts } from "@overload/shared/help/catalog";
import { TOUR_CONTENT } from "@overload/shared/tour/content";
import { TOURS } from "@overload/shared/tour/tours";

/**
 * GainPeak 2.0's copy guard (O2-E E4; RD-E-1, RD-E-50, RD-E-60). The product
 * a lifter reads about is GainPeak. Every string a lifter can read in the
 * web app, the iPhone app and the shared content (help, tours, What's New,
 * the invitation, marketing, metadata, the manifest, errors, empty states,
 * support and billing copy, cards, admin titles) is a string literal, a
 * template literal or JSX text in `apps/web/src`, `apps/mobile/src` or
 * `packages/shared/src`, so this reads every one of them with the
 * TypeScript parser (comments, identifiers and module paths are not text
 * anyone reads, and internal names keep Overload, RD-E-60) and fails on the
 * word "Overload" outside the allow-list below.
 *
 * The allow-list, and why each entry is allowed:
 *   - Identifiers that only look like words (RD-E-60): the
 *     `X-Overload-App-Version` header (installed builds send it), the
 *     `OverloadGeist` card font family, the `OverloadCardVideo` native
 *     module, and the `OverloadApp` user-agent token of the iPhone shell.
 *   - The former name where it is the point: "GainPeak (formerly Overload)"
 *     at the privacy policy's first mention (RD-E-50, OQ-E-2), and
 *     "Overload is now GainPeak" in the 2.0 news (the What's New entry and
 *     the "What's new in GainPeak 2.0" help article).
 *   - What's New history (RD-E-50): the entries listed in
 *     HISTORICAL_RELEASE_NOTES keep their original words. A new entry may
 *     not say Overload, except the rename phrase above.
 *   - Lower-case "overload" is not the product's name in prose: storage
 *     keys, the domain and the support address (`support@overloadtraining.app`,
 *     deferred by OQ-E-4), help search phrasings in the old words (search
 *     data, never shown), and article ids kept stable for deep links.
 */

const MONOREPO = path.resolve(__dirname, "../../../..");
const ROOTS = ["apps/web/src", "apps/mobile/src", "packages/shared/src"];

/** The What's New entries that keep the old name: dated history (RD-E-50). */
const HISTORICAL_RELEASE_NOTES = [
  "2026-11-30-overload-on-iphone",
  "2026-11-11-single-rep-targets-and-wider-swaps",
  "2026-11-04-public-changelog",
  "2026-10-22-send-feedback",
  "2026-10-21-clearer-progression-calls",
  "2026-10-21-reps-in-reserve",
] as const;

/** The release notes are checked as data (below), entry by entry. */
const RELEASE_NOTES_FILE = "packages/shared/src/release-notes/entries.ts";

/** What may stand next to "Overload" in a string a lifter reads. */
const ALLOWED: readonly RegExp[] = [
  /\bX-Overload-[A-Za-z-]+/g,
  /\bOverload(?:Geist|CardVideo|App)\b/g,
  // Environment variable names (RD-E-60): `OVERLOAD_SIGNUP_MODE`,
  // `EXPO_PUBLIC_OVERLOAD_ENV` and the rest, named in operator messages.
  /\b(?:[A-Z0-9]+_)*OVERLOAD_[A-Z0-9_]+\b/g,
  /GainPeak \(formerly Overload\)/g,
  /\bOverload is now GainPeak\b/g,
];

/** The text with every allowed use taken out; what is left must not say Overload. */
export function withoutAllowed(text: string): string {
  return ALLOWED.reduce((t, re) => t.replace(re, ""), text);
}

/**
 * Whether `text` names Overload once the allow-list is applied: the word in
 * any capitalisation ("Overload", "OVERLOAD", "OverLoad") except all
 * lower-case, which is how keys, ids, the domain and search phrasings spell
 * it and never how prose names the product (review of #535).
 */
export function namesOverload(text: string): boolean {
  return (withoutAllowed(text).match(/overload/gi) ?? []).some(
    (m) => m !== "overload",
  );
}

export type Finding = { file: string; line: number; text: string };

/** Every string literal, template part and JSX text in one file's source. */
export function readableStrings(
  file: string,
  source: string,
): { line: number; text: string }[] {
  const sf = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const out: { line: number; text: string }[] = [];
  const isModulePath = (node: ts.Node) => {
    const p = node.parent;
    return (
      ts.isImportDeclaration(p) ||
      ts.isExportDeclaration(p) ||
      ts.isExternalModuleReference(p) ||
      ts.isLiteralTypeNode(p) ||
      (ts.isCallExpression(p) &&
        ts.isIdentifier(p.expression) &&
        p.expression.text === "require")
    );
  };
  const visit = (node: ts.Node) => {
    let text: string | null = null;
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      if (!isModulePath(node)) text = node.text;
    } else if (
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node) ||
      ts.isJsxText(node)
    ) {
      text = node.text;
    }
    if (text !== null) {
      out.push({
        line: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1,
        text,
      });
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

/** The strings in `source` that still name Overload once the allow-list is applied. */
export function findOverload(file: string, source: string): Finding[] {
  if (!/overload/i.test(source)) return [];
  return readableStrings(file, source)
    .filter((s) => namesOverload(s.text))
    .map((s) => ({ file, line: s.line, text: s.text.trim() }));
}

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== "node_modules") sourceFiles(p, out);
    } else if (
      /\.(ts|tsx|txt)$/.test(e.name) &&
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

describe("the copy guard finds Overload where a lifter reads it (probe)", () => {
  it("fails on a string literal, a template, a JSX text and a metadata title", () => {
    const probe = [
      'export const a = "Welcome to Overload, Sam.";',
      "export const b = `Update ${'Overload'} now`;",
      "export const c = `Couldn't reach Overload: ${1}.`;",
      'export const metadata = { title: "Today · Overload" };',
      "export function P() { return <p>Opening Overload…</p>; }",
    ].join("\n");
    expect(findOverload("probe.tsx", probe).map((f) => f.line)).toEqual([
      1, 2, 3, 4, 5,
    ]);
  });

  it("fails on the name in any capitalisation but lower-case (review of #535)", () => {
    const probe = [
      'export const a = "WELCOME TO OVERLOAD";',
      'export const b = "Powered by OverLoad";',
      "export function P() { return <h1>OVERLOAD</h1>; }",
      'export const k = "overload.appearance";',
      'export const e = "Set OVERLOAD_SIGNUP_MODE to public.";',
      'export const v = "EXPO_PUBLIC_OVERLOAD_ENV is missing.";',
      'export const s = ["progressive overload"];',
    ].join("\n");
    expect(findOverload("probe.tsx", probe).map((f) => f.line)).toEqual([
      1, 2, 3,
    ]);
  });

  it("ignores comments, identifiers, module paths and the allow-list", () => {
    const probe = [
      "// Overload 2.0 A5: a comment is not copy",
      "/** Overload */",
      'import { SendInOverloadScreen } from "../social/SendInOverloadScreen";',
      "export function getOverload2Invitation() { return 1; }",
      'export const h = { "X-Overload-App-Version": "1.0.0" };',
      'export const f = "OverloadGeist";',
      'export const m = "OverloadCardVideo";',
      'export const u = "OverloadApp";',
      'export const p = "This policy explains what GainPeak (formerly Overload) collects.";',
      'export const n = "Overload is now GainPeak, with a new icon.";',
      'export const q = ["what does overload do"];',
      'export const s = "support@overloadtraining.app";',
    ].join("\n");
    expect(findOverload("probe.tsx", probe)).toEqual([]);
  });

  it("the allow-list is narrow: the former name elsewhere in the same string still fails", () => {
    expect(
      findOverload(
        "probe.ts",
        'export const x = "GainPeak (formerly Overload) is Overload.";',
      ),
    ).toHaveLength(1);
    expect(
      findOverload("probe.ts", 'export const y = "Overload is now here";'),
    ).toHaveLength(1);
    expect(
      findOverload(
        "probe.ts",
        'export const z = "X-Overload-App or Overload";',
      ),
    ).toHaveLength(1);
  });
});

describe("no user-visible Overload outside the allow-list (RD-E-50)", () => {
  it("reads the files it should, including the metadata, manifest, help, tours and iPhone screens", () => {
    const names = FILES.map(rel);
    for (const f of [
      "apps/web/src/app/layout.tsx",
      "apps/web/src/app/manifest.ts",
      "apps/web/src/app/opengraph-image.alt.txt",
      "apps/web/src/lib/marketing/copy.ts",
      "apps/web/src/lib/marketing/site.ts",
      "apps/web/src/app/(marketing)/privacy/page.tsx",
      "apps/mobile/src/gates/Gates.tsx",
      "apps/mobile/src/api/errors.ts",
      "packages/shared/src/help/articles/getting-started.ts",
      "packages/shared/src/help/invitation.ts",
      "packages/shared/src/tour/content.ts",
      "packages/shared/src/tour/tours.ts",
      "packages/shared/src/cards/copy.ts",
      "packages/shared/src/sharing/copy.ts",
    ]) {
      expect(names).toContain(f);
    }
  });

  it("every web, iPhone and shared string says GainPeak", () => {
    const findings: Finding[] = [];
    for (const file of FILES) {
      const name = rel(file);
      if (name === RELEASE_NOTES_FILE) continue;
      const source = fs.readFileSync(file, "utf8");
      if (name.endsWith(".txt")) {
        if (namesOverload(source)) {
          findings.push({ file: name, line: 1, text: source.trim() });
        }
        continue;
      }
      findings.push(...findOverload(name, source));
    }
    expect(findings).toEqual([]);
  });

  it("What's New: only the dated history keeps the old name, and the rename has its own entry", () => {
    const withOldName = RELEASE_NOTES.filter((e) =>
      namesOverload(`${e.title}\n${e.body}`),
    ).map((e) => e.id);
    expect(withOldName).toEqual([...HISTORICAL_RELEASE_NOTES]);
    const rename = RELEASE_NOTES.find((e) => e.id.endsWith("-gainpeak-2-0"));
    expect(rename).toBeDefined();
    expect(rename!.title).toContain("GainPeak 2.0");
    expect(RELEASE_NOTES[0]).toBe(rename);
  });

  it("the shared content a lifter reads says GainPeak, and 2.0 only where a version is meant (RD-E-1)", () => {
    expect(INVITATION_COPY.title).toBe("GainPeak 2.0 is here");
    expect(TOURS.find((t) => t.id === "whats-moved")!.title).toBe(
      "What moved in GainPeak 2.0",
    );
    const visible = [
      ...TOUR_CONTENT.flatMap((s) => [s.title, s.body]),
      ...TOURS.map((t) => t.title),
      ...HELP_ARTICLES.flatMap((a) => [
        ...visibleTexts(a, "web"),
        ...visibleTexts(a, "ios"),
      ]),
      ...Object.values(INVITATION_COPY),
    ];
    for (const text of visible) {
      expect({ text, ok: !namesOverload(text) }).toEqual({
        text,
        ok: true,
      });
      // "GainPeak" exactly: never "Gainpeak", "Gain peak" or "GAINPEAK".
      expect(text).not.toMatch(/\bGain ?peak\b|\bGAINPEAK\b|\bGainpeak\b/);
    }
  });
});
