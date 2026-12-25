/**
 * Pitch 21e design H1 / H2 (spec §11 "history"): History renders the
 * server's week, moves only where the server allows, reaches earlier blocks,
 * and shows a logged workout exactly as recorded.
 */
import { ActionSheetIOS, Appearance } from "react-native";
import {
  act,
  render,
  screen,
  waitFor,
  within,
  fireEvent,
} from "@testing-library/react-native";
import type {
  HistoryWeekDto,
  WorkoutArchiveDto,
  WorkoutArchiveRowDto,
} from "@overload/shared/contracts/history";
import { pageMeta } from "@overload/shared/pagination/pager";
import type { LoggedWorkoutDetailViewDto } from "@overload/shared/contracts/views";
import { ApiError } from "../src/api/errors";
import { TRAINING_KEYS } from "../src/api/training";
import { Providers } from "./harness";
import {
  dateColumn,
  HistoryScreen,
  historyRows,
} from "../src/history/HistoryScreen";
import { LoggedWorkoutScreen } from "../src/history/LoggedWorkoutScreen";
import {
  resetHistoryViewForTests,
  useHistoryView,
} from "../src/history/view-store";
import type { QueryClient } from "@tanstack/react-query";

/** The account's today, as the Today read the app already holds says it. */
const seedToday = (today: string) => (client: QueryClient) =>
  client.setQueryData(TRAINING_KEYS.today, { today });

const mockApi = { request: jest.fn() };
jest.mock("../src/api/ApiProvider", () => ({ useApi: () => mockApi }));
jest.mock("../src/config/env", () => ({
  ENV: { ok: true, config: { apiOrigin: "https://staging.test" } },
  APP_VERSION: "0.1.0",
  webOrigin: () => "https://staging.test",
}));
const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  setParams: jest.fn(),
};
let mockParams: Record<string, string> = {};
jest.mock("expo-router", () => ({
  Stack: { Screen: () => null },
  get router() {
    return mockRouter;
  },
  useLocalSearchParams: () => mockParams,
  useFocusEffect: () => {},
}));

// The tour's anchors, made findable: each wraps its control in a testID.
jest.mock("../src/tour/anchors", () => {
  const actual = jest.requireActual("../src/tour/anchors");
  const { View } = jest.requireActual("react-native");
  return {
    ...actual,
    TourAnchor: ({
      name,
      children,
    }: {
      name: string;
      children: React.ReactNode;
    }) => <View testID={`tour-anchor-${name}`}>{children}</View>,
  };
});

const block = (id: string, name: string) => ({
  mesocycleId: id,
  name,
  status: "archived" as const,
});

const activeWeek = (): HistoryWeekDto => ({
  weekStart: "2026-11-09",
  weekEnd: "2026-11-15",
  rangeLabel: "Nov 9 – 15",
  thisWeekStart: "2026-11-09",
  isThisWeek: true,
  prevWeekStart: "2026-11-02",
  nextWeekStart: null,
  view: {
    kind: "active",
    blockName: "Block 3",
    weekNumber: 2,
    lengthWeeks: 5,
    days: [
      {
        dateIso: "2026-11-11",
        dayLabel: "Wed, Nov 11",
        sessionName: "Upper",
        state: "complete",
        loggedSessionId: "ls-upper",
      },
      {
        dateIso: "2026-11-14",
        dayLabel: "Sat, Nov 14",
        sessionName: "Push",
        state: "in_progress",
        loggedSessionId: "ls-push",
      },
      {
        dateIso: "2026-11-15",
        dayLabel: "Sun, Nov 15",
        sessionName: "Legs",
        state: "upcoming",
        loggedSessionId: null,
      },
    ],
    cardio: [],
  },
  earlierBlocks: [
    {
      ...block("m1", "Block 1"),
      weekStart: "2026-07-06",
      rangeLabel: "Jul 6 – Aug 9",
    },
  ],
  hasAnyHistory: true,
});

const block1Week = (): HistoryWeekDto => ({
  weekStart: "2026-07-06",
  weekEnd: "2026-07-12",
  rangeLabel: "Jul 6 – 12",
  thisWeekStart: "2026-11-09",
  isThisWeek: false,
  prevWeekStart: null,
  nextWeekStart: "2026-07-13",
  view: {
    kind: "logged",
    blocks: [block("m1", "Block 1")],
    days: [
      {
        dateIso: "2026-07-08",
        dayLabel: "Wed, Jul 8",
        workouts: [
          {
            ...block("m1", "Block 1"),
            loggedSessionId: "ls-old",
            sessionName: "Upper",
            state: "complete",
          },
        ],
        cardio: [
          {
            ...block("m1", "Block 1"),
            cardioLogId: "c1",
            type: "Run",
            durationMin: 30,
          },
        ],
      },
    ],
  },
  earlierBlocks: [],
  hasAnyHistory: true,
});

