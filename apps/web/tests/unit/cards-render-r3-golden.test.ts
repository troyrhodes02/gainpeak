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
  "goal/classic/dark": "ae8304192b23ccdb",
  "goal/classic/light": "5f12caae78c1583e",
  "goal/classic/photo": "a0d39a2710727749",
  "goal/classic/video": "a017e04641b278ad",
  "goal/spotlight/dark": "6d1f732022547da0",
  "goal/spotlight/light": "20167b89b6d3ba82",
  "goal/spotlight/photo": "0e7d2c6bb2a5e243",
  "goal/spotlight/video": "ea98adb3c0620bba",
  "goal/panel/dark": "bbfca057292ddcde",
  "goal/panel/light": "e9a676ce0fd7f0c1",
  "goal/panel/photo": "35815f4c0764e801",
  "goal/panel/video": "880baf0fcbb89431",
  "bodyweight/classic/dark": "537db42101aab7af",
  "bodyweight/classic/light": "b55eb168028d161f",
  "bodyweight/classic/photo": "26586da7e0b38f5d",
  "bodyweight/classic/video": "ab0dd2ea9ce16238",
  "bodyweight/spotlight/dark": "29117b58c7ce539f",
  "bodyweight/spotlight/light": "9d7cc6e6e8165f8c",
  "bodyweight/spotlight/photo": "8a7189bedf65a39d",
  "bodyweight/spotlight/video": "406993d55bdf346d",
  "bodyweight/panel/dark": "e3440b831fab7e9c",
  "bodyweight/panel/light": "aa755e1fff765ee2",
  "bodyweight/panel/photo": "77d54bd7ed039b58",
  "bodyweight/panel/video": "3c34a6b0047e6e33",
  "longName/classic/dark": "95e6aea59c2c7739",
  "longName/classic/light": "140b73c0dcb97807",
  "longName/classic/photo": "7799ef731c8e1b25",
  "longName/classic/video": "ea2e0f9855b69b8b",
  "longName/spotlight/dark": "01026bf488525059",
  "longName/spotlight/light": "c9f54329b52e4e66",
  "longName/spotlight/photo": "57538826c1f35cd5",
  "longName/spotlight/video": "82d7b60c425a6e60",
  "longName/panel/dark": "9f38cce9ece09b91",
  "longName/panel/light": "947ed816efe4a8b6",
  "longName/panel/photo": "cdf8e26264f7c05c",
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
