import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import {
  CARD_DEFAULT_SELECTION,
  cardLines,
} from "@overload/shared/cards/content";
import { drawProgressCard } from "@overload/shared/cards/render";
import type {
  GoalCardSourceDto,
  SetCardSourceDto,
} from "@overload/shared/contracts/cards";

/**
 * Pitch 28 R4 (RD-68, review #3): with no position, every card draws exactly
 * what R3 drew. The hashes below were recorded from R3's own renderer (the
 * `staging` copy of render.ts at 8ac6937), call for call and property for
 * property, on a canvas that measures text by a fixed rule. A change to any
 * default drawing changes its hash.
 *
 * Re-recorded once, deliberately, for GainPeak 2.0 E1 (RD-E-23): the lockup
 * draws the GainPeak mark by height and the word "GainPeak". Before the
 * re-record, every one of the 36 drawings was logged with the E0 renderer
 * and the E1 renderer side by side: the logs had the same length and
 * differed only in the lockup's mark `drawImage`, its `fillText` and the
 * word's `measureText` — no other call, property or order changed.
 *
 * Re-recorded a second time in the E1 review for the card palette (RD-E-24:
 * the GainPeak tokens). The same side-by-side log over all 36 drawings had
 * the same length and differed only in colour values (`fillStyle` and the
 * glow gradient's stops), old Overload colour to its GainPeak token, one to
 * one.
 */

type Log = string[];

/** A canvas that logs every call and every property set, in order. */
function recorder(log: Log) {
  const gradient = (kind: string, args: unknown[]) => ({
    addColorStop: (o: number, c: string) =>
      log.push(`${kind}${JSON.stringify(args)}.stop(${o},${c})`),
  });
  const state: Record<string, unknown> = { font: "10px sans-serif" };
  const size = () => Number(/(\d+(?:\.\d+)?)px/.exec(String(state.font))?.[1]);
  const target: Record<string, unknown> = {
    measureText: (t: string) => {
      log.push(`measure(${t})`);
      return { width: t.length * size() * 0.56 };
    },
    createLinearGradient: (...a: unknown[]) => {
      log.push(`linear${JSON.stringify(a)}`);
      return gradient("linear", a);
    },
    createRadialGradient: (...a: unknown[]) => {
      log.push(`radial${JSON.stringify(a)}`);
      return gradient("radial", a);
    },
  };
  return new Proxy(target, {
    get(t, key: string) {
      if (key in t) return t[key];
      if (key in state) return state[key];
      if (key === "letterSpacing") return "0px";
      return (...args: unknown[]) => {
        log.push(
          `${key}(${args
            .map((a) =>
              typeof a === "object" && a !== null
                ? ((a as { name?: string }).name ?? "obj")
                : String(a),
            )
            .join(",")})`,
        );
      };
    },
    set(_t, key: string, value: unknown) {
      state[key] = value;
      log.push(
        `${key}=${typeof value === "object" ? "gradient" : String(value)}`,
      );
      return true;
    },
    has: (t, key) => key in t || key === "letterSpacing",
  });
}

const goal: GoalCardSourceDto = {
  kind: "goal",
  goalId: "g",
  exerciseName: "Barbell Bench Press",
  targetWeightLbs: 315,
  targetReps: 1,
  achieved: { weightLbs: 320, reps: 1 },
  reachedOnIso: "2026-11-29",
  identity: { displayName: "Troy R", username: "troy" },
};
const bodyweight: SetCardSourceDto = {
  kind: "set",
  loggedSetId: "s",
  loggedSessionId: "w",
  exerciseName: "Pullup",
  weightLbs: null,
  reps: 12,
  performedOnIso: "2026-11-27",
  identity: { displayName: null, username: null },
};
const longName: SetCardSourceDto = {
  ...bodyweight,
  exerciseName:
    "Single-Arm Half-Kneeling Landmine Press With Pause and Isometric Hold",
  weightLbs: 1234.75,
  reps: 100,
};
const ALL_ON = {
  date: true,
  achieved: true,
  displayName: true,
  username: true,
};
const CASES = {
  goal: cardLines(goal, ALL_ON),
  bodyweight: cardLines(bodyweight, CARD_DEFAULT_SELECTION),
  longName: cardLines(longName, ALL_ON),
};
const mark = { name: "mark", width: 128, height: 128 };
const photo = { name: "photo", width: 1600, height: 900 };

function hashOf(
  lines: (typeof CASES)[keyof typeof CASES],
  template: string,
  background: string,
) {
  const log: Log = [];
  drawProgressCard(
    recorder(log) as never,
    lines,
    { template, background } as never,
    { mark, photo, fontFamily: "Inter" } as never,
  );
  return createHash("sha256").update(log.join("\n")).digest("hex").slice(0, 16);
}

function currentHashes(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, lines] of Object.entries(CASES)) {
    for (const template of ["classic", "spotlight", "panel"]) {
      for (const background of ["dark", "light", "photo", "video"]) {
        out[`${name}/${template}/${background}`] = hashOf(
          lines,
          template,
          background,
        );
      }
    }
  }
  return out;
}

