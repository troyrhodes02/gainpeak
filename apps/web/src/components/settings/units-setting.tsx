"use client";

import { startTransition, useState } from "react";
import { Weight } from "lucide-react";
import { updateWeightUnitAction } from "@/app/(app)/settings/actions";
import { IconTile } from "@/components/layered/grouped-list";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { createLatestChoice } from "@overload/shared/appearance/choices";
import { unitLabel, unitName } from "@overload/shared/units/format";
import {
  isWeightUnit,
  WEIGHT_UNITS,
  type WeightUnit,
} from "@overload/shared/units/weight-unit";
import { cn } from "@/lib/utils";

/** The tiles' words: "Pounds (lb)", "Kilograms (kg)" (A4c design Screen 1). */
const tileLabel = (u: WeightUnit) => `${unitName(u)} (${unitLabel(u)})`;

export const UNITS_COPY = {
  title: "Units",
  helper:
    "Weights show and are typed in this unit. Your logged sets don't change.",
  failed: "Couldn't save your units. Try again.",
  spoken: (u: WeightUnit) => `Units: ${unitName(u)}.`,
} as const;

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
    <li>
      <div className="grid gap-2 px-4 py-3">
        <div className="flex items-center gap-3">
          <IconTile icon={Weight} />
          <h2
            id="units-heading"
            className="min-w-0 flex-1 text-[15px] leading-5 font-medium"
          >
            {UNITS_COPY.title}
          </h2>
        </div>
        <RadioGroup
          value={selected}
          onValueChange={choose}
          aria-labelledby="units-heading"
          aria-describedby="units-helper"
          className="grid grid-cols-2 gap-2"
        >
          {WEIGHT_UNITS.map((u) => {
            const on = selected === u;
            return (
              <Label
                key={u}
                data-unit-tile={u}
                className={cn(
                  // Balanced tile (preview §5): 52 tall, radius 16, 15/500;
                  // selected is accentSoft with a 1 px accentEdge ring.
                  "flex min-h-[52px] cursor-pointer items-center gap-2.5 rounded-[16px] px-3.5 text-[15px] leading-5 font-medium text-foreground ring-1 ring-inset transition-colors duration-150 motion-reduce:transition-none",
                  "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                  on
                    ? "bg-accent-soft ring-accent-edge"
                    : "bg-surface-raised ring-edge hover:bg-surface-strong",
                )}
              >
                <RadioGroupItem value={u} className="sr-only" />
                <span
                  aria-hidden
                  className={cn(
                    "size-5 shrink-0 rounded-full bg-surface",
                    on
                      ? "border-[6px] border-primary"
                      : "border-[1.5px] border-input-edge",
                  )}
                />
                {tileLabel(u)}
              </Label>
            );
          })}
        </RadioGroup>
        <p
          id="units-helper"
          className="text-[13.5px] leading-[18px] text-text-secondary"
        >
          {UNITS_COPY.helper}
        </p>
        {failed ? (
          <p
            role="alert"
            className="text-[13px] leading-[18px] text-destructive-text"
          >
            {UNITS_COPY.failed}
          </p>
        ) : null}
        <p aria-live="polite" className="sr-only">
          {spoken}
        </p>
      </div>
    </li>
  );
}
