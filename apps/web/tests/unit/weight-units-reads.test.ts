import type { SpotlightDto } from "@overload/shared/contracts/views";
import { formatGoalTarget } from "@overload/shared/goals/progress";
import { scheduledDeloadLoad } from "@overload/shared/progression/deload";
import {
  evaluateReactiveDecision,
  type Performance,
} from "@overload/shared/progression/engine";
import {
  computeRecords,
  e1rmPoints,
  latestPoint,
  weightPoints,
  type HistoryRow,
} from "@overload/shared/progression/history";
import { formatSetLine } from "@overload/shared/progression/history-format";
import {
  deloadLoadByUnit,
  deloadLoadIn,
  progressLoadByUnit,
  progressLoadIn,
  roundExactToResolution,
  roundToResolution,
  workingIn,
} from "@overload/shared/progression/loads-by-unit";
import { buildRecommendation } from "@overload/shared/progression/recommendation";
import { spotlightSentence } from "@overload/shared/progression/spotlight";
import { suggestedLoadLabel } from "@overload/shared/progression/suggested-load";
import { KG_PER_LB, kgToLbs, lbsToKg } from "@overload/shared/units/convert";
import {
  loadByUnit,
  loadValueIn,
  storedWeightIn,
  weightDto,
  weightDtoOrNull,
  weightValueIn,
} from "@overload/shared/units/dto";
import {
  EXPORT_UNITS_RULE,
  exportUnitsNote,
} from "@overload/shared/units/export";
import {
  LEGACY_WEIGHT_VIEW,
  preferenceView,
  weightViewForHeader,
} from "@overload/shared/units/view";

/**
 * Weight Units, slice S3 (A4c spec §11.2–§11.5, §14.4–§14.5; GainPeak
 * RD-E-97): the pure read side. The display-unit signal, the wire values,
 * suggestions per unit, and the server text built from them. Pounds by
 * default everywhere, so every shipped caller keeps its words.
 */

describe("the display-unit signal (RD-U9, RD-E-97)", () => {
  it("only X-Overload-Weight-Units: 1 reads the preference with the fields", () => {
    expect(weightViewForHeader("1", "kg")).toEqual({
      unit: "kg",
      byUnit: true,
    });
    expect(weightViewForHeader(" 1 ", "kg")).toEqual({
      unit: "kg",
      byUnit: true,
    });
    expect(weightViewForHeader("1", "lb")).toEqual({
      unit: "lb",
      byUnit: true,
    });
    for (const v of [null, "", "0", "2", "true", "yes"]) {
      expect(weightViewForHeader(v, "kg")).toBe(LEGACY_WEIGHT_VIEW);
    }
    expect(LEGACY_WEIGHT_VIEW).toEqual({ unit: "lb", byUnit: false });
    expect(Object.isFrozen(LEGACY_WEIGHT_VIEW)).toBe(true);
    expect(preferenceView("kg")).toEqual({ unit: "kg", byUnit: true });
  });
});

describe("wire values (spec §6, §11.3)", () => {
  it("a stored weight carries both units and its entered unit; the entered one is exact", () => {
    expect(weightDto(220.46, 100)).toEqual({ lb: 220.46, kg: 100, unit: "kg" });
    expect(weightDto(225)).toEqual({ lb: 225, kg: 102.06, unit: "lb" });
    expect(weightDtoOrNull(null)).toBeNull();
    // For every kilogram entry, the pound side's conversion gives it back.
    for (let h = 1; h <= 453_592; h += 97) {
      const k = h / 100;
      expect(weightDto(kgToLbs(k)).kg).toBe(k);
    }
  });

  it("a derived load is rounded once from the exact pounds, in each unit", () => {
    expect(loadByUnit(257.2033)).toEqual({ lb: 257, kg: 117 });
    expect(loadByUnit(100, (n) => n)).toEqual({ lb: 100, kg: 100 * KG_PER_LB });
  });

  it("reads a value in a unit, preferring the server's field", () => {
    expect(storedWeightIn({ lbs: 220.46, kg: 100 }, "kg")).toBe(100);
    expect(storedWeightIn({ lbs: 220.46, kg: 100 }, "lb")).toBe(220.46);
    expect(storedWeightIn({ lbs: 225, kg: null }, "kg")).toBe(102.06);
    expect(
      weightValueIn(
        { weightLbs: 220.46, weight: { lb: 220.46, kg: 100, unit: "kg" } },
        "kg",
      ),
    ).toBe(100);
    expect(weightValueIn({ weightLbs: 225 }, "kg")).toBe(lbsToKg(225));
    expect(loadValueIn(257, { lb: 257, kg: 117 }, "kg")).toBe(117);
    expect(loadValueIn(257, undefined, "kg")).toBe(117);
    expect(loadValueIn(257, undefined, "lb")).toBe(257);
  });
});

