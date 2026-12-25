import type { UpdateWeightUnitResponseDto } from "@overload/shared/contracts/units";
import { updateWeightUnit } from "@/lib/accounts/weight-unit";
import { readJsonObject } from "@/lib/api/mobile/body";
import { apiJson } from "@/lib/api/mobile/errors";
import { mobileRoute } from "@/lib/api/mobile/pipeline";

/**
 * PUT /api/mobile/v1/me/weight-unit: the token's account's weight unit
 * (A4c spec §11.2; RD-U11). An absolute write through the web's
 * updateWeightUnit, so a retry sets the same value again and needs no
 * idempotency key. It writes `profiles.weight_unit` only.
 */
export const PUT = mobileRoute(async ({ account, request }) => {
  const body = await readJsonObject(request, 4 * 1024);
  const result: UpdateWeightUnitResponseDto = {
    weightUnit: await updateWeightUnit(account, body.weightUnit),
  };
  return apiJson(result);
});
