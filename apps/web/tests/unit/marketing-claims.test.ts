/**
 * Overload 2.0 D (spec §7, §11.1; RD-D-63): the landing's claim ledger and
 * its words stay in step. Every claim the copy carries is a ledger row, every
 * row is used, every row that is not true on Production today has a typed
 * fallback, and every reworded fallback passes the same truth checks as the
 * page.
 */
import { CLAIM_LEDGER } from "@/lib/marketing/claims";
import {
  BANNED_PHRASES,
  EFFORT_BAND,
  FINAL_CTA,
  HERO,
  LANDING_SECTIONS,
} from "@/lib/marketing/copy";

const USED = [
  ...HERO.claims,
  ...Object.values(LANDING_SECTIONS).flatMap((s) => s.claims),
  ...EFFORT_BAND.claims,
  ...FINAL_CTA.claims,
];

const UNSHIPPED_PATTERNS = [
  /\bdownload\b/i,
  /\binstall\b/i,
  /\bget the iphone\b/i,
  /\bavailable on\b/i,
  /\bandroid\b/i,
  /\bgoogle play\b/i,
  /\bkg\b/i,
  /\bkilograms?\b/i,
  /\bunits?\b/i,
  /\bphotos?\b/i,
  /\bpublic profiles?\b/i,
];

describe("the claim ledger (spec §7)", () => {
  it("holds C1 to C25 once each, in order", () => {
    expect(CLAIM_LEDGER.map((r) => r.id)).toEqual(
      Array.from({ length: 25 }, (_, i) => `C${i + 1}`),
    );
  });

  it("every claim the copy carries is a ledger row, and every row is used", () => {
    const ids = new Set(CLAIM_LEDGER.map((r) => r.id as string));
    for (const c of USED) expect([c, ids.has(c)]).toEqual([c, true]);
    for (const id of ids) expect([id, USED.includes(id)]).toEqual([id, true]);
  });

  it("every row that is not shipped has a fallback, and a shipped row has none (RD-D-63)", () => {
    for (const row of CLAIM_LEDGER) {
      if (row.dependency === "shipped") {
        expect([row.id, row.fallback]).toEqual([row.id, null]);
      } else {
        expect([row.id, row.fallback === null]).toEqual([row.id, false]);
      }
    }
  });

  it("records the spec's dependencies and fallbacks", () => {
    const row = (id: string) => CLAIM_LEDGER.find((r) => r.id === id)!;
    // RD-D-63: C2, C3, C4 and C7 are inseparable from A1 to A3.
    for (const id of ["C2", "C3", "C4", "C7"]) {
      expect(row(id).dependency).toBe("2.0");
      expect(row(id).fallback).toEqual({
        kind: "inseparable",
        slices: ["A1", "A2", "A3"],
      });
    }
    expect(row("C8")).toEqual({
      id: "C8",
      dependency: "2.0 + 9x",
      fallback: { kind: "remove" },
    });
    expect(row("C12").fallback?.kind).toBe("reword");
    expect(row("C13").dependency).toBe("2.0 + 9z");
    expect(row("C13").fallback).toEqual({
      kind: "reword",
      text: "Your training stays private. You choose what to share, and with whom.",
    });
    expect(row("C14")).toEqual({
      id: "C14",
      dependency: "2.0 + 9z",
      fallback: { kind: "remove" },
    });
    expect(row("C15").fallback).toEqual({ kind: "remove" });
  });

  it("inseparable rows name only A1, A2, A3, A4 or A6", () => {
    for (const row of CLAIM_LEDGER) {
      if (row.fallback?.kind !== "inseparable") continue;
      expect(row.fallback.slices.length).toBeGreaterThan(0);
      for (const s of row.fallback.slices) {
        expect(["A1", "A2", "A3", "A4", "A6"]).toContain(s);
      }
    }
  });

  it("every reworded fallback passes the banned phrases and the truth patterns", () => {
    for (const row of CLAIM_LEDGER) {
      if (row.fallback?.kind !== "reword") continue;
      const t = row.fallback.text;
      for (const phrase of BANNED_PHRASES) {
        expect([row.id, phrase, t.toLowerCase().includes(phrase)]).toEqual([
          row.id,
          phrase,
          false,
        ]);
      }
      for (const re of UNSHIPPED_PATTERNS) {
        expect([row.id, re.source, re.test(t)]).toEqual([
          row.id,
          re.source,
          false,
        ]);
      }
      expect(t).not.toContain("!");
    }
  });
});