describe("suggestions in either unit (spec §11.4; RD-U6)", () => {
  it("the spec's examples", () => {
    const kg100 = { lbs: kgToLbs(100), kg: 100 };
    const lb225 = { lbs: 225, kg: null };
    expect(progressLoadByUnit(kg100)).toEqual({ lb: 225.5, kg: 102.5 });
    expect(progressLoadByUnit(lb225)).toEqual({ lb: 230, kg: 104.5 });
    expect(deloadLoadByUnit(kg100)).toEqual({ lb: 195, kg: 90 });
    expect(deloadLoadByUnit(lb225)).toEqual({ lb: 200, kg: 90 });
  });

  it("a typed value is its own working weight; a converted one is marked", () => {
    expect(workingIn({ lbs: 220.46, kg: 100 }, "kg")).toEqual({
      value: 100,
      converted: false,
    });
    expect(workingIn({ lbs: 220.46, kg: 100 }, "lb")).toEqual({
      value: 220.46,
      converted: true,
    });
    expect(workingIn({ lbs: 225, kg: null }, "kg")).toEqual({
      value: 102.06,
      converted: true,
    });
  });

  it("a deload base under one step's worth keeps the shipped 0, in both units", () => {
    // Shipped behaviour (scheduledDeloadLoad floors 90% to the step): a
    // working weight below 5.56 lb / 2.78 kg deloads to 0. Documented, not
    // changed, in E8b.
    expect(deloadLoadByUnit({ lbs: 5, kg: null })).toEqual({ lb: 0, kg: 0 });
    expect(deloadLoadByUnit({ lbs: kgToLbs(2.5), kg: 2.5 })).toEqual({
      lb: 0,
      kg: 0,
    });
    expect(scheduledDeloadLoad(5)).toBe(0);
    expect(scheduledDeloadLoad(2.5, "kg")).toBe(0);
  });

  it("an exact value rounds to 0.5 once, never through hundredths", () => {
    expect(roundExactToResolution(45.7493264382)).toBe(45.5);
    expect(roundToResolution(45.75)).toBe(46);
    expect(roundExactToResolution(104.326)).toBe(104.5);
    expect(roundExactToResolution(104.74)).toBe(104.5);
    expect(roundExactToResolution(104.75)).toBe(105);
  });

  it("a converted Progress number rounds half up to 0.5, without float drift", () => {
    expect(roundToResolution(104.56)).toBe(104.5);
    expect(roundToResolution(104.75)).toBe(105);
    expect(roundToResolution(104.74)).toBe(104.5);
    expect(roundToResolution(225.46)).toBe(225.5);
    expect(roundToResolution(225.24)).toBe(225);
    expect(roundToResolution(225.25)).toBe(225.5);
  });

  it("pound-typed history in pounds is the shipped arithmetic exactly (legacy `lbs`)", () => {
    for (let h = 1; h <= 999_999; h += 37) {
      const lbs = h / 100;
      const w = { lbs, kg: null };
      expect(progressLoadIn(w, "lb")).toBe(lbs + 5);
      expect(deloadLoadIn(w, "lb")).toBe(scheduledDeloadLoad(lbs));
    }
  });

  it("kilogram-typed history in kilograms steps by 2.5 and deloads to 2.5", () => {
    for (let h = 100; h <= 453_592; h += 113) {
      const kg = h / 100;
      const w = { lbs: kgToLbs(kg), kg };
      expect(progressLoadIn(w, "kg")).toBe(Math.round((kg + 2.5) * 100) / 100);
      const deload = deloadLoadIn(w, "kg");
      expect(deload % 2.5).toBe(0);
      expect(deload).toBeLessThanOrEqual(kg * 0.9);
      expect(deload).toBeGreaterThan(kg * 0.9 - 2.5);
    }
  });
});

