import fs from "node:fs";
import path from "node:path";
import {
  KG_PER_LB,
  kgToLbs,
  lbsToKg,
  lbsToKgExact,
  toHundredths,
} from "@overload/shared/units/convert";
import {
  DEFAULT_WEIGHT_UNIT,
  isWeightUnit,
  WEIGHT_UNITS,
} from "@overload/shared/units/weight-unit";
import {
  formatWeightWithUnit,
  unitLabel,
  unitName,
  unitSpoken,
  weightIn,
} from "@overload/shared/units/format";
import { isUnchangedWeight, storedIn } from "@overload/shared/units/unchanged";
import { typedWeightOf } from "@overload/shared/units/input";
import {
  checkWeight,
  checkWeightLbs,
  WEIGHT_KG_MAX,
  WEIGHT_LBS_MAX,
  WEIGHT_MESSAGES,
} from "@overload/shared/logging/weight";
import {
  stepSpoken,
  stepSuggestionLine,
  stepWeight,
  weightSteps,
} from "@overload/shared/logging/increments";
import {
  CONVERTED_LOAD_RESOLUTION,
  LOAD_STEP_KG,
  LOAD_STEP_LBS,
  loadStep,
  PROGRESS_INCREMENT_KG,
  PROGRESS_INCREMENT_LBS,
  progressIncrement,
} from "@overload/shared/progression/config";
import { scheduledDeloadLoad } from "@overload/shared/progression/deload";
import { parseGoalInput } from "@overload/shared/goals/validation";
import { parseWorkoutEdits } from "@overload/shared/logging/corrections";
import { EQUIPMENT_TYPES } from "@overload/shared/exercises/taxonomy";
import { icons } from "@overload/shared/design/icons";
import { SHARED_ENUMS } from "@overload/shared/enums";
import {
  WEIGHT_UNITS_HEADER,
  WEIGHT_UNITS_HEADER_VALUE,
} from "@overload/shared/contracts/units";

/**
 * Weight Units (A4c spec §5.3, §10, §14.5, §14.10): the shared pure core.
 * Pounds stay canonical; a kilogram entry is kept exactly as typed beside its
 * canonical pounds, which 9y's CHECK pins to round(kg / 0.45359237, 2). The
 * integration suite compares kgToLbs with Postgres for every kg value
 * (tests/integration/weight-units.int.test.ts).
 */

const MAX_KG_HUNDREDTHS = Math.round(WEIGHT_KG_MAX * 100); // 453,592

describe("conversion (spec §5.3)", () => {
  it("uses the exact international pound", () => {
    expect(KG_PER_LB).toBe(0.45359237);
  });

  it("kg → lb → kg is exact for every kg hundredth up to 4,535.92", () => {
    let mismatches = 0;
    for (let h = 1; h <= MAX_KG_HUNDREDTHS; h++) {
      const kg = h / 100;
      if (toHundredths(lbsToKg(kgToLbs(kg))) !== h) mismatches++;
    }
    expect(mismatches).toBe(0);
  });

  it("kg → lb never meets a rounding tie (45,359,237 is odd)", () => {
    // A tie is a remainder of exactly half the divisor in kgToLbs's
    // kgHundredths × 10⁸ / 45,359,237.
    let ties = 0;
    for (let h = 1; h <= MAX_KG_HUNDREDTHS; h++) {
      if (2 * ((h * 100_000_000) % 45_359_237) === 45_359_237) ties++;
    }
    expect(ties).toBe(0);
  });

  it("kgToLbs is integer arithmetic, matching the float value rounded half up", () => {
    expect(kgToLbs(100)).toBe(220.46);
    expect(kgToLbs(102.5)).toBe(225.97);
    expect(kgToLbs(1)).toBe(2.2);
    expect(kgToLbs(0.01)).toBe(0.02);
    expect(kgToLbs(62.5)).toBe(137.79);
    expect(kgToLbs(0)).toBe(0);
  });

  it("4,535.92 kg is the largest kg whose canonical pounds fit Decimal(6,2)", () => {
    expect(kgToLbs(4535.92)).toBeLessThanOrEqual(WEIGHT_LBS_MAX);
    expect(kgToLbs(4535.92)).toBe(9999.99);
    expect(kgToLbs(4535.93)).toBeGreaterThan(WEIGHT_LBS_MAX);
  });

  it("lb → kg → lb is NOT exact: the documented counterexample", () => {
    expect(lbsToKg(100.01)).toBe(45.36);
    expect(kgToLbs(45.36)).toBe(100);
  });

  it("shows stored pounds in kilograms to two decimals, half up", () => {
    expect(lbsToKg(225)).toBe(102.06);
    expect(lbsToKg(220.46)).toBe(100);
    expect(lbsToKg(135)).toBe(61.23);
    expect(lbsToKg(9999.99)).toBe(4535.92);
    expect(lbsToKgExact(225)).toBeCloseTo(102.05828325, 8);
  });
});

