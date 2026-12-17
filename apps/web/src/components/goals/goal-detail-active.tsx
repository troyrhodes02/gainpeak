import type { ReactNode } from "react";
import type { WeightUnit } from "@overload/shared/units/weight-unit";
import type { GoalDetailDto } from "@overload/shared/contracts/goals";
import {
  GOALS_COPY,
  goalBestLine,
  goalDetailLine,
  goalRingLabel,
  goalRingSpoken,
  goalRingValue,
  goalScopeFootnote,
  goalTargetLine,
} from "@overload/shared/goals/goal-card";
import { Panel } from "@/components/layered/card";
import { GroupedList, Row } from "@/components/layered/grouped-list";
import { Ring } from "@/components/layered/ring";
import { Tag } from "@/components/layered/tag";
import { BackLink } from "@/components/plan/plan-bits";
import { exerciseHistoryHref } from "@/lib/progression/history-href";

/*
 * G2 Goal detail's active view (Overload 2.0 A4 design.md §8 G2), with no
 * server action: the Archive goal control comes in as `archive`, so the
 * design-system gallery can draw it in kilograms (A4c §8.4).
 */

export const TARGET =
  "text-[30px] leading-[34px] font-medium tracking-[-0.025em] tabular-nums";

/** The detail ring (design.md G2): 104, its stroke in proportion. */
export const DETAIL_RING = { size: 104, stroke: 7 } as const;

export function historyHref(goal: GoalDetailDto): string {
  // A machine goal carries its gym; a free-weight goal has none.
  return exerciseHistoryHref(
    goal.exerciseId,
    goal.gymId ? { gymId: goal.gymId } : null,
  );
}

export function ArchivedTags({ goal }: { goal: GoalDetailDto }) {
  if (!goal.exerciseArchived && !goal.gymArchived) return null;
  return (
    <span className="flex flex-wrap justify-center gap-1.5">
      {goal.exerciseArchived ? <Tag>Exercise archived</Tag> : null}
      {goal.gymArchived ? <Tag>Gym archived</Tag> : null}
    </span>
  );
}

export function ExerciseHistoryRow({ goal }: { goal: GoalDetailDto }) {
  return (
    <GroupedList>
      <Row
        href={historyHref(goal)}
        title={GOALS_COPY.exerciseHistory}
        titleClassName="text-accent-text"
      />
    </GroupedList>
  );
}

export function ActiveGoalView({
  goal,
  unit,
  archive,
}: {
  goal: Extract<GoalDetailDto, { kind: "active" }>;
  unit: WeightUnit;
  /** The Archive goal control (it carries its server action). */
  archive?: ReactNode;
}) {
  return (
    <section className="grid gap-5">
      <div>
        <BackLink href="/goals" label="Goals" />
      </div>
      <div className="grid justify-items-center gap-3 text-center">
        <h1 className="text-[13.5px] leading-[18px] text-text-secondary">
          {goalDetailLine(goal)}
        </h1>
        <ArchivedTags goal={goal} />
        <div className="py-2">
          <Ring
            value={goalRingValue(goal.percent)}
            label={goalRingLabel(goal.percent)}
            ariaLabel={goalRingSpoken(goal.percent)}
            unmeasured={goal.percent === null}
            size={DETAIL_RING.size}
            stroke={DETAIL_RING.stroke}
          />
        </div>
        <p className={TARGET}>{goal.targetLabel}</p>
        {goal.percent === null ? (
          <p className="text-[13px] text-text-secondary">
            No performance recorded yet
            {goal.gymName ? ` at ${goal.gymName}` : ""}.
          </p>
        ) : null}
      </div>

      <div className="grid gap-2">
        <GroupedList label="Progress">
          {goal.best ? (
            <Row
              title={GOALS_COPY.best}
              subtitle={goalBestLine(goal.best, unit)}
            />
          ) : null}
          <Row
            title={GOALS_COPY.target}
            subtitle={goalTargetLine(
              goal.targetE1rm,
              unit,
              goal.targetE1rmByUnit,
            )}
          />
        </GroupedList>
        <p className="px-1 text-[13px] text-text-secondary">
          {goalScopeFootnote(goal)}
        </p>
      </div>

      {goal.exerciseArchived ? (
        <Panel className="text-[15px]">
          This exercise is archived, so new sessions won&apos;t add to this
          goal. Archive the goal when you&apos;re done with it.
        </Panel>
      ) : goal.gymArchived ? (
        <Panel className="text-[15px]">
          {goal.gymName} is archived. This goal stays measured there; archive it
          when you&apos;re done with it.
        </Panel>
      ) : null}

      <ExerciseHistoryRow goal={goal} />

      {archive ? <div className="flex justify-center">{archive}</div> : null}
    </section>
  );
}