describe("the engine's call never depends on the unit (spec §14.4; RD-U5)", () => {
  const perf = (
    id: string,
    dateIso: string,
    sets: { lbs: number; kg: number | null; reps: number }[],
  ): Performance => ({
    loggedExerciseId: id,
    dateIso,
    week: 1,
    scheduledDeload: false,
    gymId: null,
    complete: true,
    finished: true,
    repMin: 5,
    repMax: 5,
    workingSets: sets.map((s, i) => ({
      setNumber: i + 1,
      weightLbs: s.lbs,
      weightKg: s.kg,
      reps: s.reps,
      rir: null,
    })),
  });

  it("the same history typed in kilograms or pounds gets the same call", () => {
    const histories = [
      [97.5, 100, 102.5],
      [100, 100, 100],
      [100, 97.5, 95],
    ];
    for (const kgs of histories) {
      const typedKg = kgs.map((k, i) =>
        perf(`p${i}`, `2026-10-0${i + 1}`, [
          { lbs: kgToLbs(k), kg: k, reps: 5 },
          { lbs: kgToLbs(k), kg: k, reps: i === 2 ? 4 : 5 },
        ]),
      );
      const typedLb = typedKg.map((p) => ({
        ...p,
        workingSets: p.workingSets.map((s) => ({ ...s, weightKg: null })),
      }));
      expect(
        evaluateReactiveDecision(typedKg, { e1rmApplicable: true }),
      ).toEqual(evaluateReactiveDecision(typedLb, { e1rmApplicable: true }));
    }
  });
});

describe("server text in the display unit (spec §11.3; RD-U13)", () => {
  const progress = {
    scheduledDeload: false as const,
    state: "progress" as const,
    rirEffect: null,
    evidence: { kind: "progress" as const, sessions: 2, repMax: 5 },
    externalLoad: true,
    workingWeightLbs: null,
    gymName: null,
    latestIsLastTime: true,
    referenceIso: "2026-12-10",
    when: "next" as const,
  };

  it("recommendations: pounds by default, kilograms when asked", () => {
    expect(
      buildRecommendation({ ...progress, progressLoadLbs: 190 })?.action,
    ).toBe("Try 190 lb next time (+5 lb)");
    expect(
      buildRecommendation({ ...progress, progressLoadLbs: 190, unit: "lb" })
        ?.action,
    ).toBe("Try 190 lb next time (+5 lb)");
    expect(
      buildRecommendation({ ...progress, progressLoadLbs: 102.5, unit: "kg" })
        ?.action,
    ).toBe("Try 102.5 kg next time (+2.5 kg)");
    expect(
      buildRecommendation({
        ...progress,
        state: "hold",
        evidence: {
          kind: "hold_top_once",
          repMax: 5,
          sessions: 2,
          latest: { loggedExerciseId: "x", dateIso: "2026-12-10" },
        },
        workingWeightLbs: 100,
        progressLoadLbs: null,
        unit: "kg",
      })?.action,
    ).toBe("Stay at 100 kg next time");
    expect(
      buildRecommendation({
        scheduledDeload: true,
        externalLoad: true,
        deloadLoadLbs: 90,
        unit: "kg",
      })?.action,
    ).toBe("Deload week: 90 kg (90%)");
  });

  it("the planned list's suggested load", () => {
    const s = {
      lbs: 225.5,
      kind: "progress_increment" as const,
      byUnit: { lb: 225.5, kg: 102.5 },
    };
    expect(suggestedLoadLabel(s)).toBe("Try 225.5 lb (+5)");
    expect(suggestedLoadLabel(s, "kg")).toBe("Try 102.5 kg (+2.5)");
    // An older server's pounds: converted once from the exact pounds and
    // rounded to 0.5, with no "+2.5" (its step was 5 lb, not 2.5 kg).
    expect(
      suggestedLoadLabel({ lbs: 230, kind: "progress_increment" }, "kg"),
    ).toBe("Try 104.5 kg");
    // 100.86 lb is 45.7493… kg: rounding to hundredths first (45.75) would
    // round up to 46; once from the exact value it is 45.5.
    expect(
      suggestedLoadLabel({ lbs: 100.86, kind: "progress_increment" }, "kg"),
    ).toBe("Try 45.5 kg");
    expect(
      suggestedLoadLabel({ lbs: 200, kind: "scheduled_deload" }, "kg"),
    ).toBe("Try 90.5 kg (90%)");
    expect(
      suggestedLoadLabel({ lbs: 200, kind: "scheduled_deload" }, "lb"),
    ).toBe("Try 200 lb (90%)");
  });

  it("set lines print each set in the unit, grouped on canonical pounds", () => {
    const row = {
      workingSets: [
        { weightLbs: 220.46, weightKg: 100, reps: 5 },
        { weightLbs: 220.46, weightKg: 100, reps: 5 },
        { weightLbs: 225, weightKg: null, reps: 4 },
      ],
      extraSets: [],
    };
    expect(formatSetLine(row, true)).toBe("220.46 × 5 · 220.46 × 5 · 225 × 4");
    expect(formatSetLine(row, true, "kg")).toBe(
      "100 × 5 · 100 × 5 · 102.06 × 4",
    );
    expect(
      formatSetLine(
        { workingSets: row.workingSets.slice(0, 2), extraSets: [] },
        true,
        "kg",
      ),
    ).toBe("100 × 5 · 5");
  });

  it("goal targets", () => {
    expect(formatGoalTarget(315, 1)).toBe("315 lb × 1");
    expect(formatGoalTarget(100, 5, "kg")).toBe("100 kg × 5");
  });

  it("the Spotlight's sentence speaks kilograms from the unit fields", () => {
    const dto: Omit<SpotlightDto, "accessibilityLabel"> = {
      exerciseId: "e1",
      exerciseName: "Barbell Bench Press",
      historyHref: "/exercises/e1",
      rule: 3,
      source: { kind: "today", dateIso: "2026-12-07", dateLabel: "Dec 7" },
      state: "progress",
      bodyweight: false,
      bestSet: {
        weightLbs: 220.46,
        weight: { lb: 220.46, kg: 100, unit: "kg" },
        reps: 5,
        dateIso: "2026-12-03",
        dateLabel: "Dec 3",
      },
      previousBest: null,
      value: {
        amount: 257,
        unit: "lb",
        caption: "Estimated 1RM",
        amountByUnit: { lb: 257, kg: 117 },
      },
      change: {
        amount: 9,
        sinceDateIso: "2026-10-19",
        sinceLabel: "Oct 19",
        amountByUnit: { lb: 9, kg: 4 },
      },
      sparkline: null,
      call: {
        tag: "progress",
        recommendation: {
          kind: "progress",
          tone: "strong",
          action: "Try 102.5 kg today (+2.5 kg)",
          evidence: "5 reps on every set, 2 sessions running",
        },
      },
      locked: null,
    };
    expect(spotlightSentence(dto, "kg")).toBe(
      "Progress spotlight: Barbell Bench Press, estimated 1RM 117 kilograms, up 4 since October 19. Progress: try 102.5 kilograms today. Opens exercise history.",
    );
    // Neutral is decided on pounds in either unit (±1 lb).
    expect(
      spotlightSentence(
        {
          ...dto,
          change: {
            ...dto.change!,
            amount: 1,
            amountByUnit: { lb: 1, kg: 0.45 },
          },
        },
        "kg",
      ),
    ).toContain("no change since October 19");
    expect(
      spotlightSentence(
        { ...dto, state: "free", value: null, change: null, call: null },
        "kg",
      ),
    ).toBe(
      "Progress spotlight: Barbell Bench Press, best set 100 kilograms for 5, December 3. Opens exercise history.",
    );
  });
});

