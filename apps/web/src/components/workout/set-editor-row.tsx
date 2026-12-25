"use client";

import type { RefObject } from "react";
import type { EquipmentValue } from "@overload/shared/exercises/taxonomy";
import {
  REPS_STEP_LABEL,
  stepSpoken,
} from "@overload/shared/logging/increments";
import {
  setEntryFieldEm,
  setEntryNumeralSize,
} from "@overload/shared/design/set-entry";
import { unitLabel, unitSpokenName } from "@overload/shared/units/format";
import type { WeightUnit } from "@overload/shared/units/weight-unit";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/layered/card";
import { RirPicker } from "@/components/logging/rir-picker";
import { StepChip, StepperPill } from "@/components/workout/set-steppers";
import { cn } from "@/lib/utils";

/**
 * The inline set editor's weight and reps box (UX-02, RD-E-40; GainPeak
 * design.md §3.6, §6.4; `set-field` in globals.css): one 62 px box, radius
 * 14, the same whether focused or not. Focus adds only a 1.5 px inset ring
 * (an inset shadow) in the full-strength `ring` (4.73:1 on the dark focused
 * fill, 3.44:1 on the light one), which takes no layout, so focus moves
 * nothing;
 * the unfocused 1 px underline hides on focus. The number and its unit sit
 * on one baseline in an inner row centred in the box. This box replaces the
 * global outline (the input switches it off); forced colors drop shadows,
 * so there the label draws the usual outline in
 * `Highlight`.
 */
const SET_FIELD_FRAME =
  "set-field mx-2 mb-1.5 forced-colors:has-[:focus-visible]:outline-2 forced-colors:has-[:focus-visible]:outline-offset-2 forced-colors:has-[:focus-visible]:outline-[Highlight]";

/** The number box's inner row: the numeral and its unit on one baseline. */
const SET_FIELD_ROW = "flex min-w-0 items-baseline justify-center gap-[5px]";

/**
 * The typed numeral's style (UX-02): the display size stepped down by the
 * value's length (46, 40, 34, 30; shared with the iPhone), a line box equal
 * to the font size so the glyphs centre in the box, and a width that fits
 * the value (or, empty, its placeholder) so the unit sits beside it. The box is a size container, so a
 * box narrower than the value's room at its step (a narrow phone, a long
 * unit) steps the numeral further down instead of clipping it: `reserve` is
 * the unit (15 px "lb" 14, "reps" 31), its 5 px gap and 4 px each side.
 * Browser zoom scales it with the box.
 */
function numeralStyle(
  value: string,
  unit: WeightUnit | "reps",
  placeholder = "",
) {
  const em = setEntryFieldEm(value, placeholder);
  // The unit's width at 15 px: "lb" 14, "kg" 18, "reps" 31.
  const unitWidth = unit === "lb" ? 14 : unit === "kg" ? 18 : 31;
  const reserve = unitWidth + 5 + 8;
  return {
    fontSize: `min(${setEntryNumeralSize(value)}px, calc((100cqw - ${reserve}px) / ${em.toFixed(3)}))`,
    width: `${em.toFixed(3)}em`,
  };
}

/** The numeral's classes: 500, −0.04em, tabular, centred, no padding. */
const SET_FIELD_INPUT =
  "min-w-0 bg-transparent p-0 text-center leading-none font-medium tracking-[-0.04em] tabular-nums outline-none aria-disabled:opacity-50";

export type SetEditorError = { message: string; field: "weight" | "reps" };

/**
 * The active set's editor (Faster Logging UX R4; GainPeak design.md §6.4):
 * the weight and reps boxes with their − step + pills, the offer's caption,
 * the one-tap Use, RIR and the inline error. A view: every value and every
 * change belongs to the exercise card, so the design-system gallery can
 * draw it (in kilograms too, A4c §8.4) without the card's server action.
 */
