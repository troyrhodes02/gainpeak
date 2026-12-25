import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { MeDto } from "@overload/shared/contracts/account";
import {
  DEFAULT_WEIGHT_UNIT,
  isWeightUnit,
  type WeightUnit,
} from "@overload/shared/units/weight-unit";
import { QUERY_KEYS, refreshForWeightUnit } from "../api/queries";

/**
 * Weight Units on the iPhone (A4c spec §8.2, design Screen 2; GainPeak
 * E8c-2). The account's unit is the server's `MeDto.weightUnit`, the only
 * authority (RD-U11). Screens read it from the `me` cache, which the root
 * gate keeps loaded and refetches on foreground, so a choice made on the
 * web reaches the phone the next time it comes to the front. A screen shows
 * `dto[unit]` from the per-unit fields and never converts a stored weight
 * itself (RD-U10). Display only: every weight the app sends travels with its
 * own unit (`WeightInput`), never interpreted by this preference.
 */

/** The unit in a `me` answer; pounds until it says otherwise (an older server). */
export function weightUnitOf(me: MeDto | undefined | null): WeightUnit {
  const unit = me?.weightUnit;
  return isWeightUnit(unit) ? unit : DEFAULT_WEIGHT_UNIT;
}

/**
 * The unit `me` holds right now, for screens. A passive read of the cache
 * (no request of its own): the root gate owns the `me` query.
 */
export function useWeightUnit(): WeightUnit {
  const client = useQueryClient();
  const subscribe = useCallback(
    (onChange: () => void) => client.getQueryCache().subscribe(onChange),
    [client],
  );
  const read = useCallback(
    () => weightUnitOf(client.getQueryData<MeDto>(QUERY_KEYS.me)),
    [client],
  );
  return useSyncExternalStore(subscribe, read, read);
}

/**
 * Refresh every account read when the unit changes, wherever it changed:
 * Settings → Units here, or on the web and seen at the next `GET /me`
 * (spec §17 "Choosing kg on the web shows kg on the iPhone after its next
 * GET /me"). Mounted once, by the root gate, with the unit its `me` holds
 * (undefined while signed out, which forgets the last one, so the next
 * account's first answer never counts as a change).
 */
export function useWeightUnitRefresh(unit: WeightUnit | undefined): void {
  const client = useQueryClient();
  const seen = useRef<WeightUnit | undefined>(unit);
  useEffect(() => {
    const before = seen.current;
    seen.current = unit;
    if (before !== undefined && unit !== undefined && before !== unit) {
      void refreshForWeightUnit(client);
    }
  }, [client, unit]);
}
