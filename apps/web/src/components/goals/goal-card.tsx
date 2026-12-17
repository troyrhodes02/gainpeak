import type { WeightUnit } from "@overload/shared/units/weight-unit";
import Link from "next/link";
import type { ActiveGoalDto } from "@overload/shared/contracts/goals";
import {
  GOALS_COPY,
  goalCardMeta,
  goalCardSentence,
  goalContextArchived,
  goalRingLabel,
  goalRingSpoken,
  goalRingValue,
} from "@overload/shared/goals/goal-card";
import { LayeredCard } from "@/components/layered/card";
import { Ring } from "@/components/layered/ring";
import { Tag } from "@/components/layered/tag";

/**
 * The GoalCard (Overload 2.0 design.md §5.2; A4 RD-A4-14, `p3x-rings-*`,
 * `p3t-todayScroll-*`), extracted from Today's goal card and shared by Today
 * and the Goals tab: the ring with the whole percent on one line ("86%", or
 * "—" when nothing is measured, never 0%), "Goal · Exercise" (Balanced: a
 * sentence-case 12.5 label, the target 18/500, the ring 52/4), the target and
 * the current e1RM against the target's (with the gym for a machine goal).
 * An archived exercise or gym is one neutral tag. The whole card opens the
 * goal. Every number arrives from the server.
 */
export function GoalCard({
  goal: g,
  unit,
}: {
  goal: ActiveGoalDto;
  /** Weight Units: the e1RM line reads in the account's unit. */
  unit: WeightUnit;
}) {
  return (
    <Link
      href={`/goals/${g.goalId}`}
      aria-label={goalCardSentence(g, unit)}
      className="block h-full rounded-card"
    >
      <LayeredCard
        data-testid="goal-card"
        className="flex h-full items-center gap-3.5 py-3.5"
      >
        <Ring
          size={52}
          value={goalRingValue(g.percent)}
          label={goalRingLabel(g.percent)}
          ariaLabel={goalRingSpoken(g.percent)}
          unmeasured={g.percent === null}
        />
        <span className="min-w-0 flex-1 space-y-0.5">
          <span className="block truncate text-[12.5px] leading-4 font-medium text-text-secondary">
            Goal · {g.exerciseName}
          </span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[18px] leading-[23px] font-medium tabular-nums">
              {g.targetLabel}
            </span>
            {goalContextArchived(g) ? <Tag>{GOALS_COPY.archived}</Tag> : null}
          </span>
          <span className="block text-[13px] text-text-secondary tabular-nums">
            {goalCardMeta(g, unit)}
          </span>
        </span>
      </LayeredCard>
    </Link>
  );
}
