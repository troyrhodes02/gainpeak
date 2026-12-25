import "server-only";
import type { Prisma } from "@prisma/client";
import type { Account } from "@/lib/data/account";
import { toIsoDate } from "@overload/shared/plan/calendar";
import {
  DEFAULT_PAGE_SIZE,
  clampPageSize,
  pageMeta,
  pageOffset,
} from "@overload/shared/pagination/pager";
import {
  filterRanges,
  monthStartIso,
  type WorkoutFilter,
} from "@overload/shared/history/workout-filter";
import type {
  WorkoutArchiveDto,
  WorkoutArchiveRowDto,
} from "@overload/shared/contracts/history";
import { loggedWorkoutName } from "./snapshot";
import { workingSetCount } from "./queries";

/**
 * History → Workouts, the all-time workout archive (GainPeak 2.0 E5a;
 * RD-E-70, RD-E-71, RD-E-73). Free on every plan. Read-only, account-scoped,
 * and framework-free, so the web page and the mobile API call the same
 * function.
 *
 * - **What is listed:** every finished workout, plus a started one with at
 *   least one saved set (an unfinished workout is history too; an untouched
 *   one has nothing in it), planned and Wing-It, from every block.
 * - **Dated** by the day trained (`performedOn`, the account's calendar day,
 *   stored at UTC midnight), so a month filter is a range of calendar dates
 *   and needs no time-zone arithmetic here (workout-filter.ts).
 * - **Ordered** newest first by that date, then by id, so a page boundary
 *   never splits workouts of one day differently between two reads: no
 *   duplicate and no missing row across pages.
 * - **Bounded:** one COUNT for the total, one page read with `skip`/`take`
 *   (never more than MAX_PAGE_SIZE rows, with their exercises and sets read
 *   by Prisma's batched relation loads, never a query per row), a min/max
 *   aggregate for the year span, one existence probe per year trained, and,
 *   with a year filter, the distinct training days of that year (at most
 *   366) for the Month menu.
 *
 * Offset paging (`skip`/`take`), not keyset: the control jumps to any page
 * number (design.md §10.1), which a keyset cursor can't do, and an account's
 * workouts number in the hundreds, so the skipped rows cost nothing.
 */

/** A workout that belongs in the archive (see above). */
const LISTED: Prisma.LoggedSessionWhereInput = {
  OR: [
    { status: "complete" },
    {
      status: "in_progress",
      loggedExercises: { some: { sets: { some: {} } } },
    },
  ],
};

const utc = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

function rangeWhere(
  ranges: ReturnType<typeof filterRanges>,
): Prisma.LoggedSessionWhereInput {
  if (ranges === null) return {};
  if (ranges.length === 0) return { id: { in: [] } };
  return {
    OR: ranges.map((r) => ({
      performedOn: { gte: utc(r.from), lt: utc(r.to) },
    })),
  };
}

/** What one archive row reads (relations batched by Prisma, no per-row query). */
const ROW_SELECT = {
  id: true,
  kind: true,
  status: true,
  performedOn: true,
  session: { select: { name: true } },
  gym: { select: { name: true } },
  loggedExercises: {
    orderBy: { position: "asc" },
    select: {
      plannedSets: true,
      gym: { select: { name: true } },
      sets: { select: { setNumber: true } },
    },
  },
} satisfies Prisma.LoggedSessionSelect;

function toRow(
  ls: Prisma.LoggedSessionGetPayload<{ select: typeof ROW_SELECT }>,
): WorkoutArchiveRowDto {
  return {
    loggedSessionId: ls.id,
    kind: ls.kind,
    sessionName: loggedWorkoutName(ls),
    gymName:
      ls.gym?.name ??
      ls.loggedExercises.find((le) => le.gym)?.gym?.name ??
      null,
    dateIso: toIsoDate(ls.performedOn),
    state: ls.status === "complete" ? "complete" : "in_progress",
    workingSetCount: ls.loggedExercises.reduce(
      (n, le) => n + workingSetCount(le.sets, le.plannedSets),
      0,
    ),
    exerciseCount: ls.loggedExercises.filter((le) => le.sets.length > 0).length,
  };
}

