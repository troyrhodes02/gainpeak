"use client";

import type { GoalDetailDto } from "@overload/shared/contracts/goals";
import type { ExerciseRecordsDto } from "@overload/shared/progression/history-types";
import { SectionLabel } from "@/components/layered/section-label";
import { GroupedList } from "@/components/layered/grouped-list";
import { LayeredCard } from "@/components/layered/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UnitsTiles } from "@/components/settings/units-tiles";
import { SetEditorRow } from "@/components/workout/set-editor-row";
import { StepOptions } from "@/components/workout/set-steppers";
import { LoggedAsLine } from "@/components/logging/logged-as-line";
import { ExerciseRecords } from "@/components/exercises/history/exercise-records";
import { ActiveGoalView } from "@/components/goals/goal-detail-active";

/**
 * Weight Units in kilograms (A4c spec §8.4; GainPeak E8c-1, preview §5), for
 * the Playwright baselines: Settings → Units with Kilograms selected, the
 * inline set editor in kilograms, the step sheet open on kilogram steps,
 * Edit set's "Logged as 225 lb" line, and records and goal detail read in
 * kilograms. Static mock content drawn through the shipped views (no data
 * module, no server action: the live components own those), with handlers
 * that do nothing.
 */
const noop = () => {};

const lb = (lbs: number, kg: number) => ({ lb: lbs, kg, unit: "lb" as const });
const kgTyped = (lbs: number, kg: number) => ({
  lb: lbs,
  kg,
  unit: "kg" as const,
});

const RECORDS: ExerciseRecordsDto = {
  kind: "loaded",
  bestSet: {
    weightLbs: 180,
    weight: lb(180, 81.65),
    reps: 8,
    dateIso: "2026-12-10",
    dateLabel: "Dec 10",
  },
  bestE1rm: 228,
  bestE1rmByUnit: { lb: 228, kg: 103 },
  heaviest: {
    weightLbs: 220.46,
    weight: kgTyped(220.46, 100),
    reps: 3,
    dateIso: "2026-12-03",
    dateLabel: "Dec 3",
  },
  repRecords: [
    {
      weightLbs: 220.46,
      weight: kgTyped(220.46, 100),
      reps: 3,
      dateIso: "2026-12-03",
      dateLabel: "Dec 3",
    },
    {
      weightLbs: 180,
      weight: lb(180, 81.65),
      reps: 8,
      dateIso: "2026-12-10",
      dateLabel: "Dec 10",
    },
  ],
};

const GOAL: Extract<GoalDetailDto, { kind: "active" }> = {
  kind: "active",
  goalId: "gallery-kg-goal",
  exerciseId: "gallery-kg-bench",
  exerciseName: "Barbell Bench Press",
  exerciseArchived: false,
  gymId: null,
  gymName: null,
  gymArchived: false,
  targetWeightLbs: 264.55,
  targetWeight: kgTyped(264.55, 120),
  targetReps: 5,
  targetLabel: "120 kg × 5",
  createdAtIso: "2026-12-17T15:00:00.000Z",
  createdLabel: "Dec 17, 2026",
  percent: 73,
  targetE1rm: 309,
  targetE1rmByUnit: { lb: 309, kg: 140 },
  best: {
    e1rm: 228,
    e1rmByUnit: { lb: 228, kg: 103 },
    weightLbs: 180,
    weight: lb(180, 81.65),
    reps: 8,
    dateIso: "2026-12-10",
    dateLabel: "Thu, Dec 10",
  },
};

function Block({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid content-start gap-2">
      <p className="text-[13px] text-text-secondary">{title}</p>
      {children}
    </div>
  );
}

export function UnitsGallery() {
  return (
    <section className="space-y-3" data-gallery="weight-units">
      <SectionLabel>Weight units in kilograms (A4c)</SectionLabel>
      <div className="grid gap-8 lg:grid-cols-2">
        <Block title="Settings → Units, Kilograms selected">
          <GroupedList>
            <UnitsTiles selected="kg" failed={false} spoken="" />
          </GroupedList>
        </Block>

        <Block title="Set editor in kilograms (last time 180 lb, called up)">
          <LayeredCard hero className="px-3.5 pt-4 pb-2.5">
            <SetEditorRow
              setNumber={1}
              extra={false}
              hint="Pre-filled from last time"
              needsWeight
              unit="kg"
              equipment="barbell"
              weightValue="81.65"
              repsValue=""
              rir={null}
              weightStep={2.5}
              weightTargets={{ down: "79.15", up: "84.15" }}
              repsTargets={{ down: null, up: "6" }}
              caption="last time's weight, not adjusted"
              captionId="gallery-kg-offer"
              use={{ label: "Use 84 kg", value: "84" }}
              error={undefined}
              errorId="gallery-kg-error"
              saving={false}
              onWeightChange={noop}
              onRepsChange={noop}
              onRirChange={noop}
              onStepChange={noop}
              onWeightFocusChange={noop}
              onSubmit={noop}
            />
          </LayeredCard>
        </Block>

        <Block title="The step sheet, open on kilogram steps">
          <div className="w-60 rounded-md border border-border bg-popover p-1.5 text-popover-foreground shadow-float">
            <StepOptions
              equipment="barbell"
              unit="kg"
              step={2.5}
              onChoose={noop}
            />
          </div>
        </Block>

        <Block title="Edit set in kilograms, a set logged in pounds">
          <LayeredCard className="space-y-1">
            <Label htmlFor="gallery-kg-edit-weight">Weight (kg)</Label>
            <Input
              id="gallery-kg-edit-weight"
              inputMode="decimal"
              className="mt-1 h-11 tabular-nums"
              defaultValue="102.06"
              aria-describedby="gallery-kg-logged-as"
            />
            <LoggedAsLine
              id="gallery-kg-logged-as"
              stored={lb(225, 102.06)}
              className="mt-1.5"
            />
          </LayeredCard>
        </Block>

        <Block title="Records in kilograms">
          <ExerciseRecords records={RECORDS} unit="kg" scopeName={null} />
        </Block>

        <Block title="Goal detail in kilograms">
          <ActiveGoalView goal={GOAL} unit="kg" />
        </Block>
      </div>
    </section>
  );
}