describe("validation per unit (spec §12)", () => {
  it("keeps the pound rule and message", () => {
    expect(checkWeightLbs(9999.99)).toEqual({ ok: true, value: 9999.99 });
    expect(checkWeightLbs(10000)).toEqual({
      ok: false,
      message: WEIGHT_MESSAGES.tooLarge,
    });
    expect(checkWeight(185.125, "lb")).toEqual({
      ok: false,
      message: "Use at most two decimal places.",
    });
  });

  it("checks kilograms: above 0, at most 4,535.92, at most two decimals", () => {
    expect(checkWeight(4535.92, "kg")).toEqual({ ok: true, value: 4535.92 });
    expect(checkWeight(4535.93, "kg")).toEqual({
      ok: false,
      message: "Enter a weight of 4,535.92 kg or less.",
    });
    expect(checkWeight(0, "kg")).toEqual({
      ok: false,
      message: "Enter a weight above 0.",
    });
    expect(checkWeight(-1, "kg").ok).toBe(false);
    expect(checkWeight("100", "kg").ok).toBe(false);
    expect(checkWeight(102.125, "kg")).toEqual({
      ok: false,
      message: "Use at most two decimal places.",
    });
    expect(checkWeight(1.25, "kg")).toEqual({ ok: true, value: 1.25 });
  });
});

describe("units, words and the preference", () => {
  it("has two units, pounds by default", () => {
    expect([...WEIGHT_UNITS]).toEqual(["lb", "kg"]);
    expect(DEFAULT_WEIGHT_UNIT).toBe("lb");
    expect(SHARED_ENUMS.WeightUnit).toBe(WEIGHT_UNITS);
    expect(["lb", "kg", "lbs", "KG", null].map(isWeightUnit)).toEqual([
      true,
      true,
      false,
      false,
      false,
    ]);
  });

  it("prints lb and kg, and speaks pounds and kilograms (singular for 1)", () => {
    expect([unitLabel("lb"), unitLabel("kg")]).toEqual(["lb", "kg"]);
    expect([unitName("lb"), unitName("kg")]).toEqual(["Pounds", "Kilograms"]);
    expect(formatWeightWithUnit(100, "kg")).toBe("100 kg");
    expect(formatWeightWithUnit(220.46, "lb")).toBe("220.46 lb");
    expect(formatWeightWithUnit(102.5, "kg")).toBe("102.5 kg");
    expect(unitSpoken(1, "kg")).toBe("1 kilogram");
    expect(unitSpoken(2.5, "kg")).toBe("2.5 kilograms");
    expect(unitSpoken(1, "lb")).toBe("1 pound");
    expect(unitSpoken(225, "lb")).toBe("225 pounds");
    expect(weightIn({ lb: 220.46, kg: 100, unit: "kg" }, "lb")).toBe(220.46);
  });

  it("names the display-unit header with the internal name (RD-E-60)", () => {
    expect([WEIGHT_UNITS_HEADER, WEIGHT_UNITS_HEADER_VALUE]).toEqual([
      "X-Overload-Weight-Units",
      "1",
    ]);
  });

  it("adds the weightUnit icon (Lucide weight, SF scalemass)", () => {
    expect(icons.weightUnit).toEqual({ lucide: "weight", sf: "scalemass" });
  });
});