function serve(routes: Record<string, unknown>) {
  mockApi.request.mockImplementation(async (raw: string) => {
    // The app asks for the core fields (RD-28); routes are keyed without it.
    const path = raw.replace(/\?fields=core$/, "");
    const r = routes[path];
    if (r === undefined) throw new ApiError("not_found", "nope", 404);
    if (r instanceof Error) throw r;
    return r;
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
  resetHistoryViewForTests();
});

const lastWeek = (): HistoryWeekDto => ({
  ...activeWeek(),
  weekStart: "2026-11-02",
  weekEnd: "2026-11-08",
  rangeLabel: "Nov 2 – 8",
  isThisWeek: false,
  prevWeekStart: null,
  nextWeekStart: "2026-11-09",
  view: {
    kind: "active",
    blockName: "Block 3",
    weekNumber: 1,
    lengthWeeks: 5,
    days: [
      {
        dateIso: "2026-11-04",
        dayLabel: "Wed, Nov 4",
        sessionName: "Upper",
        state: "complete",
        loggedSessionId: "ls-upper-1",
      },
    ],
    cardio: [],
  },
});

/** One row of the all-time archive (GainPeak 2.0 E5a). */
const archiveRow = (
  over: Partial<WorkoutArchiveRowDto> = {},
): WorkoutArchiveRowDto => ({
  loggedSessionId: "ls-x",
  kind: "planned",
  sessionName: "Upper",
  gymName: "Downtown Gym",
  dateIso: "2026-11-04",
  state: "complete",
  workingSetCount: 12,
  exerciseCount: 4,
  ...over,
});

/** A page of the archive: `items` on page `page` of `total` rows. */
const archive = (
  items: WorkoutArchiveRowDto[],
  over: Partial<WorkoutArchiveDto> & { page?: number; total?: number } = {},
): WorkoutArchiveDto => ({
  ...pageMeta(over.total ?? items.length, over.page ?? 1, 10),
  items,
  filter: { year: null, month: null },
  years: [2026, 2025],
  monthsWithWorkouts: null,
  hasAnyWorkout: true,
  ...over,
});

describe.each(["light", "dark"] as const)("History in %s", (scheme) => {
  beforeAll(() => {
    jest.spyOn(Appearance, "getColorScheme").mockReturnValue(scheme);
  });

  it("shows this week, newest date first, with the server's states", async () => {
    serve({ "/history": activeWeek() });
    await render(
      <Providers seed={seedToday("2026-11-12")}>
        <HistoryScreen />
      </Providers>,
    );
    // Phase F UX-06: the week pager's label, one VoiceOver header.
    expect(await screen.findByText("Week 2 of 5")).toBeTruthy();
    // (React Native's test Dimensions report fontScale 2, so this screen
    // renders at a large text size: the detail is one wrapping line.)
    expect(screen.getByText("Nov 9 – 15 · Block 3")).toBeTruthy();
    expect(
      screen.getByRole("header", {
        name: "Week 2 of 5, This week, Nov 9 – 15, Block 3",
      }),
    ).toBeTruthy();
    // An older server (no rowFacts): the name and state only.
    const labels = [
      "Legs, Sun, Nov 15, Upcoming",
      "Push, Sat, Nov 14, In progress",
      "Upper, Wed, Nov 11, Done",
    ];
    for (const l of labels) expect(screen.getByLabelText(l)).toBeTruthy();
    const order = screen
      .getAllByLabelText(/, (Upcoming|In progress|Done)$/)
      .map((n) => n.props.accessibilityLabel);
    expect(order).toEqual(labels);
    // Done shows no chip; the others do.
    expect(screen.queryByText("Done")).toBeNull();
    expect(screen.getByText("In progress")).toBeTruthy();
    expect(screen.queryByTestId("new-best-tag")).toBeNull();
    // GainPeak 2.0 E5a: one week at a time; Previous week replaces it. No
    // cumulative "Show the week before". This week: Next week is shown
    // disabled (History looks back), and there is no This week.
    expect(
      screen.getByRole("button", { name: "Previous week" }).props
        .accessibilityState,
    ).toMatchObject({ disabled: false });
    expect(
      screen.queryByRole("button", { name: "Show the week before" }),
    ).toBeNull();
    expect(
      screen.getByRole("button", { name: "Next week" }).props
        .accessibilityState,
    ).toMatchObject({ disabled: true });
    expect(
      screen.queryByRole("button", { name: "Back to this week" }),
    ).toBeNull();
    for (const old of ["Earlier week", "Later week"]) {
      expect(screen.queryByRole("button", { name: old })).toBeNull();
    }
  });
});

describe("History rows with the server's facts (A4 design H1)", () => {
  it("shows the gym and set count, New best instead of a chip, and today's plan", async () => {
    serve({
      "/history": {
        ...activeWeek(),
        rowFacts: {
          "ls-upper": {
            gymName: "Northside Strength",
            workingSetCount: 9,
            newBest: true,
          },
          "ls-push": { gymName: null, workingSetCount: 1, newBest: false },
        },
      },
    });
    await render(
      <Providers seed={seedToday("2026-11-15")}>
        <HistoryScreen />
      </Providers>,
    );
    expect(
      await screen.findByLabelText(
        "Upper, Wed, Nov 11, Northside Strength · 9 sets, new best set, Done",
      ),
    ).toBeTruthy();
    expect(screen.getByText("Northside Strength · 9 sets")).toBeTruthy();
    expect(screen.getByText("New best")).toBeTruthy();
    expect(
      screen.getByLabelText("Push, Sat, Nov 14, 1 set, In progress"),
    ).toBeTruthy();
    // Today's planned workout: "Planned today", no chip.
    expect(
      screen.getByLabelText("Legs, Sun, Nov 15, Planned today, Upcoming"),
    ).toBeTruthy();
    expect(screen.queryByText("Upcoming")).toBeNull();
  });

  it("a cardio row is titled Cardio with its type and minutes", async () => {
    serve({ "/history": block1Week() });
    await render(
      <Providers seed={seedToday("2026-11-12")}>
        <HistoryScreen />
      </Providers>,
    );
    expect(
      await screen.findByLabelText("Run · 30 min, Wed, Jul 8, Done"),
    ).toBeTruthy();
    expect(screen.getByText("Cardio")).toBeTruthy();
    expect(screen.getByText("Run · 30 min")).toBeTruthy();
  });
});

describe("History's segments (A4 RD-A4-1)", () => {
  it("Workouts · Calendar · Exercises, with Workouts first", async () => {
    serve({ "/history": activeWeek() });
    await render(
      <Providers>
        <HistoryScreen />
      </Providers>,
    );
    await screen.findByText("Week 2 of 5");
    for (const name of ["Workouts", "Calendar", "Exercises"]) {
      expect(screen.getByRole("button", { name })).toBeTruthy();
    }
    expect(
      screen.getByRole("button", { name: "Workouts" }).props.accessibilityState
        .selected,
    ).toBe(true);
  });

  it("?view=exercises opens Exercises", async () => {
    mockParams = { view: "exercises" };
    serve({
      "/history": activeWeek(),
      "/history/exercises": { exercises: [] },
    });
    await render(
      <Providers>
        <HistoryScreen />
      </Providers>,
    );
    expect(await screen.findByText("No lifts logged yet.")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Exercises" }).props.accessibilityState
        .selected,
    ).toBe(true);
  });

  it("the header search opens Exercises", async () => {
    serve({
      "/history": activeWeek(),
      "/history/exercises": { exercises: [] },
    });
    let seen: string | null = null;
    function Probe() {
      seen = useHistoryView();
      return null;
    }
    await render(
      <Providers>
        <Probe />
        <HistoryScreen />
      </Providers>,
    );
    await screen.findByText("Week 2 of 5");
    await fireEvent.press(
      screen.getByRole("button", { name: "Search exercises" }),
    );
    expect(seen).toBe("exercises");
    expect(await screen.findByText("No lifts logged yet.")).toBeTruthy();
  });
});

describe("the tour's Open a workout target (Overload 2.0 A5, RD-A5-125)", () => {
  const anchors = () =>
    screen.queryAllByTestId("tour-anchor-history-first-row");

  it("is the newest finished workout of this week when it has one", async () => {
    serve({ "/history": activeWeek() });
    await render(
      <Providers seed={seedToday("2026-11-12")}>
        <HistoryScreen />
      </Providers>,
    );
    await screen.findByText("Week 2 of 5");
    expect(anchors()).toHaveLength(1);
    expect(
      within(anchors()[0]).getByLabelText("Upper, Wed, Nov 11, Done"),
    ).toBeTruthy();
  });

  it("is the archive's newest finished workout when this week has none", async () => {
    const unfinished = activeWeek();
    if (unfinished.view.kind === "active") {
      unfinished.view.days = unfinished.view.days.filter(
        (d) => d.state !== "complete",
      );
    }
    serve({
      "/history": unfinished,
      "/history/workouts": archive([
        archiveRow({ loggedSessionId: "ls-a", state: "in_progress" }),
        archiveRow({ loggedSessionId: "ls-b", sessionName: "Lower" }),
      ]),
    });
    await render(
      <Providers seed={seedToday("2026-11-12")}>
        <HistoryScreen />
      </Providers>,
    );
    await screen.findByText("Week 2 of 5");
    await screen.findByText("All workouts");
    await waitFor(() => expect(anchors()).toHaveLength(1));
    expect(within(anchors()[0]).getByLabelText(/^Lower, /)).toBeTruthy();
  });
});

describe("moving through all-time history", () => {
  it("Previous week replaces the week, Next week and This week return, Earlier blocks moves it (phase F UX-06)", async () => {
    serve({
      "/history": activeWeek(),
      "/history?week=2026-11-02": lastWeek(),
      "/history?week=2026-11-09": { ...activeWeek(), isThisWeek: true },
      "/history?week=2026-07-06": block1Week(),
    });
    await render(
      <Providers seed={seedToday("2026-11-12")}>
        <HistoryScreen />
      </Providers>,
    );
    await screen.findByText("Week 2 of 5");
    await fireEvent.press(
      screen.getByRole("button", { name: "Previous week" }),
    );
    // One week shown at a time: last week REPLACES this week.
    expect(await screen.findByText("Week 1 of 5")).toBeTruthy();
    expect(screen.getByText("Nov 2 – 8 · Block 3")).toBeTruthy();
    expect(screen.queryByText("Week 2 of 5")).toBeNull();
    expect(screen.getByLabelText("Upper, Wed, Nov 4, Done")).toBeTruthy();
    expect(screen.queryByLabelText("Upper, Wed, Nov 11, Done")).toBeNull();
    expect(mockApi.request).toHaveBeenCalledWith(
      "/history?week=2026-11-02",
      expect.anything(),
    );
    // The week is kept in the route, so a workout opened and closed returns.
    expect(mockRouter.setParams).toHaveBeenLastCalledWith(
      expect.objectContaining({ week: "2026-11-02" }),
    );
    // The earliest week: Previous week stays, disabled; Next week and the
    // compact This week (spoken "Back to this week") are offered.
    expect(
      screen.getByRole("button", { name: "Previous week" }).props
        .accessibilityState,
    ).toMatchObject({ disabled: true });
    expect(screen.getByText("This week")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Next week" }));
    expect(await screen.findByText("Week 2 of 5")).toBeTruthy();
    expect(mockRouter.setParams).toHaveBeenLastCalledWith(
      expect.objectContaining({ week: undefined }),
    );
    expect(
      screen.queryByRole("button", { name: "Back to this week" }),
    ).toBeNull();

    // Across a block boundary: an earlier block's week has no Week N of M.
    await fireEvent.press(screen.getByLabelText("Block 1, Jul 6 – Aug 9"));
    expect(await screen.findByText("Jul 6 – 12")).toBeTruthy();
    expect(screen.getByText("Block 1")).toBeTruthy();
    // The old block's workout and cardio, as logged.
    expect(screen.getByLabelText("Upper, Wed, Jul 8, Done")).toBeTruthy();
    expect(
      screen.getByLabelText("Run · 30 min, Wed, Jul 8, Done"),
    ).toBeTruthy();
    expect(screen.queryByText("Week 2 of 5")).toBeNull();
    await fireEvent.press(
      screen.getByRole("button", { name: "Back to this week" }),
    );
    expect(await screen.findByText("Week 2 of 5")).toBeTruthy();
  });

  it("a week between blocks reads its range over Between blocks", async () => {
    mockParams = { week: "2026-09-07" };
    serve({
      "/history?week=2026-09-07": {
        ...block1Week(),
        weekStart: "2026-09-07",
        weekEnd: "2026-09-13",
        rangeLabel: "Sep 7 – 13",
        prevWeekStart: "2026-08-31",
        nextWeekStart: "2026-09-14",
        view: { kind: "logged", blocks: [], days: [] },
      },
    });
    await render(
      <Providers seed={seedToday("2026-11-12")}>
        <HistoryScreen />
      </Providers>,
    );
    expect(await screen.findByText("Sep 7 – 13")).toBeTruthy();
    expect(screen.getByText("Between blocks")).toBeTruthy();
    expect(screen.getByText("Nothing logged this week.")).toBeTruthy();
    for (const name of ["Previous week", "Next week"]) {
      expect(
        screen.getByRole("button", { name }).props.accessibilityState,
      ).toMatchObject({ disabled: false });
    }
  });

  it("while the next week loads, the pager stays (focus holds) with its controls still", async () => {
    let release: (w: HistoryWeekDto) => void = () => {};
    mockApi.request.mockImplementation(async (raw: string) => {
      const path = raw.replace(/\?fields=core$/, "");
      if (path === "/history") return activeWeek();
      if (path === "/history?week=2026-11-02") {
        return new Promise<HistoryWeekDto>((r) => {
          release = r;
        });
      }
      throw new ApiError("not_found", "nope", 404);
    });
    await render(
      <Providers seed={seedToday("2026-11-12")}>
        <HistoryScreen />
      </Providers>,
    );
    await screen.findByText("Week 2 of 5");
    const pager = screen.getByTestId("history-week-pager");
    await fireEvent.press(
      screen.getByRole("button", { name: "Previous week" }),
    );
    // The same pager, still on the week it showed, every control held.
    expect(screen.getByTestId("history-week-pager")).toBe(pager);
    expect(screen.getByText("Week 2 of 5")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Previous week" }).props
        .accessibilityState,
    ).toMatchObject({ disabled: true });
    expect(screen.getByTestId("history-week-loading")).toBeTruthy();
    await act(async () => release(lastWeek()));
    expect(await screen.findByText("Week 1 of 5")).toBeTruthy();
    expect(screen.getByTestId("history-week-pager")).toBe(pager);
  });

  it("opens on the week the route keeps", async () => {
    mockParams = { week: "2026-11-02" };
    serve({
      "/history?week=2026-11-02": lastWeek(),
    });
    await render(
      <Providers seed={seedToday("2026-11-12")}>
        <HistoryScreen />
      </Providers>,
    );
    expect(await screen.findByText("Week 1 of 5")).toBeTruthy();
    expect(mockApi.request).not.toHaveBeenCalledWith(
      "/history",
      expect.anything(),
    );
  });

  it("opens a logged workout; an in-progress one is marked for Resume", async () => {
    serve({ "/history": activeWeek() });
    await render(
      <Providers>
        <HistoryScreen />
      </Providers>,
    );
    await fireEvent.press(
      await screen.findByLabelText("Upper, Wed, Nov 11, Done"),
    );
    expect(mockRouter.push).toHaveBeenCalledWith("/history/ls-upper");
    await fireEvent.press(
      screen.getByLabelText("Push, Sat, Nov 14, In progress"),
    );
    expect(mockRouter.push).toHaveBeenCalledWith(
      "/history/ls-push?inProgress=1",
    );
  });

  it("an earlier week that fails to load offers Try again and Back to this week", async () => {
    let fail = true;
    mockApi.request.mockImplementation(async (raw: string) => {
      const path = raw.replace(/\?fields=core$/, "");
      if (path === "/history") return activeWeek();
      if (path === "/history?week=2026-11-02") {
        if (fail) throw new ApiError("network", "offline");
        return lastWeek();
      }
      throw new ApiError("not_found", "nope", 404);
    });
    await render(
      <Providers seed={seedToday("2026-11-12")}>
        <HistoryScreen />
      </Providers>,
    );
    await screen.findByText("Week 2 of 5");
    await fireEvent.press(
      screen.getByRole("button", { name: "Previous week" }),
    );
    expect(await screen.findByText("Can't reach GainPeak")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Back to this week" }),
    ).toBeTruthy();
    fail = false;
    await fireEvent.press(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Week 1 of 5")).toBeTruthy();
  });

  it("a first week that fails to load offers a retry (review #3)", async () => {
    serve({ "/history": new ApiError("network", "offline") });
    await render(
      <Providers>
        <HistoryScreen />
      </Providers>,
    );
    expect(await screen.findByText("Can't reach GainPeak")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });

  it("a server without the History route says so, never 'There's nothing here.' (OVE-203)", async () => {
    serve({
      "/history": new ApiError("not_found", "There's nothing here.", 404),
    });
    await render(
      <Providers>
        <HistoryScreen />
      </Providers>,
    );
    expect(
      await screen.findByText("History isn't available from this server"),
    ).toBeTruthy();
    expect(screen.queryByText("There's nothing here.")).toBeNull();
    expect(screen.queryByText("No workouts yet.")).toBeNull();
  });

  it("an account with nothing logged sees the empty state", async () => {
    serve({ "/history": { ...activeWeek(), hasAnyHistory: false } });
    await render(
      <Providers>
        <HistoryScreen />
      </Providers>,
    );
    expect(await screen.findByText("No workouts yet.")).toBeTruthy();
  });

  it("the date column is the server's date, never shifted by the device zone", () => {
    expect(dateColumn("2026-11-09")).toEqual({ weekday: "Mon", day: "9" });
    expect(dateColumn("2026-07-08")).toEqual({ weekday: "Wed", day: "8" });
  });

  it("an empty account reads as empty, with the shared header", async () => {
    serve({
      "/history": { ...activeWeek(), hasAnyHistory: false, earlierBlocks: [] },
    });
    await render(
      <Providers>
        <HistoryScreen />
      </Providers>,
    );
    expect(await screen.findByText("No workouts yet.")).toBeTruthy();
    expect(screen.getByRole("header", { name: "History" })).toBeTruthy();
    // A4: the title stands alone (no eyebrow), with the search capsule.
    expect(screen.queryByText("Every workout you've logged")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Search exercises" }),
    ).toBeTruthy();
  });

  it("rows keep lifting before cardio on the same date", () => {
    const rows = historyRows(block1Week());
    expect(rows.map((r) => r.kind)).toEqual(["workout", "cardio"]);
  });
});

describe("History → All workouts (GainPeak 2.0 E5a)", () => {
  const ten = (from: number) =>
    Array.from({ length: 10 }, (_, i) =>
      archiveRow({
        loggedSessionId: `ls-${from + i}`,
        sessionName: `Workout ${from + i}`,
      }),
    );

  it("lists ten workouts a page, newest first, and the pager replaces them", async () => {
    serve({
      "/history": activeWeek(),
      "/history/workouts": archive(ten(1), { total: 23 }),
      "/history/workouts?page=2": archive(ten(11), { total: 23, page: 2 }),
    });
    await render(
      <Providers seed={seedToday("2026-11-12")}>
        <HistoryScreen />
      </Providers>,
    );
    expect(await screen.findByText("All workouts")).toBeTruthy();
    expect(await screen.findByText("Workout 1")).toBeTruthy();
    expect(screen.getByText("Workout 10")).toBeTruthy();
    expect(screen.getByTestId("archive-pager")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Next page" }));
    expect(await screen.findByText("Workout 11")).toBeTruthy();
    // Replaced, never appended.
    expect(screen.queryByText("Workout 1")).toBeNull();
    expect(mockApi.request).toHaveBeenCalledWith(
      "/history/workouts?page=2",
      expect.anything(),
    );
    expect(mockRouter.setParams).toHaveBeenLastCalledWith(
      expect.objectContaining({ archivePage: "2" }),
    );
    // A row opens its workout; an unfinished one is marked for Resume.
    await fireEvent.press(screen.getByLabelText(/^Workout 11, /));
    expect(mockRouter.push).toHaveBeenCalledWith("/history/ls-11");
  });

  it("a row says its name, date, gym and sets; an unfinished one says so", async () => {
    serve({
      "/history": activeWeek(),
      "/history/workouts": archive([
        archiveRow({ loggedSessionId: "ls-p", state: "in_progress" }),
        archiveRow({ loggedSessionId: "ls-o", dateIso: "2025-03-31" }),
        // Started on the account's today: still going, not Unfinished.
        archiveRow({
          loggedSessionId: "ls-t",
          sessionName: "Push",
          dateIso: "2026-11-12",
          state: "in_progress",
        }),
      ]),
    });
    await render(
      <Providers seed={seedToday("2026-11-12")}>
        <HistoryScreen />
      </Providers>,
    );
    expect(
      await screen.findByLabelText(
        "Upper, Wednesday, November 4, Downtown Gym, Unfinished",
      ),
    ).toBeTruthy();
    // Another year carries its year.
    expect(
      screen.getByLabelText(
        "Upper, Monday, March 31, 2025, Downtown Gym, 12 sets",
      ),
    ).toBeTruthy();
    expect(
      screen.getByLabelText(
        "Push, Thursday, November 12, Downtown Gym, In progress",
      ),
    ).toBeTruthy();
    // One page: no pager.
    expect(screen.queryByTestId("archive-pager")).toBeNull();
    await fireEvent.press(screen.getByLabelText(/Unfinished$/));
    expect(mockRouter.push).toHaveBeenCalledWith("/history/ls-p?inProgress=1");
  });

  it("filters by year and month from the native menus, back to page 1", async () => {
    const sheet = jest
      .spyOn(ActionSheetIOS, "showActionSheetWithOptions")
      .mockImplementation(() => {});
    serve({
      "/history": activeWeek(),
      "/history/workouts?page=3": archive(ten(21), { total: 30, page: 3 }),
      "/history/workouts?year=2025": archive(
        [archiveRow({ sessionName: "In 2025" })],
        {
          filter: { year: 2025, month: null },
          monthsWithWorkouts: [3, 4],
        },
      ),
      "/history/workouts?year=2025&month=5": archive([], {
        filter: { year: 2025, month: 5 },
        monthsWithWorkouts: [3, 4],
      }),
      "/history/workouts": archive(ten(1), { total: 30 }),
    });
    mockParams = { archivePage: "3" };
    await render(
      <Providers seed={seedToday("2026-11-12")}>
        <HistoryScreen />
      </Providers>,
    );
    expect(await screen.findByText("Workout 21")).toBeTruthy();
    await fireEvent.press(
      screen.getByRole("button", { name: "Year: All years" }),
    );
    const [yearOpts, pickYear] = sheet.mock.calls[0];
    expect(yearOpts.options).toEqual(["All years", "2026", "2025", "Cancel"]);
    await act(async () => pickYear(2));
    // A new filter starts on page 1.
    expect(mockApi.request).toHaveBeenCalledWith(
      "/history/workouts?year=2025",
      expect.anything(),
    );
    expect(await screen.findByText("In 2025")).toBeTruthy();
    expect(
      await screen.findByRole("button", { name: "Year: 2025" }),
    ).toBeTruthy();
    expect(mockRouter.setParams).toHaveBeenLastCalledWith(
      expect.objectContaining({
        archivePage: undefined,
        archiveYear: "2025",
        archiveMonth: undefined,
      }),
    );

    await fireEvent.press(
      screen.getByRole("button", { name: "Month: All months" }),
    );
    const [monthOpts, pickMonth] = sheet.mock.calls[1];
    // With a year chosen, its months with no workout are disabled.
    expect(monthOpts.disabledButtonIndices).toEqual([
      1, 2, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
    await act(async () => pickMonth(5));
    expect(await screen.findByText("No workouts in May 2025.")).toBeTruthy();
    // Clear filters goes back to every workout.
    await fireEvent.press(
      screen.getByRole("button", { name: "Clear filters" }),
    );
    expect(await screen.findByText("Workout 1")).toBeTruthy();
    sheet.mockRestore();
  });

  it("restores the page and filters the route keeps", async () => {
    mockParams = { archivePage: "2", archiveYear: "2025", archiveMonth: "3" };
    serve({
      "/history": activeWeek(),
      "/history/workouts?year=2025&month=3&page=2": archive(ten(11), {
        total: 14,
        page: 2,
        filter: { year: 2025, month: 3 },
        monthsWithWorkouts: [3],
      }),
    });
    await render(
      <Providers seed={seedToday("2026-11-12")}>
        <HistoryScreen />
      </Providers>,
    );
    expect(await screen.findByText("Workout 11")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Year: 2025" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Month: March" })).toBeTruthy();
  });

  it("a page that fails to load says so with Retry; the week stays", async () => {
    let fail = true;
    mockApi.request.mockImplementation(async (raw: string) => {
      const path = raw.replace(/\?fields=core$/, "");
      if (path === "/history") return activeWeek();
      if (path === "/history/workouts") {
        if (fail) throw new ApiError("network", "offline");
        return archive(ten(1));
      }
      throw new ApiError("not_found", "nope", 404);
    });
    await render(
      <Providers seed={seedToday("2026-11-12")}>
        <HistoryScreen />
      </Providers>,
    );
    expect(await screen.findByText("Workouts didn't load.")).toBeTruthy();
    expect(screen.getByLabelText("Upper, Wed, Nov 11, Done")).toBeTruthy();
    fail = false;
    await fireEvent.press(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Workout 1")).toBeTruthy();
  });
});

const detail = (): LoggedWorkoutDetailViewDto => ({
  detail: {
    loggedSessionId: "ls-old",
    sessionName: "Upper",
    dateIso: "2026-07-08",
    dateLabel: "Wed, Jul 8",
    gymName: "Old Gym",
    exercises: [
      {
        loggedExerciseId: "a",
        exerciseId: "e1",
        historyHref: "",
        performedName: "Barbell Bench Press",
        plannedName: "Barbell Bench Press",
        swapped: false,
        archived: true,
        skipped: false,
        requiresExternalWeight: true,
        plannedSets: 2,
        sets: [
          {
            loggedSetId: "s1",
            setNumber: 1,
            weightLbs: 205,
            reps: 8,
            rir: 2,
            extra: false,
          },
          {
            loggedSetId: "s2",
            setNumber: 2,
            weightLbs: 205,
            reps: 7,
            rir: null,
            extra: false,
          },
          {
            loggedSetId: "s3",
            setNumber: 3,
            weightLbs: 185,
            reps: 10,
            rir: null,
            extra: true,
          },
        ],
      },
      {
        loggedExerciseId: "b",
        exerciseId: "e2",
        historyHref: "",
        performedName: "Chin-Up",
        plannedName: "Pull-Up",
        swapped: true,
        archived: false,
        skipped: true,
        requiresExternalWeight: false,
        plannedSets: 3,
        sets: [],
      },
    ],
  },
  summary: null,
  goals: [],
});

describe("a logged workout (H2)", () => {
  it("a workout finished since the row was opened offers no Resume (review #2)", async () => {
    serve({
      "/history/ls-old": detail(),
      "/workouts/ls-old": { workout: { status: "complete" }, progression: [] },
    });
    await render(
      <Providers>
        <LoggedWorkoutScreen loggedSessionId="ls-old" inProgress />
      </Providers>,
    );
    await screen.findByText("Wednesday, July 8 · Old Gym");
    await waitFor(() =>
      expect(
        mockApi.request.mock.calls.some(
          ([p]) => p === "/workouts/ls-old?fields=core",
        ),
      ).toBe(true),
    );
    expect(screen.queryByRole("button", { name: "Resume workout" })).toBeNull();
    expect(screen.queryByText("In progress")).toBeNull();
  });

  it("a cached in-progress copy never offers Resume (Checkpoint A round 2)", async () => {
    // What the owner hit: the cache still held the workout as it was before
    // the finish. Without a fresh answer from the server, there is no Resume.
    serve({ "/history/ls-old": detail() });
    await render(
      <Providers
        seed={(client) =>
          client.setQueryData(TRAINING_KEYS.workout("ls-old"), {
            workout: { status: "in_progress" },
            progression: [],
          })
        }
      >
        <LoggedWorkoutScreen loggedSessionId="ls-old" inProgress={false} />
      </Providers>,
    );
    await screen.findByText("Wednesday, July 8 · Old Gym");
    expect(screen.queryByRole("button", { name: "Resume workout" })).toBeNull();
    expect(screen.queryByText("In progress")).toBeNull();
  });

  it.each([
    ["still on its way", () => new Promise(() => {})],
    ["failed", () => Promise.reject(new ApiError("network", "offline"))],
  ])(
    "opened as in progress, a cached in-progress copy offers no Resume while the server's answer is %s",
    async (_label, answer) => {
      mockApi.request.mockImplementation(async (path: string) =>
        path === "/history/ls-old?fields=core" ? detail() : answer(),
      );
      await render(
        <Providers
          seed={(client) => {
            client.setQueryData(TRAINING_KEYS.workout("ls-old"), {
              workout: { status: "in_progress" },
              progression: [],
            });
            // Cached from earlier, so it is read again on open.
            void client.invalidateQueries({ refetchType: "none" });
          }}
        >
          <LoggedWorkoutScreen loggedSessionId="ls-old" inProgress />
        </Providers>,
      );
      await screen.findByText("Wednesday, July 8 · Old Gym");
      await waitFor(() =>
        expect(
          mockApi.request.mock.calls.some(
            ([p]) => p === "/workouts/ls-old?fields=core",
          ),
        ).toBe(true),
      );
      await act(async () => {});
      expect(
        screen.queryByRole("button", { name: "Resume workout" }),
      ).toBeNull();
    },
  );

  it("shows every set as recorded, archived and swapped exercises included", async () => {
    serve({ "/history/ls-old": detail() });
    await render(
      <Providers>
        <LoggedWorkoutScreen loggedSessionId="ls-old" inProgress={false} />
      </Providers>,
    );
    expect(await screen.findByText("Wednesday, July 8 · Old Gym")).toBeTruthy();
    expect(screen.getByText("Barbell Bench Press · archived")).toBeTruthy();
    expect(screen.getByLabelText("Set 1, 205 lb × 8 · 2 RIR")).toBeTruthy();
    expect(screen.getByLabelText("Set 3, 185 lb × 10 · extra")).toBeTruthy();
    expect(screen.getByText("Chin-Up · swapped from Pull-Up")).toBeTruthy();
    expect(screen.getByLabelText("Not done")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Resume workout" })).toBeNull();
    // Pitch 21f (RD-21): sets are corrected here, so the web hand-off is gone.
    expect(
      screen.queryByRole("button", { name: "Edit on the web" }),
    ).toBeNull();
    expect(
      screen.getByText(
        // OVE-319/320: exercises can be corrected now; a record without
        // `finished` (an older server) says only what stays fixed.
        "Corrections change this record only. Gym and date can’t be changed.",
      ),
    ).toBeTruthy();
  });

  it("an in-progress workout offers Resume — only when the server says so", async () => {
    serve({
      "/history/ls-old": detail(),
      "/workouts/ls-old": {
        workout: { status: "in_progress" },
        progression: [],
      },
    });
    await render(
      <Providers>
        <LoggedWorkoutScreen loggedSessionId="ls-old" inProgress />
      </Providers>,
    );
    await fireEvent.press(
      await screen.findByRole("button", { name: "Resume workout" }),
    );
    expect(mockRouter.push).toHaveBeenCalledWith("/workout/ls-old");
  });

  it("an exercise name opens its page in the same stack, on the workout's gym", async () => {
    const d = detail();
    d.detail.exercises[0].historyHref = "/exercises/e1?gym=g-north";
    serve({ "/history/ls-old": d });
    await render(
      <Providers>
        <LoggedWorkoutScreen loggedSessionId="ls-old" inProgress={false} />
      </Providers>,
    );
    await fireEvent.press(
      await screen.findByRole("link", {
        name: "Barbell Bench Press · archived",
      }),
    );
    expect(mockRouter.push).toHaveBeenCalledWith(
      "/history/exercise-history/e1?scope=g-north",
    );
  });

  it("in the Goals stack the name stays in Goals", async () => {
    serve({ "/history/ls-old": detail() });
    await render(
      <Providers>
        <LoggedWorkoutScreen
          loggedSessionId="ls-old"
          inProgress={false}
          stack="goals"
        />
      </Providers>,
    );
    await fireEvent.press(
      await screen.findByRole("link", {
        name: "Chin-Up · swapped from Pull-Up",
      }),
    );
    expect(mockRouter.push).toHaveBeenCalledWith("/goals/exercise-history/e2");
  });

  it("a new best set shows the tag, the best it beat, and Make a progress card", async () => {
    const d = detail();
    d.detail.exercises[0].newBestSet = {
      loggedSetId: "s1",
      weightLbs: 205,
      reps: 8,
      previousBest: { weightLbs: 195, reps: 8, dateIso: "2026-06-24" },
    };
    serve({ "/history/ls-old": d });
    await render(
      <Providers seed={seedToday("2026-07-10")}>
        <LoggedWorkoutScreen loggedSessionId="ls-old" inProgress={false} />
      </Providers>,
    );
    expect(await screen.findByText("New best set")).toBeTruthy();
    expect(screen.getByText("Your best was 195 × 8 on Jun 24")).toBeTruthy();
    await fireEvent.press(
      screen.getByRole("button", {
        name: "Make a progress card of your new best Barbell Bench Press set",
      }),
    );
    expect(mockRouter.push).toHaveBeenCalledWith(
      "/progress-card?kind=set&id=s1",
    );
  });

  it("without a new best set there is no tag and no card button", async () => {
    serve({ "/history/ls-old": detail() });
    await render(
      <Providers>
        <LoggedWorkoutScreen loggedSessionId="ls-old" inProgress={false} />
      </Providers>,
    );
    await screen.findByText("Wednesday, July 8 · Old Gym");
    expect(screen.queryByText("New best set")).toBeNull();
    expect(screen.queryByText("Make a progress card")).toBeNull();
  });

  it("another account's or a missing workout reads as unavailable", async () => {
    serve({});
    await render(
      <Providers>
        <LoggedWorkoutScreen loggedSessionId="nope" inProgress={false} />
      </Providers>,
    );
    await waitFor(() =>
      expect(screen.getByText("This workout isn't available.")).toBeTruthy(),
    );
  });
});
