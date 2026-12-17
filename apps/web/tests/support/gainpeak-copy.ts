import fs from "node:fs";
import path from "node:path";

/**
 * The rename's copy changes (GainPeak 2.0, O2-E E4; RD-E-50), read from the
 * table "Copy changed by the rename" in the phase's design doc. Earlier
 * design docs pin some shipped words verbatim and stay as they were (they
 * are history), so a test that reads one of them maps its words through
 * this table: a change is recorded once, against the words that shipped, as
 * B and C record their tour changes ("copy changes go through it").
 */
const DESIGN = path.resolve(
  __dirname,
  "../../../..",
  "docs/pitches/overload-2-0/o2-e-gainpeak/design.md",
);

export type CopyChange = { where: string; before: string; after: string };

function readChanges(): CopyChange[] {
  const doc = fs.readFileSync(DESIGN, "utf8");
  const start = doc.indexOf("**Copy changed by the rename");
  if (start < 0) throw new Error("design.md has no rename copy table");
  const end = doc.indexOf("\n## ", start);
  const unquote = (c: string) => c.replace(/^"|"$/g, "");
  return doc
    .slice(start, end)
    .split("\n")
    .filter((l) => /^\| [^|-][^|]* \| "/.test(l))
    .map((l) => {
      const cols = l
        .split("|")
        .slice(1, -1)
        .map((c) => c.trim());
      return {
        where: cols[0],
        before: unquote(cols[1]),
        after: unquote(cols[2]),
      };
    });
}

export const GAINPEAK_COPY_CHANGES: readonly CopyChange[] = readChanges();

/** The words as they ship now: an earlier doc's words with the rename applied. */
export function renamed(text: string): string {
  return GAINPEAK_COPY_CHANGES.find((c) => c.before === text)?.after ?? text;
}

/** The words an earlier doc carries for shipped words that the rename changed. */
export function beforeRename(text: string): string {
  return GAINPEAK_COPY_CHANGES.find((c) => c.after === text)?.before ?? text;
}