describe("unchanged-detection (spec §10.3)", () => {
  const kgSet = { lbs: 220.46, kg: 100 };
  const lbSet = { lbs: 225, kg: null };

  it("shows a stored weight in either unit", () => {
    expect([storedIn(kgSet, "kg"), storedIn(kgSet, "lb")]).toEqual([
      100, 220.46,
    ]);
    expect([storedIn(lbSet, "kg"), storedIn(lbSet, "lb")]).toEqual([
      102.06, 225,
    ]);
  });

  it("an untouched prefilled weight is unchanged in either unit", () => {
    expect(isUnchangedWeight(kgSet, { value: 100, unit: "kg" })).toBe(true);
    expect(isUnchangedWeight(kgSet, { value: 220.46, unit: "lb" })).toBe(true);
    expect(isUnchangedWeight(lbSet, { value: 102.06, unit: "kg" })).toBe(true);
    expect(isUnchangedWeight(lbSet, { value: 225, unit: "lb" })).toBe(true);
  });

  it("a value with more than two decimals is never unchanged (it must reach validation)", () => {
    expect(isUnchangedWeight(lbSet, { value: 225.001, unit: "lb" })).toBe(
      false,
    );
    expect(isUnchangedWeight(kgSet, { value: 99.995, unit: "kg" })).toBe(false);
  });

  it("a different weight is a change", () => {
    expect(isUnchangedWeight(kgSet, { value: 220.5, unit: "lb" })).toBe(false);
    expect(isUnchangedWeight(kgSet, { value: 100.01, unit: "kg" })).toBe(false);
    expect(isUnchangedWeight(lbSet, { value: 102.05, unit: "kg" })).toBe(false);
    expect(isUnchangedWeight(lbSet, { value: 225.01, unit: "lb" })).toBe(false);
  });

  it("is exact for every stored pound hundredth shown in kg up to 2,000 lb", () => {
    let wrong = 0;
    for (let h = 1; h <= 200_000; h++) {
      const stored = { lbs: h / 100, kg: null };
      if (!isUnchangedWeight(stored, { value: lbsToKg(h / 100), unit: "kg" }))
        wrong++;
    }
    expect(wrong).toBe(0);
  });
});

describe("which typed weight a request carries (RD-U8)", () => {
  it("weight wins over weightLbs, including null", () => {
    expect(
      typedWeightOf({ weight: { value: 100, unit: "kg" }, weightLbs: 225 }),
    ).toEqual({
      ok: true,
      field: "weight",
      typed: { value: 100, unit: "kg" },
    });
    expect(typedWeightOf({ weight: null, weightLbs: 225 })).toEqual({
      ok: true,
      field: "weight",
      typed: null,
    });
  });

  it("a legacy weightLbs is a pound entry", () => {
    expect(typedWeightOf({ weightLbs: 225 })).toEqual({
      ok: true,
      field: "weightLbs",
      typed: { value: 225, unit: "lb" },
    });
    expect(typedWeightOf({})).toEqual({
      ok: true,
      field: "weightLbs",
      typed: null,
    });
  });

  it("refuses an unknown or missing unit", () => {
    for (const weight of [{ value: 100, unit: "st" }, { value: 100 }, 100]) {
      expect(typedWeightOf({ weight })).toEqual({
        ok: false,
        field: "weight",
        message: "Choose pounds or kilograms.",
      });
    }
  });
});

