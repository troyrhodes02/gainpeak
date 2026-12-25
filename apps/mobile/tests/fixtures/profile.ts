import type { LoggedExerciseListItemDto } from "@overload/shared/contracts/exercise-history";
import type {
  HistoryMonthDto,
  WorkoutArchiveRowDto,
} from "@overload/shared/contracts/history";
import type { Paged } from "@overload/shared/pagination/pager";
import type {
  MesocycleSummaryDto,
  PlanLibraryDto,
} from "@overload/shared/contracts/plan";
import type {
  ProfileRecentDto,
  ProfileSummaryDto,
} from "@overload/shared/contracts/profile";
import type {
  FriendsPageDto,
  FriendsResponseDto,
  InvitationSummaryDto,
  InvitationsPageDto,
  InvitationsResponseDto,
  MySocialDto,
  PersonDto,
  SocialCountsDto,
} from "@overload/shared/contracts/social";

/**
 * Overload 2.0 B: your profile's reads, as the iPhone's You tab asks for
 * them (spec §11). Shared by the profile tests and the suites that render
 * the real You route (the tour, Help), so You shows a profile there rather
 * than its failure lines.
 */

export const PROFILE_TODAY = "2026-12-10";

export const MY_SOCIAL: MySocialDto = {
  username: "sam_lifts",
  displayName: "Sam Rivera",
  bio: "Upper/lower, four days a week.",
  discoverable: false,
  incomingShares: "friends",
};

export function lift(
  over: Partial<LoggedExerciseListItemDto> & { exerciseId: string },
): LoggedExerciseListItemDto {
  return {
    name: "Lift",
    isArchived: false,
    kind: "loaded",
    lastIso: "2026-12-03",
    bestSet: { weightLbs: 180, reps: 8, dateIso: "2026-12-03" },
    machine: null,
    newBest: false,
    historyHref: `/history/exercises/${over.exerciseId}`,
    ...over,
  };
}

export const BENCH = lift({
  exerciseId: "e-bench",
  name: "Barbell Bench Press",
});
export const RDL = lift({
  exerciseId: "e-rdl",
  name: "Romanian Deadlift",
  newBest: true,
  bestSet: { weightLbs: 225, reps: 8, dateIso: "2026-12-04" },
});
export const CHEST = lift({
  exerciseId: "e-chest",
  name: "Leverage Chest Press",
  kind: "machine",
  bestSet: { weightLbs: 150, reps: 10, dateIso: "2026-12-01" },
  machine: {
    gymId: "g1",
    gymName: "Northside Strength",
    workingWeightLbs: 150,
  },
  historyHref: "/history/exercises/e-chest?gym=g1",
});
export const PULLUP = lift({
  exerciseId: "e-pull",
  name: "Pull-Up",
  kind: "bodyweight",
  bestSet: { weightLbs: null, reps: 15, dateIso: "2025-11-20" },
});

export const SUMMARY: ProfileSummaryDto = {
  counts: { workouts: 86, friends: 6, goalsReached: 4 },
  achievements: [
    {
      kind: "goal_reached",
      goalId: "goal-1",
      exerciseName: "Barbell Bench Press",
      gymName: null,
      targetWeightLbs: 225,
      targetReps: 5,
      dateIso: "2026-12-02",
    },
    {
      kind: "block_finished",
      mesocycleId: "m-1",
      blockName: "Strength Block 1",
      dateIso: "2026-11-15",
    },
    { kind: "workouts", count: 50, dateIso: "2026-10-12" },
    {
      kind: "first_workout",
      dateIso: "2026-01-05",
      loggedSessionId: "w-first",
    },
  ],
  blockWorkouts: { "m-1": 22 },
  highlights: [RDL, BENCH, CHEST, PULLUP],
};

export function block(
  over: Partial<MesocycleSummaryDto> & { id: string; name: string },
): MesocycleSummaryDto {
  return {
    status: "archived",
    splitType: "custom",
    splitLabel: "Upper/lower",
    startDate: "2026-10-05",
    endDate: "2026-11-15",
    lengthWeeks: 6,
    deloadEveryWeeks: 5,
    sessionCount: 4,
    issueCount: 0,
    ...over,
  };
}
export const ACTIVE = block({
  id: "m-2",
  name: "Strength Block 2",
  status: "active",
  startDate: "2026-11-16",
  endDate: "2026-12-27",
});
export const ARCHIVED = block({ id: "m-1", name: "Strength Block 1" });
export const LIBRARY: PlanLibraryDto = {
  today: PROFILE_TODAY,
  active: ACTIVE,
  drafts: [],
  archived: [ARCHIVED],
};

export function person(
  username: string,
  displayName: string | null,
): PersonDto {
  return { username, displayName, relationship: "incoming" };
}

export const FRIENDS: FriendsResponseDto = {
  friends: [],
  incoming: [person("tess_squats", "Tess Ng"), person("ben_rows", null)],
  outgoing: [],
  blocked: [],
};

export function invitation(
  over: Partial<InvitationSummaryDto> & { id: string },
): InvitationSummaryDto {
  return {
    kind: "block",
    title: "Hypertrophy Base",
    summary: "4 workouts · 6 weeks",
    status: "pending",
    person: {
      username: "jordan_lee",
      displayName: "Jordan Lee",
      relationship: "friends",
    },
    createdAt: "2026-12-08T15:00:00.000Z",
    respondedAt: null,
    ...over,
  };
}

export const INVITATIONS: InvitationsResponseDto = {
  incoming: [
    invitation({
      id: "i-old",
      title: "Older",
      createdAt: "2026-12-01T10:00:00Z",
    }),
    invitation({ id: "i-new" }),
    invitation({ id: "i-done", title: "Done", status: "accepted" }),
  ],
  outgoing: [],
};

