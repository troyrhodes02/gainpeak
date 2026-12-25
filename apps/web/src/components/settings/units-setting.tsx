"use client";

import { startTransition, useState } from "react";
import { updateWeightUnitAction } from "@/app/(app)/settings/actions";
import { UNITS_COPY, UnitsTiles } from "@/components/settings/units-tiles";
import { createLatestChoice } from "@overload/shared/appearance/choices";
import {
  isWeightUnit,
  type WeightUnit,
} from "@overload/shared/units/weight-unit";

export { UNITS_COPY };

/**
 * Settings → Units (Weight Units, A4c design Screen 1; GainPeak preview §5
 * `UnitsWeb`, Balanced): two tiles, Pounds (lb) and Kilograms (kg), under
 * Appearance in the App group. It renders the row's `<li>`. Choosing a tile
 * is the commit: the tile moves at once and the choice saves in the
 * background through `updateWeightUnitAction`, whose refresh re-renders the
 * app, so every open screen reads the new unit. The last choice wins
 * (`createLatestChoice`), and a failed save puts the tile back to the unit
 * the account holds, with an inline error. No Save button, no toast, no
 * confirmation: nothing is destroyed, and switching back is one tap. The
 * preference is a view: it never changes a logged set, a goal or a call.
 */
export function UnitsSetting({ initial }: { initial: WeightUnit }) {
  const [selected, setSelected] = useState<WeightUnit>(initial);
  const [failed, setFailed] = useState(false);
  const [spoken, setSpoken] = useState("");
  const [choices] = useState(() => createLatestChoice<WeightUnit>(initial));

  function choose(value: string) {
    if (!isWeightUnit(value) || value === selected) return;
    const seq = choices.begin();
    setSelected(value);
    setFailed(false);
    startTransition(async () => {
      let ok = false;
      try {
        ok = (await updateWeightUnitAction(value)).ok;
      } catch {
        ok = false; // the request itself failed (offline, server down)
      }
      const { isLatest, revertTo } = choices.settle(seq, value, ok);
      if (!isLatest) return; // a newer choice decides what the tile shows
      if (revertTo) {
        setSelected(revertTo);
        setFailed(true);
      } else {
        setSpoken(UNITS_COPY.spoken(value));
      }
    });
  }

  return (
    <UnitsTiles
      selected={selected}
      failed={failed}
      spoken={spoken}
      onChoose={choose}
    />
  );
}
