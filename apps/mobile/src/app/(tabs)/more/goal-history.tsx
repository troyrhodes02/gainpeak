import { GoalHistoryScreen } from "../../../goals/GoalHistoryScreen";

/**
 * Goals history in the You stack (Overload 2.0 B design §6.1, §6.3, §7):
 * opened from the Goals reached count and a reached-goal achievement, so
 * Back returns to You. The shipped screen, unchanged; a goal opens in Goals.
 */
export default function YouGoalHistoryRoute() {
  return <GoalHistoryScreen />;
}
