/**
 * The objectionable-text filter (Launch readiness GAIN-377; spec §6;
 * App Review 1.2 "a method for filtering objectionable material"). Pure and
 * shared: the server decides with it; a client may use it for early feedback.
 *
 * Applied ONLY to words other people can see: usernames, display names, bios,
 * and the titles and names frozen into a share or invitation. Never to private
 * training content.
 */
import { EMBEDDED_TERMS, TOKEN_TERMS } from "./terms";

export const DISALLOWED_TEXT =
  "That includes words GainPeak doesn't allow. Change it and try again.";

const LEET: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  $: "s",
  "!": "i",
};

/** Lowercase, accents removed, look-alike symbols folded. */
export function normalizeForFilter(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[013457@$!]/g, (c) => LEET[c] ?? c);
}

const TOKENS = new Set(TOKEN_TERMS);

function tokenHit(word: string): boolean {
  if (!word) return false;
  if (TOKENS.has(word)) return true;
  if (word.endsWith("es") && TOKENS.has(word.slice(0, -2))) return true;
  if (word.endsWith("s") && TOKENS.has(word.slice(0, -1))) return true;
  return false;
}

/**
 * Whether `text` contains a disallowed term. Words are runs of letters after
 * normalization; adjacent single letters ("n i g g e r", "f.a.g") are also
 * joined and checked, and EMBEDDED_TERMS match inside any run of letters.
 * Numeric hate codes are checked on the raw digits.
 */
export function containsDisallowed(text: string): boolean {
  if (!text) return false;
  if (/(^|\D)1488(\D|$)/.test(text)) return true;
  const norm = normalizeForFilter(text);
  const words = norm.split(/[^a-z]+/).filter(Boolean);
  if (words.some(tokenHit)) return true;
  // Spaced-out letters: "s l u t" → "slut".
  const singles: string[] = [];
  const flush = () => {
    if (singles.length >= 3 && tokenHit(singles.join(""))) return true;
    singles.length = 0;
    return false;
  };
  for (const w of words) {
    if (w.length === 1) singles.push(w);
    else if (flush()) return true;
  }
  if (flush()) return true;
  // Adjacent words joined ("white power", "sieg heil").
  for (let i = 0; i + 1 < words.length; i++) {
    if (tokenHit(words[i] + words[i + 1])) return true;
  }
  const letters = norm.replace(/[^a-z]+/g, "");
  return EMBEDDED_TERMS.some((t) => letters.includes(t));
}

/**
 * Every title and name string in a share snapshot (template, structure or
 * block), in order and de-duplicated: the words a share publishes. Used by
 * the share and invitation writers (filter) and the report writer (copy).
 */
export function publishedTexts(snapshot: unknown, max = 60): string[] {
  const out: string[] = [];
  const walk = (v: unknown, depth: number) => {
    if (depth > 6 || out.length >= max) return;
    if (Array.isArray(v)) {
      for (const x of v) walk(x, depth + 1);
      return;
    }
    if (v && typeof v === "object") {
      for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
        // title: the share; name: sessions and exercises; type: a block's
        // planned cardio (free text). splitType is an enum, never "type".
        if (
          (k === "title" || k === "name" || k === "type") &&
          typeof x === "string"
        ) {
          const t = x.trim().slice(0, 120);
          if (t && !out.includes(t)) out.push(t);
        } else if (typeof x === "object") walk(x, depth + 1);
      }
    }
  };
  walk(snapshot, 0);
  return out.slice(0, max);
}

/** Whether a share snapshot publishes any disallowed word. */
export function snapshotDisallowed(snapshot: unknown): boolean {
  return publishedTexts(snapshot, 500).some(containsDisallowed);
}
