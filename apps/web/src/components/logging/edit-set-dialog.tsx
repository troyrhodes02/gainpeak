"use client";

import { REPS_MESSAGES } from "@overload/shared/logging/reps";
import { checkWeight } from "@overload/shared/logging/weight";
import type { WeightDto, WeightInput } from "@overload/shared/contracts/units";
import { setWeightIn } from "@overload/shared/units/dto";
import {
  formatStoredWeightWithUnit,
  unitLabel,
} from "@overload/shared/units/format";
import type { WeightUnit } from "@overload/shared/units/weight-unit";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { editLoggedSetAction } from "@/app/(app)/history/actions";
import { RirPicker } from "@/components/logging/rir-picker";

/**
 * Past-log correction (design Screen 9; Resolved Decisions 51–54). Weight and
 * reps only; positive-only; no delete; no baseline replay. A bodyweight
 * exercise (requiresExternalWeight false) corrects reps only — there is no
 * weight field and none is sent. Client island.
 *
 * Faster Logging UX (R17): the logging card opens this same dialog from a
 * logged row by passing its own `trigger`; History keeps the default "edit"
 * link. Every open starts from the stored values, never a leftover edit.
 *
 * RIR Logging & Autoregulation (design Screen 3, preview §04; R9): the stored
 * RIR can be changed or cleared. Save sends RIR only when the lifter changed
 * it (null when cleared — "not recorded", never 0); otherwise it is omitted,
 * so an edit to weight or reps never rewrites the stored RIR (review of #81).
 *
 * Weight Units (A4c design Screen 4; GainPeak preview §5 `EditSetSheet`): the
 * weight is shown and typed in the account's unit ("Weight (kg)"). A set
 * typed in the other unit is prefilled converted, with "Logged as 225 lb"
 * under the field. A weight left as shown is sent back exactly as it was
 * entered, in its own unit, so saving reps or RIR never changes how the set
 * is stored; a different weight is sent as typed, with the shown unit.
 */
export function EditSetDialog({
  loggedSetId,
  setNumber,
  exerciseName,
  requiresExternalWeight,
  weightLbs,
  weight: storedWeight,
  unit,
  reps,
  rir,
  trigger,
}: {
  loggedSetId: string;
  setNumber: number;
  exerciseName: string;
  requiresExternalWeight: boolean;
  weightLbs: number | null;
  /** The stored weight in both units and its entered unit (unit-aware reads). */
  weight?: WeightDto | null;
  /** The account's unit: the field's unit. */
  unit: WeightUnit;
  reps: number;
  /** The stored reps in reserve; null = not recorded. */
  rir: number | null;
  /** The element that opens the dialog; defaults to History's "edit" link. */
  trigger?: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const shown = setWeightIn({ weightLbs, weight: storedWeight }, unit);
  const prefill = shown === null ? "" : String(shown);
  // The set was typed in the other unit: say how it was logged.
  const loggedAs =
    storedWeight && storedWeight.unit !== unit
      ? formatStoredWeightWithUnit(
          storedWeight[storedWeight.unit],
          storedWeight.unit,
        )
      : null;
  const [weight, setWeight] = useState(prefill);
  const showLoggedAs = loggedAs !== null && weight.trim() === prefill;
  const [repsValue, setRepsValue] = useState(String(reps));
  const [rirValue, setRirValue] = useState<number | null>(rir);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onOpenChange(next: boolean) {
    if (next) {
      setWeight(prefill);
      setRepsValue(String(reps));
      setRirValue(rir);
      setError(null);
    }
    setOpen(next);
  }

  function save() {
    const w = Number(weight);
    const r = Number(repsValue);
    // A weight left as shown goes back as it was entered (A4c §10.3).
    const untouched = weightLbs !== null && weight.trim() === prefill;
    let typed: WeightInput | null = null;
    if (requiresExternalWeight) {
      if (untouched) {
        typed = storedWeight
          ? { value: storedWeight[storedWeight.unit], unit: storedWeight.unit }
          : { value: weightLbs, unit: "lb" };
      } else {
        // The same rule the server applies (lib/logging/weight.ts, OVE-135),
        // in the field's unit.
        const checked = checkWeight(weight ? w : Number.NaN, unit);
        if (!checked.ok) {
          setError(checked.message);
          return;
        }
        typed = { value: checked.value, unit };
      }
    }
    if (!repsValue || !Number.isInteger(r) || r <= 0) {
      setError(REPS_MESSAGES.required);
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await editLoggedSetAction({
        loggedSetId,
        weight: typed,
        reps: r,
        ...(rirValue !== rir ? { rir: rirValue } : {}),
      });
      if (res.ok) {
        toast.success("Set updated");
        setOpen(false);
        router.refresh();
      } else {
        setError(res.error.message);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        {trigger ?? (
          <button className="text-xs text-muted-foreground underline">
            edit
          </button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Edit set {setNumber} — {exerciseName}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 tabular-nums">
          {requiresExternalWeight ? (
            <div>
              <Label htmlFor={`w-${loggedSetId}`}>
                Weight ({unitLabel(unit)})
              </Label>
              <Input
                id={`w-${loggedSetId}`}
                inputMode="decimal"
                className="mt-1 h-11"
                value={weight}
                aria-describedby={
                  showLoggedAs ? `w-${loggedSetId}-logged-as` : undefined
                }
                onChange={(e) => setWeight(e.target.value)}
              />
              {showLoggedAs ? (
                <p
                  id={`w-${loggedSetId}-logged-as`}
                  className="mt-1.5 text-[13px] text-text-secondary"
                >
                  Logged as {loggedAs}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Bodyweight — reps only.
            </p>
          )}
          <div>
            <Label htmlFor={`r-${loggedSetId}`}>Reps</Label>
            <Input
              id={`r-${loggedSetId}`}
              inputMode="numeric"
              className="mt-1 h-11"
              value={repsValue}
              onChange={(e) => setRepsValue(e.target.value)}
            />
          </div>
          <div>
            <p id={`rir-${loggedSetId}`} className="text-sm font-medium">
              RIR (optional)
            </p>
            <div className="mt-1">
              <RirPicker
                label={`Set ${setNumber} RIR (reps in reserve, optional)`}
                labelledBy={`rir-${loggedSetId}`}
                showLabel={false}
                value={rirValue}
                disabled={pending}
                onChange={setRirValue}
              />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {rirValue === null
                ? "Not recorded."
                : "Tap the selected value to clear."}
            </p>
          </div>
          {error ? (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          ) : null}
          <div className="flex gap-2">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button className="flex-1" onClick={save} disabled={pending}>
              Save
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