describe("steps by unit (design §5.1)", () => {
  it("keeps every pound step and adds the kilogram table", () => {
    expect(weightSteps("barbell")).toEqual(weightSteps("barbell", "lb"));
    expect(weightSteps("barbell", "lb")).toEqual({
      options: [2.5, 5, 10],
      suggested: 5,
    });
    const kg = Object.fromEntries(
      EQUIPMENT_TYPES.map((e) => [e, weightSteps(e, "kg")]),
    );
    expect(kg).toEqual({
      barbell: { options: [1.25, 2.5, 5], suggested: 2.5 },
      ez_bar: { options: [1.25, 2.5, 5], suggested: 2.5 },
      dumbbell: { options: [1, 2, 2.5, 5], suggested: 2.5 },
      kettlebell: { options: [2, 4], suggested: 4 },
      cable: { options: [1.25, 2.5, 5], suggested: 2.5 },
      machine: { options: [2.5, 5, 7.5, 10], suggested: 5 },
      plate_loaded: { options: [2.5, 5, 10], suggested: 5 },
      bodyweight: { options: [1.25, 2.5, 5], suggested: 2.5 },
      band: { options: [0.5, 1, 2.5, 5], suggested: 2.5 },
      medicine_ball: { options: [0.5, 1, 2.5, 5], suggested: 2.5 },
      exercise_ball: { options: [0.5, 1, 2.5, 5], suggested: 2.5 },
      foam_roller: { options: [0.5, 1, 2.5, 5], suggested: 2.5 },
      other: { options: [0.5, 1, 2.5, 5], suggested: 2.5 },
    });
    expect(weightSteps(null, "kg")).toEqual(weightSteps("barbell", "kg"));
    for (const e of EQUIPMENT_TYPES) {
      const { options, suggested } = weightSteps(e, "kg");
      expect(options).toContain(suggested);
    }
  });

  it("words the sheet title and the spoken step in the unit", () => {
    expect(stepSuggestionLine("barbell")).toBe("Barbell: 5 lb suggested");
    expect(stepSuggestionLine("barbell", "kg")).toBe(
      "Barbell: 2.5 kg suggested",
    );
    expect(stepSpoken(5)).toBe("5 pounds");
    expect(stepSpoken(1)).toBe("1 pound");
    expect(stepSpoken(2.5, "kg")).toBe("2.5 kilograms");
    expect(stepSpoken(1, "kg")).toBe("1 kilogram");
  });

  it("bounds a tap by the unit's largest weight", () => {
    expect(stepWeight("100", 2.5, 1, "kg")).toBe(102.5);
    expect(stepWeight("102.06", 1.25, 1, "kg")).toBe(103.31);
    expect(stepWeight("4535", 1.25, 1, "kg")).toBeNull();
    expect(stepWeight("4535", 1.25, 1, "lb")).toBe(4536.25);
    expect(stepWeight("", 2.5, 1, "kg")).toBe(2.5);
  });
});

describe("engine constants by unit (RD-U6)", () => {
  it("keeps the pound constants and adds kilogram ones", () => {
    expect([PROGRESS_INCREMENT_LBS, LOAD_STEP_LBS]).toEqual([5, 5]);
    expect([PROGRESS_INCREMENT_KG, LOAD_STEP_KG]).toEqual([2.5, 2.5]);
    expect(CONVERTED_LOAD_RESOLUTION).toBe(0.5);
    expect([progressIncrement("lb"), progressIncrement("kg")]).toEqual([
      5, 2.5,
    ]);
    expect([loadStep("lb"), loadStep("kg")]).toEqual([5, 2.5]);
  });

  it("rounds a scheduled deload down to 2.5 kg in kilograms", () => {
    expect(scheduledDeloadLoad(100, "kg")).toBe(90);
    expect(scheduledDeloadLoad(102.06, "kg")).toBe(90);
    expect(scheduledDeloadLoad(105, "kg")).toBe(92.5);
    expect(scheduledDeloadLoad(220.46)).toBe(195);
    expect(scheduledDeloadLoad(185)).toBe(165);
  });
});

describe("goal input (spec §11.1)", () => {
  const base = { exerciseId: "e", gymId: "", targetReps: "5" };

  it("reads a typed kilogram target, keeping kg exactly and lbs canonical", () => {
    expect(
      parseGoalInput({ ...base, targetWeight: { value: 100, unit: "kg" } }),
    ).toEqual({
      ok: true,
      value: {
        exerciseId: "e",
        gymId: null,
        targetWeightLbs: 220.46,
        targetWeightKg: 100,
        targetReps: 5,
      },
    });
  });

  it("a legacy pound target is unchanged, and targetWeight wins when both are sent", () => {
    expect(parseGoalInput({ ...base, targetWeightLbs: "225" })).toEqual({
      ok: true,
      value: {
        exerciseId: "e",
        gymId: null,
        targetWeightLbs: 225,
        targetWeightKg: null,
        targetReps: 5,
      },
    });
    const both = parseGoalInput({
      ...base,
      targetWeightLbs: 1,
      targetWeight: { value: "102.5", unit: "kg" },
    });
    expect(both.ok && both.value).toMatchObject({
      targetWeightLbs: 225.97,
      targetWeightKg: 102.5,
    });
  });

  it("refuses kg beyond 4,535.92, an unknown unit, and a missing value", () => {
    expect(
      parseGoalInput({ ...base, targetWeight: { value: 4535.93, unit: "kg" } }),
    ).toEqual({
      ok: false,
      details: { targetWeight: "Enter a weight of 4,535.92 kg or less." },
    });
    expect(
      parseGoalInput({ ...base, targetWeight: { value: 100, unit: "st" } }),
    ).toEqual({
      ok: false,
      details: { targetWeight: "Choose pounds or kilograms." },
    });
    expect(parseGoalInput({ ...base, targetWeight: { unit: "kg" } })).toEqual({
      ok: false,
      details: { targetWeight: "Enter a weight above 0." },
    });
  });
});

