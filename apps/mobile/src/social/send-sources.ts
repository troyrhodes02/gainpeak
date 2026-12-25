import type { HistoryMonthDto } from "@overload/shared/contracts/history";
import type {
  PlanLibraryDto,
  PlanOverviewDto,
  SessionSummaryDto,
} from "@overload/shared/contracts/plan";
import type { WorkoutShareKindValue } from "@overload/shared/enums";
import { formatPlanDate } from "@overload/shared/plan/calendar";
import { blockMetaLine, orderBlocks } from "@overload/shared/profile/blocks";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { plural } from "@overload/shared/words";

/** One thing the lifter can send from a person's profile (design §6.10). */
export type SendSourceItem = {
  /** The shipped invitation kind it is sent as. */
  kind: WorkoutShareKindValue;
  /** The lifter's own session, logged workout or block id. */
  sourceId: string;
  title: string;
  subtitle: string;
};

/** The picker's three sections; an empty one is omitted. */
export type SendSources = {
  /** The active block's sessions, sent as a workout (template). */
  thisBlock: SendSourceItem[];
  /** Finished workouts of this and last month, newest first, as the structure. */
  recent: SendSourceItem[];
  /** Active, draft and archived blocks, sent as a block. */
  blocks: SendSourceItem[];
};

/** At most ten recent workouts (design §6.10). */
export const RECENT_SEND_MAX = 10;

/** The sections in order, with their titles (design §6.10). */
export const SEND_SECTIONS = [
  ["thisBlock", PROFILE_COPY.thisBlocksWorkouts],
  ["recent", PROFILE_COPY.recentWorkouts],
  ["blocks", PROFILE_COPY.blocksSection],
] as const;

/**
 * Overload 2.0 B — the send picker's sources on the iPhone (spec §8.4,
 * §11.1; RD-B-16, RD-B-42, RD-B-60), built from the shipped owner-only
 * reads the spec names: `GET /plan` (the active block's sessions),
 * `GET /history/calendar` (this month and, when it exists, the one before)
 * and `GET /mesocycles` (the plan library). The same sections, order and
 * subtitles as the web's `listSendSources`. Nothing here is about the
 * recipient, so the list is the same for everyone the lifter can open:
 * whether a person accepts workouts shows only as the shipped refusal after
 * a confirmed send. The server re-reads the chosen source through the
 * sender's own scoped client when it builds the snapshot.
 */
export function sendSourcesOf({
  plan,
  months,
  library,
}: {
  plan: PlanOverviewDto;
  months: readonly (HistoryMonthDto | null | undefined)[];
  library: PlanLibraryDto;
}): SendSources {
  // Scheduled days Monday → Sunday, then the unscheduled sessions. A session
  // with no exercises can't be sent (the shipped snapshot refuses it), so it
  // is not offered (RD-B-60).
  const sessions: SessionSummaryDto[] = plan.block
    ? [
        ...plan.block.template.filter(
          (s): s is SessionSummaryDto => s !== null,
        ),
        ...plan.block.unscheduled,
      ]
    : [];
  // `template` is the same Monday-indexed week the web's `listSendSources`
  // reads (`getMesocycleWeek`), one session per day, so the list matches it
  // item for item (RD-B-130).
  const thisBlock = sessions
    .filter((s) => s.exerciseCount > 0)
    .map((s) => ({
      kind: "template" as const,
      sourceId: s.id,
      title: s.name,
      subtitle: plural(s.exerciseCount, "exercise", "exercises"),
    }));

  const recent = finishedWorkouts(months)
    .slice(0, RECENT_SEND_MAX)
    .map((w) => ({
      kind: "structure" as const,
      sourceId: w.loggedSessionId,
      title: w.sessionName,
      subtitle: formatPlanDate(w.dateIso),
    }));

  const blocks = orderBlocks(library).map((b) => ({
    kind: "block" as const,
    sourceId: b.id,
    title: b.name,
    subtitle: blockMetaLine(b, library.today, undefined),
  }));

  return { thisBlock, recent, blocks };
}

/** Whether the lifter has anything at all to send. */
export function hasSendSources(s: SendSources): boolean {
  return s.thisBlock.length + s.recent.length + s.blocks.length > 0;
}

/** A source's key (also how focus finds its row again). */
export function sourceKey(item: SendSourceItem): string {
  return `${item.kind}:${item.sourceId}`;
}

/** The months' finished workouts, newest first, each once. */
function finishedWorkouts(
  months: readonly (HistoryMonthDto | null | undefined)[],
): { loggedSessionId: string; sessionName: string; dateIso: string }[] {
  const seen = new Set<string>();
  const out: {
    loggedSessionId: string;
    sessionName: string;
    dateIso: string;
  }[] = [];
  for (const m of months) {
    if (!m) continue;
    for (const day of m.days) {
      for (const e of day.entries) {
        if (e.type !== "workout" || e.loggedSessionId === null) continue;
        if (e.state !== "complete" || seen.has(e.loggedSessionId)) continue;
        seen.add(e.loggedSessionId);
        out.push({
          loggedSessionId: e.loggedSessionId,
          sessionName: e.sessionName,
          dateIso: day.dateIso,
        });
      }
    }
  }
  // Stable: within a date, the calendar's own order is kept.
  return out.sort((a, b) =>
    a.dateIso === b.dateIso ? 0 : a.dateIso < b.dateIso ? 1 : -1,
  );
}