/** How many workouts You's Workouts section shows (RD-E-72). */
export const RECENT_WORKOUTS_MAX = 4;

/**
 * You → Workouts (GainPeak 2.0 E5b, PROFILE-02; RD-E-72, RD-E-78): the most
 * recent FINISHED workouts (planned and Wing-It, every block; never one in
 * progress), newest first by the day trained and then id, as archive rows.
 * Bounded: one `take` read. History owns the full archive.
 */
export async function listRecentFinishedWorkouts(
  account: Account,
  limit: number = RECENT_WORKOUTS_MAX,
): Promise<WorkoutArchiveRowDto[]> {
  const rows = await account.db.loggedSession.findMany({
    where: { status: "complete" },
    orderBy: [{ performedOn: "desc" }, { id: "desc" }],
    take: limit,
    select: ROW_SELECT,
  });
  return rows.map(toRow);
}

export type WorkoutArchiveQuery = {
  page?: number | null;
  pageSize?: number | null;
  filter?: WorkoutFilter;
};

export async function listWorkoutArchive(
  account: Account,
  query: WorkoutArchiveQuery = {},
): Promise<WorkoutArchiveDto> {
  const db = account.db;
  const filter: WorkoutFilter = query.filter ?? { year: null, month: null };
  const pageSize = clampPageSize(query.pageSize, DEFAULT_PAGE_SIZE);

  const span = await db.loggedSession.aggregate({
    where: LISTED,
    _min: { performedOn: true },
    _max: { performedOn: true },
  });
  const minYear = span._min.performedOn?.getUTCFullYear() ?? null;
  const maxYear = span._max.performedOn?.getUTCFullYear() ?? null;
  const yearSpan =
    minYear !== null && maxYear !== null ? { minYear, maxYear } : null;

  const where: Prisma.LoggedSessionWhereInput = {
    AND: [LISTED, rangeWhere(filterRanges(filter, yearSpan))],
  };

  const yearsToProbe: number[] = [];
  if (yearSpan) {
    for (let y = yearSpan.maxYear; y >= yearSpan.minYear; y--) {
      yearsToProbe.push(y);
    }
  }
  const [total, probes, months] = await Promise.all([
    db.loggedSession.count({ where }),
    Promise.all(
      yearsToProbe.map((y) =>
        db.loggedSession.findFirst({
          where: {
            AND: [
              LISTED,
              {
                performedOn: {
                  gte: utc(monthStartIso(y, 1)),
                  lt: utc(monthStartIso(y + 1, 1)),
                },
              },
            ],
          },
          select: { id: true },
        }),
      ),
    ),
    filter.year !== null
      ? db.loggedSession.findMany({
          where: {
            AND: [
              LISTED,
              {
                performedOn: {
                  gte: utc(monthStartIso(filter.year, 1)),
                  lt: utc(monthStartIso(filter.year + 1, 1)),
                },
              },
            ],
          },
          distinct: ["performedOn"],
          select: { performedOn: true },
        })
      : Promise.resolve(null),
  ]);

  const meta = pageMeta(total, query.page, pageSize);
  const rows =
    total === 0
      ? []
      : await db.loggedSession.findMany({
          where,
          orderBy: [{ performedOn: "desc" }, { id: "desc" }],
          skip: pageOffset(meta),
          take: meta.pageSize,
          select: ROW_SELECT,
        });

  const items = rows.map(toRow);

  return {
    ...meta,
    items,
    filter,
    years: yearsToProbe.filter((_, i) => probes[i] !== null),
    monthsWithWorkouts: months
      ? [...new Set(months.map((m) => m.performedOn.getUTCMonth() + 1))].sort(
          (a, b) => a - b,
        )
      : null,
    hasAnyWorkout: yearSpan !== null,
  };
}
