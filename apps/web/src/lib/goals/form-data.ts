import type { RawGoalInput } from "@overload/shared/goals/validation";

// The web form adapter for the goal parser. FormData is a browser and
// server-action type, so this stays in the web when the parser moved to the
// shared package (Pitch 21b); the iPhone app sends JSON to the API instead.

/**
 * Reads the goal form. Only these fields are ever read. Weight Units (A4c
 * RD-U8): the form sends the typed target as `targetWeight` with its unit in
 * `targetWeightUnit`, read here as `targetWeight: { value, unit }`, so the
 * server never reads the preference to interpret the number. A form without
 * the unit field is the shipped pound form (`targetWeightLbs`).
 */
export function goalInputFromFormData(formData: FormData): RawGoalInput {
  const base = {
    exerciseId: formData.get("exerciseId") ?? "",
    gymId: formData.get("gymId") ?? "",
    targetReps: formData.get("targetReps") ?? "",
  };
  const unit = formData.get("targetWeightUnit");
  if (unit !== null) {
    return {
      ...base,
      targetWeight: { value: formData.get("targetWeight") ?? "", unit },
    };
  }
  return { ...base, targetWeightLbs: formData.get("targetWeightLbs") ?? "" };
}