export function SetEditorRow({
  setNumber,
  extra,
  hint,
  needsWeight,
  unit,
  equipment,
  weightValue,
  repsValue,
  rir,
  weightStep,
  weightTargets,
  repsTargets,
  caption,
  captionId,
  use,
  error,
  errorId,
  saving,
  weightRef,
  repsRef,
  onWeightChange,
  onRepsChange,
  onRirChange,
  onStepChange,
  onWeightFocusChange,
  onSubmit,
}: {
  setNumber: number;
  extra: boolean;
  /** "Type a weight", "Pre-filled from last time", …; null for none. */
  hint: string | null;
  needsWeight: boolean;
  unit: WeightUnit;
  equipment: EquipmentValue | null | undefined;
  weightValue: string;
  repsValue: string;
  rir: number | null;
  weightStep: number;
  /** The box's text one step down and up; null where a step is refused. */
  weightTargets: { down: string | null; up: string | null };
  repsTargets: { down: string | null; up: string | null };
  /** The offer's caption under the boxes; null when not shown. */
  caption: string | null;
  captionId: string;
  /** The server's number as a one-tap choice for the unsaved box. */
  use: { label: string; value: string } | null;
  error: SetEditorError | undefined;
  errorId: string;
  saving: boolean;
  weightRef?: RefObject<HTMLInputElement | null>;
  repsRef?: RefObject<HTMLInputElement | null>;
  onWeightChange: (value: string) => void;
  onRepsChange: (value: string) => void;
  onRirChange: (rir: number | null) => void;
  onStepChange: (step: number) => void;
  onWeightFocusChange: (focused: boolean) => void;
  onSubmit: () => void;
}) {
  return (
    <Panel current data-no-swipe className="my-0.5">
      <form
        noValidate
        aria-label={`Set ${setNumber}`}
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2 px-1 text-[13.5px] leading-[18px]">
          <p className="font-semibold text-accent-text">
            Set {setNumber}
            {extra ? " · extra" : ""} · Now
          </p>
          {hint ? <p className="text-text-secondary">{hint}</p> : null}
        </div>
        {/* UX-02: weight and reps are symmetrical (1fr 1fr). */}
        <div
          className={cn(
            "-mt-0.5 grid gap-2",
            needsWeight ? "grid-cols-2" : "grid-cols-1",
          )}
        >
          {needsWeight ? (
            <div className="min-w-0">
              <label className={SET_FIELD_FRAME}>
                <span className={SET_FIELD_ROW}>
                  <input
                    ref={weightRef}
                    aria-label={`Set ${setNumber} weight in ${unitSpokenName(unit)}`}
                    aria-describedby={
                      [caption !== null ? captionId : "", error ? errorId : ""]
                        .filter(Boolean)
                        .join(" ") || undefined
                    }
                    aria-invalid={error?.field === "weight" || undefined}
                    inputMode="decimal"
                    enterKeyHint="next"
                    autoComplete="off"
                    className={SET_FIELD_INPUT}
                    // Sized to its digits, so the unit sits beside the
                    // number (design §9.4), and stepped down by length
                    // so "9999.99" fits (UX-02).
                    style={numeralStyle(weightValue, unit)}
                    value={weightValue}
                    // Read-only, not disabled, while saving: disabling the
                    // focused field would blur it and drop the phone
                    // keyboard (R13; review of #76).
                    readOnly={saving}
                    aria-disabled={saving || undefined}
                    onFocus={(e) => {
                      onWeightFocusChange(true);
                      // An offered weight is selected, so typing replaces it.
                      const el = e.currentTarget;
                      el.select();
                      requestAnimationFrame(() => {
                        if (document.activeElement === el) el.select();
                      });
                    }}
                    onBlur={() => onWeightFocusChange(false)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        repsRef?.current?.focus();
                      }
                    }}
                    onChange={(e) => onWeightChange(e.target.value)}
                  />
                  <span
                    aria-hidden
                    className="text-[15px] font-medium text-text-secondary"
                  >
                    {unitLabel(unit)}
                  </span>
                </span>
              </label>
              <StepperPill
                decreaseLabel={`Decrease weight by ${stepSpoken(weightStep, unit)}`}
                increaseLabel={`Increase weight by ${stepSpoken(weightStep, unit)}`}
                canDecrease={weightTargets.down !== null}
                canIncrease={weightTargets.up !== null}
                disabled={saving}
                onDecrease={() => {
                  const v = weightTargets.down;
                  if (v !== null) onWeightChange(v);
                }}
                onIncrease={() => {
                  const v = weightTargets.up;
                  if (v !== null) onWeightChange(v);
                }}
              >
                <StepChip
                  equipment={equipment}
                  unit={unit}
                  step={weightStep}
                  onChange={onStepChange}
                  disabled={saving}
                />
              </StepperPill>
            </div>
          ) : null}
          <div className="min-w-0">
            <label className={SET_FIELD_FRAME}>
              <span className={SET_FIELD_ROW}>
                <input
                  ref={repsRef}
                  aria-label={`Set ${setNumber} reps`}
                  aria-describedby={error ? errorId : undefined}
                  aria-invalid={error?.field === "reps" || undefined}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  enterKeyHint="done"
                  autoComplete="off"
                  placeholder="–"
                  className={cn(
                    SET_FIELD_INPUT,
                    "placeholder:font-normal placeholder:text-text-secondary/60",
                  )}
                  style={numeralStyle(repsValue, "reps", "–")}
                  value={repsValue}
                  readOnly={saving}
                  aria-disabled={saving || undefined}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      onSubmit();
                    }
                  }}
                  onChange={(e) => onRepsChange(e.target.value)}
                />
                <span
                  aria-hidden
                  className="text-[15px] font-medium text-text-secondary"
                >
                  reps
                </span>
              </span>
            </label>
            <StepperPill
              decreaseLabel="One rep fewer"
              increaseLabel="One rep more"
              canDecrease={repsTargets.down !== null}
              canIncrease={repsTargets.up !== null}
              disabled={saving}
              onDecrease={() => {
                const v = repsTargets.down;
                if (v !== null) onRepsChange(v);
              }}
              onIncrease={() => {
                const v = repsTargets.up;
                if (v !== null) onRepsChange(v);
              }}
            >
              <span className="text-[13.5px] font-medium whitespace-nowrap text-text-secondary">
                {REPS_STEP_LABEL}
              </span>
            </StepperPill>
          </div>
        </div>
        {caption !== null ? (
          <p id={captionId} className="text-[13px] text-text-secondary">
            {caption}
          </p>
        ) : null}
        {use ? (
          // The lifter's choice, never automatic: it fills this
          // unsaved box only (nothing is saved, focus stays put).
          <Button
            type="button"
            variant="link"
            className="h-11 px-0.5"
            onClick={() => onWeightChange(use.value)}
          >
            {use.label}
          </Button>
        ) : null}
        <RirPicker
          label={`Set ${setNumber} RIR (reps in reserve, optional)`}
          value={rir}
          help
          disabled={saving}
          onChange={onRirChange}
        />
        {error ? (
          <p
            id={errorId}
            role="alert"
            className="text-[13px] text-destructive-text"
          >
            {error.message}
          </p>
        ) : null}
      </form>
    </Panel>
  );
}