const R3: Record<string, string> = {
  "goal/classic/dark": "bac1fdc0658c075b",
  "goal/classic/light": "34864c548a670f96",
  "goal/classic/photo": "6cdd6e5dc3de6f2c",
  "goal/classic/video": "a017e04641b278ad",
  "goal/spotlight/dark": "904dd0768ab4776e",
  "goal/spotlight/light": "53cf23ebb748a27c",
  "goal/spotlight/photo": "5024ce1dfb8d3aa9",
  "goal/spotlight/video": "8ebaaaa164b30951",
  "goal/panel/dark": "e0f10914d44ab0ba",
  "goal/panel/light": "29b256cb8bddec77",
  "goal/panel/photo": "4907fba3ad2efca3",
  "goal/panel/video": "880baf0fcbb89431",
  "bodyweight/classic/dark": "bca8d640b407cd69",
  "bodyweight/classic/light": "e238d147a732ad33",
  "bodyweight/classic/photo": "40e8caf52f8745bd",
  "bodyweight/classic/video": "ab0dd2ea9ce16238",
  "bodyweight/spotlight/dark": "3dd96c993cf38b2c",
  "bodyweight/spotlight/light": "0c78eea2004246d1",
  "bodyweight/spotlight/photo": "3a51155c90184345",
  "bodyweight/spotlight/video": "e63c4f6f811e1322",
  "bodyweight/panel/dark": "75ce6cdf59561b4d",
  "bodyweight/panel/light": "9072b5cd61519117",
  "bodyweight/panel/photo": "a4666242b505abad",
  "bodyweight/panel/video": "3c34a6b0047e6e33",
  "longName/classic/dark": "50355fb5959c55e9",
  "longName/classic/light": "8ff45482871cddea",
  "longName/classic/photo": "03633dbc57b82c12",
  "longName/classic/video": "ea2e0f9855b69b8b",
  "longName/spotlight/dark": "af58902f0566db6c",
  "longName/spotlight/light": "3379756a78ced0d0",
  "longName/spotlight/photo": "f4bfa4563f73f881",
  "longName/spotlight/video": "2d82f119603aa52c",
  "longName/panel/dark": "05adc29db82af874",
  "longName/panel/light": "93cc54efd7741bc1",
  "longName/panel/photo": "3a68b419b015018b",
  "longName/panel/video": "44980d1ffe4477c2",
};

describe("R4 leaves R3's cards alone", () => {
  it("every default drawing hashes to what R3's renderer drew", () => {
    const now = currentHashes();
    // To re-record against another renderer: R3_HASHES_OUT=<file> npm test.
    if (process.env.R3_HASHES_OUT) {
      writeFileSync(process.env.R3_HASHES_OUT, JSON.stringify(now, null, 2));
    }
    expect(Object.keys(now)).toHaveLength(36);
    expect(now).toEqual(R3);
  });
});

describe("letter-spaced rows align by their ink (review R4 #7)", () => {
  it("a right-aligned eyebrow ends at the safe edge; a centered one is centered", () => {
    const at = (position: string) => {
      const calls: {
        text: string;
        x: number;
        spacing: number;
        size: number;
      }[] = [];
      const state: Record<string, unknown> = {
        font: "10px sans-serif",
        letterSpacing: "0px",
      };
      const size = () =>
        Number(/(\d+(?:\.\d+)?)px/.exec(String(state.font))?.[1]);
      const spacing = () => parseFloat(String(state.letterSpacing));
      const ctx = new Proxy(
        {
          // A real canvas counts the spacing after every letter, the last too.
          measureText: (t: string) => ({
            width: t.length * size() * 0.56 + t.length * spacing(),
          }),
          fillText: (t: string, x: number) =>
            calls.push({ text: t, x, spacing: spacing(), size: size() }),
          createLinearGradient: () => ({ addColorStop() {} }),
          createRadialGradient: () => ({ addColorStop() {} }),
        } as Record<string, unknown>,
        {
          get: (t, k: string) =>
            k in t ? t[k] : k in state ? state[k] : () => undefined,
          set: (_t, k: string, v) => {
            state[k] = v;
            return true;
          },
          has: (t, k) => k in t || k === "letterSpacing",
        },
      );
      const lines = CASES.bodyweight;
      drawProgressCard(
        ctx as never,
        lines,
        { template: "classic", background: "dark", position } as never,
        { mark, photo: null, fontFamily: "Inter" } as never,
      );
      const e = calls.find((c) => c.text === lines.eyebrow)!;
      const ink =
        e.text.length * e.size * 0.56 + (e.text.length - 1) * e.spacing;
      expect(e.spacing).toBeGreaterThan(0);
      return { left: e.x, right: e.x + ink };
    };
    expect(at("bottom-right").right).toBeCloseTo(984, 6);
    const c = at("top-center");
    expect((c.left + c.right) / 2).toBeCloseTo(540, 6);
  });
});
