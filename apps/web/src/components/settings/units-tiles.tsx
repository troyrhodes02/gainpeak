"use client";

import { Weight } from "lucide-react";
import { IconTile } from "@/components/layered/grouped-list";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { unitLabel, unitName } from "@overload/shared/units/format";
import {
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
 * Settings → Units' row as a view (A4c design Screen 1; GainPeak preview §5
 * `UnitsWeb`): the two tiles, the helper, the failure line and the polite
 * announcement. `UnitsSetting` owns the choice and its save; the
 * design-system gallery draws it with Kilograms selected, without the
 * settings action.
 */
export function UnitsTiles({
  selected,
  failed,
  spoken,
  onChoose,
}: {
  selected: WeightUnit;
  failed: boolean;
  spoken: string;
  onChoose?: (value: string) => void;
}) {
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
          onValueChange={onChoose}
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
