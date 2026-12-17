"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  createGoalAction,
  type GoalFormState,
} from "@/app/(app)/goals/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { StickyActions } from "@/components/plan/plan-bits";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { parseGoalInput } from "@overload/shared/goals/validation";
import { unitLabel, unitSpokenName } from "@overload/shared/units/format";
import type { WeightUnit } from "@overload/shared/units/weight-unit";

type Field = "gymId" | "targetWeight" | "targetReps";
const FIELD_ORDER: Field[] = ["gymId", "targetWeight", "targetReps"];

const GYM_REQUIRED = "Choose the gym this goal is measured at.";

/**
 * The goal target form (design Screen 3). Gym (machine/cable only), target
 * weight, target reps — nothing else exists to fill in. The numbers start
 * BLANK, always: Overload never proposes a target (R35, R36). Validation runs
 * inline and again on the server; typed values survive a failed save.
 *
 * Weight Units (A4c design Screen 6): the target is typed in the account's
 * unit and sent with it (`targetWeight` + `targetWeightUnit`), so a kilogram
 * target is stored exactly as typed.
 */
export function GoalTargetForm({
  exerciseId,
  gymVariable,
  gyms,
  defaultGymId,
  unit,
}: {
  exerciseId: string;
  gymVariable: boolean;
  gyms: { id: string; name: string }[];
  defaultGymId: string | null;
  /** The account's unit: the target is typed in it. */
  unit: WeightUnit;
}) {
  const initial: GoalFormState = {
    result: null,
    values: {
      exerciseId,
      gymId: defaultGymId ?? "",
      targetWeight: "",
      targetReps: "",
    },
  };
  const [state, formAction, isPending] = useActionState(
    createGoalAction,
    initial,
  );
  const [gymId, setGymId] = useState(state.values.gymId);
  const [weight, setWeight] = useState(state.values.targetWeight);
  const [reps, setReps] = useState(state.values.targetReps);
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const refs = useRef<Partial<Record<Field, HTMLElement | null>>>({});

  const failed = state.result && !state.result.ok ? state.result.error : null;
  const serverErrors = failed?.details ?? {};
  const errors: Record<string, string> = { ...serverErrors, ...clientErrors };
  const conflictGoalId =
    failed?.code === "conflict" ? failed.details?.existingGoalId : undefined;

  // An unexpected failure (no field details) keeps the numbers and says so.
  useEffect(() => {
    if (failed && !failed.details) {
      toast.error(failed.message, { duration: Infinity });
    }
  }, [failed]);

  function clear(field: Field) {
    setClientErrors((e) => {
      if (!(field in e)) return e;
      const next = { ...e };
      delete next[field];
      return next;
    });
  }

  // Submitted manually (not via `<form action>`) so React's post-action form
  // reset can't clear the Radix Select (same reason as CustomExerciseForm).
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = parseGoalInput({
      exerciseId,
      gymId,
      targetWeight: { value: weight, unit },
      targetReps: reps,
    });
    const details: Record<string, string> = parsed.ok
      ? {}
      : { ...parsed.details };
    if (gymVariable && !gymId) details.gymId = GYM_REQUIRED;
    if (Object.keys(details).length > 0) {
      setClientErrors(details);
      const first = FIELD_ORDER.find((f) => details[f]);
      if (first) refs.current[first]?.focus();
      return;
    }
    setClientErrors({});
    startTransition(() => formAction(new FormData(event.currentTarget)));
  }

  const describedBy = (field: Field) =>
    errors[field] ? `${field}-error` : undefined;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <input type="hidden" name="exerciseId" value={exerciseId} />
      <input type="hidden" name="targetWeightUnit" value={unit} />

      {conflictGoalId ? (
        <Alert role="alert">
          <AlertDescription className="space-y-3">
            <p>{failed?.message}</p>
            <Button asChild variant="outline" className="h-11">
              <Link href={`/goals/${conflictGoalId}`}>View goal</Link>
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {gymVariable ? (
        <div className="space-y-2">
          <Label id="gymId-label">Gym</Label>
          <Select
            name="gymId"
            value={gymId}
            onValueChange={(v) => {
              setGymId(v);
              clear("gymId");
            }}
          >
            <SelectTrigger
              className="h-11 w-full"
              aria-labelledby="gymId-label"
              aria-invalid={Boolean(errors.gymId)}
              aria-describedby={`gymId-help${errors.gymId ? " gymId-error" : ""}`}
              ref={(el) => {
                refs.current.gymId = el;
              }}
            >
              <SelectValue placeholder="Choose a gym" />
            </SelectTrigger>
            <SelectContent>
              {gyms.map((g) => (
                <SelectItem key={g.id} value={g.id}>
                  {g.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p id="gymId-help" className="text-xs text-text-secondary">
            Machine weights differ by gym, so this goal counts sessions at this
            gym only.
          </p>
          <FieldError id="gymId-error" message={errors.gymId} />
        </div>
      ) : null}

      <fieldset className="space-y-2">
        <legend className="text-[12.5px] leading-4 font-medium text-text-secondary">
          Target
        </legend>
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Label htmlFor="targetWeight" className="sr-only">
              Target weight in {unitSpokenName(unit)}
            </Label>
            <Input
              id="targetWeight"
              name="targetWeight"
              inputMode="decimal"
              autoComplete="off"
              className="h-11 pr-9 text-base tabular-nums"
              value={weight}
              onChange={(e) => {
                setWeight(e.target.value);
                clear("targetWeight");
              }}
              aria-invalid={Boolean(errors.targetWeight)}
              aria-describedby={describedBy("targetWeight")}
              ref={(el) => {
                refs.current.targetWeight = el;
              }}
            />
            <span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-text-secondary"
            >
              {unitLabel(unit)}
            </span>
          </div>
          <span aria-hidden className="text-text-secondary">
            ×
          </span>
          <div className="relative flex-1">
            <Label htmlFor="targetReps" className="sr-only">
              Target reps
            </Label>
            <Input
              id="targetReps"
              name="targetReps"
              inputMode="numeric"
              autoComplete="off"
              className="h-11 pr-12 text-base tabular-nums"
              value={reps}
              onChange={(e) => {
                setReps(e.target.value);
                clear("targetReps");
              }}
              aria-invalid={Boolean(errors.targetReps)}
              aria-describedby={describedBy("targetReps")}
              ref={(el) => {
                refs.current.targetReps = el;
              }}
            />
            <span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-text-secondary"
            >
              reps
            </span>
          </div>
        </div>
        <FieldError id="targetWeight-error" message={errors.targetWeight} />
        <FieldError id="targetReps-error" message={errors.targetReps} />
        <FieldError id="exerciseId-error" message={errors.exerciseId} />
      </fieldset>

      {!gymVariable ? (
        <p className="text-xs text-text-secondary">
          Counts your best session at any gym.
        </p>
      ) : null}

      {/* Thumb-reach primary action on phones (at the bottom edge); inline at md+. */}
      <StickyActions>
        <Button type="submit" size="lg" className="w-full" disabled={isPending}>
          {isPending ? "Setting goal…" : "Set goal"}
        </Button>
      </StickyActions>
    </form>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-sm text-destructive-text">
      {message}
    </p>
  );
}