export const COUNTS: SocialCountsDto = {
  incomingRequests: 2,
  pendingInvitations: 2,
};

type Entry = {
  id: string | null;
  name?: string;
  kind?: "planned" | "wing_it";
  state?: "complete" | "in_progress";
  working?: number;
  planned?: number | null;
};

export function historyMonth(
  m: string,
  days: Record<string, Entry[]>,
  prevMonth: string | null,
): HistoryMonthDto {
  return {
    month: m,
    monthLabel: m,
    todayIso: PROFILE_TODAY,
    thisMonth: "2026-12",
    isThisMonth: m === "2026-12",
    prevMonth,
    nextMonth: null,
    hasAnyHistory: true,
    days: Object.entries(days).map(([dateIso, entries]) => ({
      dateIso,
      entries: entries.map((e) => ({
        type: "workout" as const,
        loggedSessionId: e.id,
        sessionName: e.name ?? "Upper A",
        kind: e.kind ?? "planned",
        state: e.state ?? "complete",
        blockName: null,
        gymName: null,
        exerciseCount: 4,
        workingSetCount: e.working ?? 9,
        plannedSetCount: e.planned === undefined ? 12 : e.planned,
      })),
    })) as HistoryMonthDto["days"],
  };
}

export const DECEMBER = historyMonth(
  "2026-12",
  {
    "2026-12-03": [{ id: "w-thu", name: "Upper A", working: 14, planned: 12 }],
    "2026-12-04": [{ id: "w-fri", name: "Lower A", working: 9, planned: 12 }],
    "2026-12-08": [{ id: "w-open", name: "Upper B", state: "in_progress" }],
  },
  "2026-11",
);
export const NOVEMBER = historyMonth(
  "2026-11",
  {
    "2026-11-21": [
      {
        id: "w-wing",
        name: "Wing-It",
        kind: "wing_it",
        working: 7,
        planned: null,
      },
    ],
  },
  null,
);

/** One page holding `items` (GainPeak 2.0 E5b's Paged shape). */
export function paged<T>(items: T[], over: Partial<Paged<T>> = {}): Paged<T> {
  return {
    items,
    page: 1,
    pageSize: 20,
    total: items.length,
    totalPages: Math.max(1, Math.ceil(items.length / 20)),
    ...over,
  };
}

/** GainPeak 2.0 E5b (RD-E-78): You's four recent finished workouts. */
export function archiveRow(
  over: Partial<WorkoutArchiveRowDto> & { loggedSessionId: string },
): WorkoutArchiveRowDto {
  return {
    kind: "planned",
    sessionName: "Upper A",
    gymName: "Northside Strength",
    dateIso: "2026-12-03",
    state: "complete",
    workingSetCount: 14,
    exerciseCount: 4,
    ...over,
  };
}

export const RECENT: ProfileRecentDto = {
  today: PROFILE_TODAY,
  blocks: [ACTIVE, ARCHIVED],
  totalBlocks: 2,
  workouts: [
    archiveRow({
      loggedSessionId: "w-fri",
      sessionName: "Lower A",
      dateIso: "2026-12-04",
      workingSetCount: 9,
    }),
    archiveRow({ loggedSessionId: "w-thu" }),
    archiveRow({
      loggedSessionId: "w-wing",
      kind: "wing_it",
      sessionName: "Wing-It",
      gymName: null,
      dateIso: "2026-11-21",
      workingSetCount: 7,
    }),
  ],
};

/** You's first page of each Friends list (E5b, RD-E-79). */
export const FRIENDS_PAGE_PATH =
  "/friends?friendsPage=1&requestsPage=1&sentPage=1";
export const FRIENDS_PAGE: FriendsPageDto = {
  friends: paged([]),
  incoming: paged([person("tess_squats", "Tess Ng"), person("ben_rows", null)]),
  outgoing: paged([]),
  blockedCount: 0,
  q: "",
};

/** You's first page of each Shared list (E5b, RD-E-81): pending first. */
export const INVITATIONS_PAGE_PATH =
  "/invitations?incomingPage=1&outgoingPage=1";
export const INVITATIONS_PAGE: InvitationsPageDto = {
  incoming: paged([
    invitation({ id: "i-new" }),
    invitation({
      id: "i-old",
      title: "Older",
      createdAt: "2026-12-01T10:00:00Z",
    }),
    invitation({ id: "i-done", title: "Done", status: "accepted" }),
  ]),
  outgoing: paged([]),
  pendingIncoming: 2,
};

/**
 * The profile's GET reads by path, or undefined for any other path. Pass
 * overrides to change one answer (a function to throw).
 */
export function profileRead(
  path: string,
  over: Partial<Record<string, unknown>> = {},
): unknown {
  const answers: Record<string, unknown> = {
    "/me/social": MY_SOCIAL,
    "/me/profile-summary": SUMMARY,
    "/mesocycles": LIBRARY,
    "/friends": FRIENDS,
    "/invitations": INVITATIONS,
    "/social/counts": COUNTS,
    "/history/calendar": DECEMBER,
    "/history/calendar?month=2026-11": NOVEMBER,
    // GainPeak 2.0 E5b: You's bounded reads.
    "/me/profile-recent": RECENT,
    [FRIENDS_PAGE_PATH]: FRIENDS_PAGE,
    [INVITATIONS_PAGE_PATH]: INVITATIONS_PAGE,
    // Overload 2.0 C: What friends see; nothing shown unless a test says so.
    "/me/showcase": {},
    ...over,
  };
  if (!(path in answers)) return undefined;
  const a = answers[path];
  return typeof a === "function" ? (a as () => unknown)() : a;
}
