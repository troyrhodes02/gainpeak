import type { WeightUnit } from "@overload/shared/units/weight-unit";
import Link from "next/link";
import { Archive, CircleCheck, Share2 } from "lucide-react";
import type { GoalDetailDto } from "@overload/shared/contracts/goals";
import { CARD_COPY } from "@overload/shared/cards/copy";
import { GOALS_COPY, goalOutcomeLine } from "@overload/shared/goals/goal-card";
import { Button } from "@/components/ui/button";
import { BackLink, StickyActions } from "@/components/plan/plan-bits";
import { ArchiveGoalButton } from "./archive-goal-button";
import { GoalReachedCard } from "./goal-reached-card";
import {
  ArchivedTags,
  ActiveGoalView,
  ExerciseHistoryRow,
  TARGET,
} from "./goal-detail-active";

/**
 * G2 Goal detail (Overload 2.0 A4 design.md §8 G2, preview `GoalDetail`):
 * an active goal leads with a 104 ring (the whole percent on one line, or
 * "—" before any performance), the target in `title1`, Best and Target rows,
 * the scope footnote, Exercise history and Archive goal (asks first). A
 * reached or archived goal shows its outcome, target and dates, Exercise
 * history, Share achievement for a reached goal, and Set a new goal when the
 * server allows one. Every number arrives from the server.
 */
export function GoalDetailView({
  goal,
  unit,
}: {
  goal: GoalDetailDto;
  /** Weight Units: the Best and Target rows read in the account's unit. */
  unit: WeightUnit;
}) {
  return goal.kind === "active" ? (
    <ActiveGoal goal={goal} unit={unit} />
  ) : (
    <ArchivedGoal goal={goal} />
  );
}

function ActiveGoal({
  goal,
  unit,
}: {
  goal: Extract<GoalDetailDto, { kind: "active" }>;
  unit: WeightUnit;
}) {
  return (
    <ActiveGoalView
      goal={goal}
      unit={unit}
      archive={
        <ArchiveGoalButton
          goalId={goal.goalId}
          exerciseName={goal.exerciseName}
          targetLabel={goal.targetLabel}
        />
      }
    />
  );
}

function ArchivedGoal({
  goal,
}: {
  goal: Extract<GoalDetailDto, { kind: "archived" }>;
}) {
  const reached = goal.outcome === "completed";
  const newGoalHref = goal.unacknowledged ? null : goal.newGoalHref;
  return (
    <section
      className={newGoalHref ? "grid gap-5 pb-24 md:pb-0" : "grid gap-5"}
    >
      <div>
        <BackLink href="/goals/history" label="Goal history" />
      </div>
      {goal.unacknowledged ? (
        <GoalReachedCard
          goalId={goal.goalId}
          exerciseName={goal.exerciseName}
          gymName={goal.gymName}
          targetLabel={goal.targetLabel}
          alreadyReached={goal.alreadyReached}
          newGoalHref={goal.newGoalHref ?? "/goals/new"}
        />
      ) : null}
      <div className="grid justify-items-center gap-2 text-center">
        <h1 className="text-[13.5px] leading-[18px] text-text-secondary">
          {[goal.exerciseName, goal.gymName].filter(Boolean).join(" · ")}
        </h1>
        <ArchivedTags goal={goal} />
        <p className="flex items-center gap-1.5 text-[15px] font-medium text-text-secondary tabular-nums">
          {reached ? (
            <CircleCheck
              aria-hidden
              strokeWidth={2}
              className="size-4 text-accent-text"
            />
          ) : (
            <Archive aria-hidden strokeWidth={2} className="size-4" />
          )}
          {goalOutcomeLine(goal)}
        </p>
        <p className={TARGET}>{goal.targetLabel}</p>
        <p className="text-[13px] text-text-secondary tabular-nums">
          Set {goal.createdLabel}
        </p>
        {/* Shareable Progress Cards (Pitch 28 R1, design §16.2): reached
            goals only. */}
        {reached ? (
          <Button asChild variant="outline" size="sm" className="mt-2">
            <Link
              href={`/cards/goal/${goal.goalId}`}
              aria-description={CARD_COPY.shareAchievementHint}
            >
              <Share2 aria-hidden className="size-4" />
              {CARD_COPY.shareAchievement}
            </Link>
          </Button>
        ) : null}
      </div>

      <ExerciseHistoryRow goal={goal} />

      {newGoalHref ? (
        <StickyActions>
          <Button asChild size="lg" className="w-full md:w-auto">
            <Link href={newGoalHref}>{GOALS_COPY.setNew}</Link>
          </Button>
        </StickyActions>
      ) : null}
    </section>
  );
}
