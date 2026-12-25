import { WEIGHT_MESSAGES } from "@overload/shared/logging/weight";
import {
  GOAL_FIELD_ERRORS,
  parseGoalInput,
} from "@overload/shared/goals/validation";
import { goalInputFromFormData } from "@/lib/goals/form-data";

const EX = "3f2c1d1e-8a7b-4c6d-9e0f-112233445566";

function errorsFor(raw: Parameters<typeof parseGoalInput>[0]) {
  const r = parseGoalInput(raw);
  return r.ok ? {} : r.details;
}

describe("goal target validation (spec §12)", () => {
  it("accepts an exercise, a positive weight, and whole reps", () => {
    expect(
      parseGoalInput({
        exerciseId: EX,
        targetWeightLbs: "315",
        targetReps: "1",
      }),
    ).toEqual({
      ok: true,
      value: {
        exerciseId: EX,
        gymId: null,
        targetWeightLbs: 315,
        // A4c: a pound entry keeps no typed kilograms.
        targetWeightKg: null,
        targetReps: 1,
      },
    });
    const r = parseGoalInput({
      exerciseId: EX,
      gymId: "  ",
      targetWeightLbs: 102.5,
      targetReps: 8,
    });
    expect(r.ok && r.value).toMatchObject({
      gymId: null,
      targetWeightLbs: 102.5,
    });
  });

  it("rejects a missing exercise", () => {
    expect(
      errorsFor({ exerciseId: "", targetWeightLbs: "315", targetReps: "1" }),
    ).toEqual({ exerciseId: GOAL_FIELD_ERRORS.exerciseId });
  });

  it.each([
    ["missing", ""],
    ["zero", "0"],
    ["negative", "-5"],
    ["non-numeric", "abc"],
    ["not a number type", null],
  ])("rejects a %s weight", (_label, weight) => {
    expect(
      errorsFor({ exerciseId: EX, targetWeightLbs: weight, targetReps: "1" }),
    ).toEqual({ targetWeightLbs: GOAL_FIELD_ERRORS.targetWeightLbs });
  });

  it("rejects a weight above the column limit with its own message (OVE-135)", () => {
    expect(
      errorsFor({ exerciseId: EX, targetWeightLbs: "10000", targetReps: "1" }),
    ).toEqual({ targetWeightLbs: WEIGHT_MESSAGES.tooLarge });
  });

  it.each([
    ["missing", ""],
    ["zero", "0"],
    ["negative", "-1"],
    ["non-whole", "2.5"],
    ["above the limit", "1001"],
    ["non-numeric", "five"],
  ])("rejects %s reps", (_label, reps) => {
    expect(
      errorsFor({ exerciseId: EX, targetWeightLbs: "315", targetReps: reps }),
    ).toEqual({ targetReps: GOAL_FIELD_ERRORS.targetReps });
  });

  it("reads only the four goal fields from a form — no date, note, or e1RM", () => {
    const fd = new FormData();
    fd.set("exerciseId", EX);
    fd.set("targetWeightLbs", "315");
    fd.set("targetReps", "1");
    fd.set("targetDate", "2027-01-01");
    fd.set("targetE1rm", "999");
    const raw = goalInputFromFormData(fd);
    expect(Object.keys(raw).sort()).toEqual(
      ["exerciseId", "gymId", "targetReps", "targetWeightLbs"].sort(),
    );
  });

  it("Weight Units: the unit-aware form reads the target with its own unit", () => {
    const fd = new FormData();
    fd.set("exerciseId", EX);
    fd.set("targetWeight", "102.5");
    fd.set("targetWeightUnit", "kg");
    fd.set("targetReps", "5");
    fd.set("targetWeightLbs", "999");
    const raw = goalInputFromFormData(fd);
    expect(raw).toEqual({
      exerciseId: EX,
      gymId: "",
      targetWeight: { value: "102.5", unit: "kg" },
      targetReps: "5",
    });
    const parsed = parseGoalInput(raw);
    expect(parsed.ok && parsed.value.targetWeightKg).toBe(102.5);
    // An unknown unit is refused under the field, never read as pounds.
    fd.set("targetWeightUnit", "stone");
    expect(parseGoalInput(goalInputFromFormData(fd))).toMatchObject({
      ok: false,
      details: { targetWeight: expect.any(String) },
    });
  });
});
