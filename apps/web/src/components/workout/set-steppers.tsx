"use client";

import { useState } from "react";
import { Check, ChevronDown, Minus, Plus } from "lucide-react";
import type { EquipmentValue } from "@overload/shared/exercises/taxonomy";
import {
  stepChipLabel,
  stepSpoken,
  stepSuggestionLine,
  weightSteps,
} from "@overload/shared/logging/increments";
import { formatWeightWithUnit } from "@overload/shared/units/format";
import type { WeightUnit } from "@overload/shared/units/weight-unit";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/**
 * The editor's − · middle · + pill (A3 workout design §9.4; Balanced,
 * GainPeak design.md §3.6): a 44 px capsule, `surfaceInset` in dark and
 * `surfaceRaised` in light, with an inset 1 px edge. Each button is
 * 44 px and names what it does. It never takes focus from a field on press
 * (the phone keyboard stays up).
 */
export function StepperPill({
  decreaseLabel,
  increaseLabel,
  onDecrease,
  onIncrease,
  canDecrease,
  canIncrease,
  disabled,
  children,
}: {
  decreaseLabel: string;
  increaseLabel: string;
  onDecrease: () => void;
  onIncrease: () => void;
  canDecrease: boolean;
  canIncrease: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const round =
    "grid size-11 shrink-0 place-items-center rounded-full text-foreground hover:bg-surface-strong disabled:text-text-secondary/50";
  return (
    <div
      data-no-swipe
      className="flex h-11 min-w-0 items-center justify-between rounded-full bg-surface-raised inset-ring inset-ring-edge dark:bg-surface-inset"
    >
      <button
        type="button"
        aria-label={decreaseLabel}
        disabled={disabled || !canDecrease}
        onPointerDown={(e) => e.preventDefault()}
        onClick={onDecrease}
        className={round}
      >
        <Minus aria-hidden className="size-4.5" />
      </button>
      {children}
      <button
        type="button"
        aria-label={increaseLabel}
        disabled={disabled || !canIncrease}
        onPointerDown={(e) => e.preventDefault()}
        onClick={onIncrease}
        className={round}
      >
        <Plus aria-hidden className="size-4.5" />
      </button>
    </div>
  );
}

/**
 * The step chip (OD-13, RD-A3-12): "± 5 ⌄" opens the equipment's steps.
 * Choosing one changes what − and + do; the value in the box never changes.
 * Drawn 32 px tall (Balanced, r3.js 323: `surfaceStrong` in dark, `surface`
 * in light, an inset `edgeStrong` ring, 13.5/600); its tap area is 44 px.
 */
export function StepChip({
  equipment,
  unit,
  step,
  onChange,
  disabled,
}: {
  equipment: EquipmentValue | null | undefined;
  /** Weight Units (A4c design §5.1): the steps are the unit's own plates. */
  unit: WeightUnit;
  step: number;
  onChange: (step: number) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-label={`Weight step, ${stepSpoken(step, unit)}. Change step`}
          className="relative flex h-8 min-w-0 items-center gap-0.5 rounded-[16px] bg-surface pr-[7px] pl-2.5 text-[13.5px] font-semibold whitespace-nowrap tabular-nums inset-ring inset-ring-edge-strong before:absolute before:inset-x-0 before:-inset-y-1.5 before:content-[''] dark:bg-surface-strong"
        >
          {stepChipLabel(step)}
          <ChevronDown
            aria-hidden
            className="size-3 shrink-0 text-text-secondary"
          />
        </button>
      </PopoverTrigger>
      <PopoverContent align="center" className="w-60 p-1.5">
        <StepOptions
          equipment={equipment}
          unit={unit}
          step={step}
          onChoose={(o) => {
            onChange(o);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

/**
 * The step sheet's contents (A4c design §5.1): the unit's caption and its
 * steps as radios, the current one checked. The chip shows it in a popover;
 * the design-system gallery draws it open, in kilograms.
 */
export function StepOptions({
  equipment,
  unit,
  step,
  onChoose,
}: {
  equipment: EquipmentValue | null | undefined;
  unit: WeightUnit;
  step: number;
  onChoose: (step: number) => void;
}) {
  const { options } = weightSteps(equipment, unit);
  return (
    <>
      <p className="px-2.5 pt-1.5 pb-2 text-[13px] text-text-secondary">
        Step for − and +
        <br />
        {stepSuggestionLine(equipment, unit)}
      </p>
      <div role="radiogroup" aria-label="Weight step">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={o === step}
            // Spoken with the unit's word (A4c design §10): "2.5 kilograms".
            aria-label={stepSpoken(o, unit)}
            onClick={() => onChoose(o)}
            className={cn(
              "flex h-11 w-full items-center justify-between rounded-lg px-2.5 text-left text-[15px] tabular-nums hover:bg-surface-raised",
              o === step && "bg-accent-soft text-accent-text",
            )}
          >
            {formatWeightWithUnit(o, unit)}
            {o === step ? <Check aria-hidden className="size-4" /> : null}
          </button>
        ))}
      </div>
    </>
  );
}