describe("history projections carry the typed kilograms and exact values", () => {
  const row = (
    id: string,
    dateIso: string,
    sets: { lbs: number; kg: number | null }[],
  ): HistoryRow => ({
    perf: {
      loggedExerciseId: id,
      dateIso,
      scheduledDeload: false,
      gymId: null,
      workingSets: sets.map((s, i) => ({
        setNumber: i + 1,
        weightLbs: s.lbs,
        weightKg: s.kg,
        reps: 5,
        rir: null,
      })),
    },
    finished: true,
    extraSets: [],
  });

  it("records keep the chosen set's typed kilograms; points keep the exact value", () => {
    const rows = [
      row("a", "2026-12-01", [{ lbs: 214.95, kg: 97.5 }]),
      row("b", "2026-12-08", [{ lbs: 220.46, kg: 100 }]),
    ];
    const rec = computeRecords(rows, true);
    expect(rec?.kind === "loaded" && rec.bestSet.weightKg).toBe(100);
    const e1rm = e1rmPoints(rows);
    expect(e1rm[1].value).toBe(Math.round(e1rm[1].exact));
    expect(e1rm[1].exact).toBeCloseTo(220.46 * (1 + 5 / 30), 10);
    expect(latestPoint(weightPoints(rows))?.exact).toBe(220.46);
  });
});

describe("the export's units note (spec §11.5; RD-U12)", () => {
  it("names the preference, the constant and the rule", () => {
    expect(exportUnitsNote("kg")).toEqual({
      preference: "kg",
      kgPerLb: 0.45359237,
      rule: EXPORT_UNITS_RULE,
    });
  });
});