describe("Edit workout drafts carry a typed weight (RD-U8)", () => {
  it("keeps weight only when sent, and an old draft parses exactly as before", () => {
    const parsed = parseWorkoutEdits([
      { kind: "edit_set", loggedSetId: "s1", weightLbs: 225, reps: 5 },
      {
        kind: "edit_set",
        loggedSetId: "s2",
        weight: { value: 100, unit: "kg" },
        reps: 5,
      },
      {
        kind: "add_set",
        loggedExerciseId: "le",
        setNumber: 4,
        weight: { value: 102.5, unit: "kg" },
        reps: 5,
      },
    ]);
    expect(parsed).toEqual({
      ok: true,
      edits: [
        {
          kind: "edit_set",
          loggedSetId: "s1",
          weightLbs: 225,
          reps: 5,
          rir: undefined,
        },
        {
          kind: "edit_set",
          loggedSetId: "s2",
          weightLbs: null,
          weight: { value: 100, unit: "kg" },
          reps: 5,
          rir: undefined,
        },
        {
          kind: "add_set",
          loggedExerciseId: "le",
          setNumber: 4,
          weightLbs: null,
          weight: { value: 102.5, unit: "kg" },
          reps: 5,
          rir: null,
        },
      ],
    });
  });

  it("refuses an unreadable weight", () => {
    for (const weight of ["100", [100, "kg"], { value: "100", unit: "kg" }]) {
      expect(
        parseWorkoutEdits([
          { kind: "edit_set", loggedSetId: "s1", weight, reps: 5 },
        ]).ok,
      ).toBe(false);
    }
  });
});

describe("guards (spec §13, §14.10)", () => {
  const MONOREPO = path.resolve(__dirname, "../../../..");
  const ROOTS = ["apps/web/src", "apps/mobile/src", "packages/shared/src"];
  const UNITS_DIR = path.join("packages", "shared", "src", "units");

  function walk(dir: string, acc: string[] = []): string[] {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === "node_modules") continue;
        walk(full, acc);
      } else if (/\.(ts|tsx)$/.test(entry.name)) acc.push(full);
    }
    return acc;
  }

  it("the conversion constant lives only in packages/shared/src/units", () => {
    const found: string[] = [];
    for (const root of ROOTS) {
      for (const file of walk(path.join(MONOREPO, root))) {
        const rel = path.relative(MONOREPO, file);
        if (rel.startsWith(UNITS_DIR)) continue;
        const src = fs.readFileSync(file, "utf8");
        if (/0\.45359|2\.2046|0\.4536\b|KG_PER_LB/.test(src)) found.push(rel);
      }
    }
    expect(found).toEqual([]);
  });

  it("the preference is owner-only: no social, showcase, share or admin code reads it", () => {
    const web = path.join(MONOREPO, "apps/web/src/lib");
    const files = [
      ...walk(path.join(web, "data/admin")),
      ...walk(path.join(web, "profile")),
      path.join(web, "data/social-access.ts"),
      path.join(web, "data/owner-read-scope.ts"),
      path.join(web, "data/workout-share-access.ts"),
    ];
    const readers = files
      .filter((f) => /weightUnit|weight_unit/.test(fs.readFileSync(f, "utf8")))
      .map((f) => path.relative(MONOREPO, f));
    expect(readers).toEqual([]);
  });
});
