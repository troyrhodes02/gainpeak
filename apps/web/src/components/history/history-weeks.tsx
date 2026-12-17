"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { HistoryWeekDto } from "@overload/shared/contracts/history";
import {
  HISTORY_COPY,
  historyBlockLine,
  historyWeekLabel,
} from "@overload/shared/progression/logged-exercise-list";
import { WORKOUT_ARCHIVE_COPY } from "@overload/shared/history/workout-filter";
import { CardioHistoryLine } from "@/components/cardio/cardio-history-line";
import { GroupedList, Row } from "@/components/layered/grouped-list";
import { tourAnchor } from "@/lib/tour/steps";
import { NewBestTag } from "@/components/layered/new-best-tag";
import { Tag } from "@/components/layered/tag";
import { DateColumn } from "./date-column";
import { weekRows } from "./week-rows";

/**
 * History → Workouts' week view (A4 design.md §6 H1; GainPeak 2.0 E5a,
 * RD-E-73): ONE week at a time — this week by default, with its plan
 * (planned, missed, logged, cardio) inside the active block and only what was
 * logged outside it. Earlier week and Later week REPLACE the week shown (they
 * are links: `?week=`), so the accepted week navigation stays while the
 * cumulative "Show the week before" scroll is gone (PAG-01 forbids
 * load-more); the all-time list below the week is the paged archive. The
 * hrefs come from the server page, which keeps the archive's own state in
 * them.
 *
 * Deliberately not keyed by week: it holds no state of its own (each row is
 * keyed by its date, so a new week never reuses an old row's state), and a
 * remount would drop keyboard focus from Earlier week / Later week.
 */
export function WeekBrowser({
  week,
  todayIso,
  selectedId = null,
  selectedWide = false,
  tourRowId = null,
  earlierHref,
  laterHref,
  thisWeekHref,
}: {
  week: HistoryWeekDto;
  todayIso: string;
  /** The workout the desktop detail pane shows (`aria-current`). */
  selectedId?: string | null;
  /** An index route's default detail: marked from 1024 px only. */
  selectedWide?: boolean;
  /** The row the tours' Open a workout step points at, if it is here. */
  tourRowId?: string | null;
  /** The week before (null at the earliest week). */
  earlierHref: string | null;
  /** The week after (null at this week, or the active block's last). */
  laterHref: string | null;
  /** Back to this week (null when this week is shown). */
  thisWeekHref: string | null;
}) {
  const link =
    "inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-[15px] font-medium text-accent-text hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
  return (
    <div className="grid gap-2">
      <WeekSection
        week={week}
        todayIso={todayIso}
        selectedId={selectedId}
        selectedWide={selectedWide}
        tourRowId={tourRowId}
      />
      <nav aria-label="Weeks" className="flex items-center gap-2">
        {earlierHref ? (
          <Link href={earlierHref} className={link}>
            <ChevronLeft
              aria-hidden
              strokeWidth={1.75}
              className="size-[18px]"
            />
            {WORKOUT_ARCHIVE_COPY.earlierWeek}
          </Link>
        ) : null}
        <span className="flex-1" />
        {thisWeekHref ? (
          <Link href={thisWeekHref} className={link}>
            {WORKOUT_ARCHIVE_COPY.backToThisWeek}
          </Link>
        ) : null}
        {laterHref ? (
          <Link href={laterHref} className={link}>
            {WORKOUT_ARCHIVE_COPY.laterWeek}
            <ChevronRight
              aria-hidden
              strokeWidth={1.75}
              className="size-[18px]"
            />
          </Link>
        ) : null}
      </nav>
    </div>
  );
}

/** One week: its section label, block line, and rows (or its empty line). */
export function WeekSection({
  week,
  todayIso,
  selectedId,
  selectedWide = false,
  tourRowId = null,
}: {
  week: HistoryWeekDto;
  todayIso: string;
  selectedId: string | null;
  selectedWide?: boolean;
  /** The row the tours' Open a workout step points at, if it is here. */
  tourRowId?: string | null;
}) {
  const rows = weekRows(week, todayIso);
  const label = historyWeekLabel(week, todayIso);
  const headingId = `week-${week.weekStart}`;
  return (
    <section aria-labelledby={headingId} className="grid gap-2">
      <div className="px-1">
        <h2
          id={headingId}
          className="text-[17px] leading-[22px] font-medium tracking-[-0.01em] text-foreground"
        >
          {label}
        </h2>
        <p className="mt-0.5 text-[13.5px] leading-[18px] text-text-secondary">
          {historyBlockLine(week.view)}
        </p>
      </div>
      {rows.length === 0 ? (
        <p className="layered-card rounded-card px-4 py-4 text-[15px] text-text-secondary">
          {week.view.kind === "active"
            ? HISTORY_COPY.emptyActiveWeek
            : HISTORY_COPY.emptyWeek}
        </p>
      ) : (
        <GroupedList>
          {rows.map((r) => {
            const lead = (
              <DateColumn
                dateIso={r.dateIso}
                blank={!r.firstOfDay}
                accent={
                  r.kind === "workout" && r.isToday && r.state === "upcoming"
                }
              />
            );
            if (r.kind === "cardio") {
              return (
                <li key={r.key}>
                  {r.entry ? (
                    <CardioHistoryLine entry={r.entry} lead={lead} />
                  ) : (
                    <div className="flex min-h-11 items-center gap-3 px-4 py-3">
                      <span className="shrink-0">{lead}</span>
                      <span className="grid min-w-0 flex-1 gap-0.5">
                        <span className="text-[15px] leading-5 font-medium">
                          Cardio
                        </span>
                        <span className="text-[13.5px] leading-[18px] text-text-secondary tabular-nums">
                          {r.type} · {r.durationMin} min
                        </span>
                      </span>
                    </div>
                  )}
                </li>
              );
            }
            return (
              <Row
                key={r.key}
                href={r.openable ? `/history/${r.loggedSessionId}` : undefined}
                selected={
                  selectedId !== null && r.loggedSessionId === selectedId
                    ? selectedWide
                      ? "wide"
                      : true
                    : false
                }
                label={r.spoken}
                data={
                  tourRowId !== null && r.loggedSessionId === tourRowId
                    ? tourAnchor("history-first-row")
                    : undefined
                }
                lead={lead}
                title={r.name}
                titleClassName={
                  r.isToday && r.state === "upcoming"
                    ? "text-accent-text"
                    : undefined
                }
                subtitle={r.meta}
                trail={
                  r.newBest ? (
                    <NewBestTag />
                  ) : r.chip ? (
                    <Tag tone="neutral">{r.chip}</Tag>
                  ) : undefined
                }
              />
            );
          })}
        </GroupedList>
      )}
    </section>
  );
}

/** A quiet skeleton row in the week's shape (static under Reduce Motion). */
export function WeekSkeleton({ rows = 1 }: { rows?: number }) {
  return (
    <div aria-hidden className="layered-card grid rounded-card">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 px-4 py-3 [&+&]:border-t [&+&]:border-edge"
        >
          <span className="block size-9 rounded-control bg-surface-inset" />
          <span className="grid flex-1 gap-1.5">
            <span className="block h-3.5 w-1/2 rounded-md bg-surface-inset" />
            <span className="block h-3 w-3/4 rounded-md bg-surface-inset" />
          </span>
        </div>
      ))}
    </div>
  );
}
