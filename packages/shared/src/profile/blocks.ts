/**
 * Overload 2.0 B — the Blocks section's words and rules (spec §7.5, design
 * §6.4; RD-B-48). Pure: the server and the clients pass in the shipped plan
 * library and the summary's finished-workout counts. GainPeak 2.0 E5b
 * (RD-E-78) retired the Workouts month grid and its tile helpers: You's
 * Workouts are History's archive rows.
 */
import type { MesocycleSummaryDto, PlanLibraryDto } from "../contracts/plan";
import {
  formatMonthDay,
  mesocycleWeekForDate,
  plannedEndDate,
} from "../plan/calendar";
import { plural } from "../words";

/**
 * A Blocks row's meta line (design §6.4):
 *
 * - active: "Week 4 of 6 · Upper/lower · 4 sessions" ("1 session"; the
 *   block's sessions, not scheduled days, RD-B-48). The week runs from the
 *   start date to today and is clamped to 1…L.
 * - draft: "4 weeks · not started".
 * - archived: "Oct 5 – Nov 15 · 6 weeks · 22 workouts", the count omitted
 *   when unknown, the range omitted for a block that never had a start date.
 */
export function blockMetaLine(
  summary: MesocycleSummaryDto,
  todayIso: string,
  finishedWorkouts: number | undefined,
): string {
  const weeks = plural(summary.lengthWeeks, "week", "weeks");
  if (summary.status === "draft") return `${weeks} · not started`;
  if (summary.status === "active") {
    const raw = summary.startDate
      ? (mesocycleWeekForDate(summary.startDate, todayIso) ?? 1)
      : 1;
    const week = Math.min(Math.max(raw, 1), Math.max(summary.lengthWeeks, 1));
    return [
      `Week ${week} of ${summary.lengthWeeks}`,
      summary.splitLabel,
      plural(summary.sessionCount, "session", "sessions"),
    ].join(" · ");
  }
  const parts: string[] = [];
  if (summary.startDate) {
    const end =
      summary.endDate ?? plannedEndDate(summary.startDate, summary.lengthWeeks);
    parts.push(
      `${formatMonthDay(summary.startDate, todayIso)} – ${formatMonthDay(end, todayIso)}`,
    );
  }
  parts.push(weeks);
  if (finishedWorkouts !== undefined)
    parts.push(plural(finishedWorkouts, "workout", "workouts"));
  return parts.join(" · ");
}

/**
 * The Blocks tab's order: the active block, then drafts newest first (the
 * plan library's own order), then archived newest first (latest start date
 * first; the library's order within one date).
 */
export function orderBlocks(lib: PlanLibraryDto): MesocycleSummaryDto[] {
  const archived = [...lib.archived].sort((a, b) =>
    (b.startDate ?? "").localeCompare(a.startDate ?? ""),
  );
  return [...(lib.active ? [lib.active] : []), ...lib.drafts, ...archived];
}
