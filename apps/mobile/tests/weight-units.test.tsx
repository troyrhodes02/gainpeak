/**
 * Weight Units on the iPhone (A4c S5; GainPeak E8c-2). Settings → Units
 * saves the preference (last choice wins, a failure reverts), the whole app
 * reads the `me` cache's unit and refreshes when it changes, every weight
 * sent carries its own unit, and an offered weight left as offered goes back
 * exactly as it was entered (RD-E-112, M1): 180 lb shown as 81.65 kg is
 * sent as 180 lb, never as 81.65 kg.
 */
import { AccessibilityInfo, Text } from "react-native";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";
import { QueryClient, useQuery } from "@tanstack/react-query";
import type { LoggedSetDto } from "@overload/shared/contracts/views";
import type { ActiveGoalDto } from "@overload/shared/contracts/goals";
import type { ExerciseRecordsDto } from "@overload/shared/contracts/exercise-history";
import { UNITS_COPY } from "@overload/shared/settings/units";
import { ApiError } from "../src/api/errors";
import { QUERY_KEYS } from "../src/api/queries";
import { UnitsScreen } from "../src/account/UnitsScreen";
import { useWeightUnit, useWeightUnitRefresh } from "../src/units/weight-unit";
import { WorkoutScreen } from "../src/workout/WorkoutScreen";
import { EditSetScreen } from "../src/workout/EditSetScreen";
import { NewGoalScreen } from "../src/goals/NewGoalScreen";
import { GoalCard } from "../src/goals/GoalCard";
import { goalTargetText } from "../src/goals/goal-model";
import { recordTiles } from "../src/exercise-history/history-model";
import { pointReadout, pointSpoken } from "../src/exercise-history/chart-model";
import { meDto, Providers } from "./harness";
import { card, rows, view, workout } from "./fixtures/workout";

const mockApi = { request: jest.fn() };
jest.mock("../src/api/ApiProvider", () => ({ useApi: () => mockApi }));
const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  navigate: jest.fn(),
  dismissAll: jest.fn(),
  dismissTo: jest.fn(),
};
jest.mock("expo-router", () => {
  const { createElement, Fragment } =
    jest.requireActual<typeof import("react")>("react");
  return {
    // A modal's Cancel and Save live in its native header: render them.
    Stack: {
      Screen: ({
        options,
      }: {
        options?: {
          unstable_headerLeftItems?: (
            p: object,
          ) => { element?: import("react").ReactNode }[];
          unstable_headerRightItems?: (
            p: object,
          ) => { element?: import("react").ReactNode }[];
        };
      }) =>
        createElement(
          Fragment,
          null,
          options?.unstable_headerLeftItems?.({})[0]?.element,
          options?.unstable_headerRightItems?.({})[0]?.element,
        ),
    },
    get router() {
      return mockRouter;
    },
    useLocalSearchParams: () => ({}),
    useFocusEffect: () => {},
  };
});
jest.mock("expo-haptics", () => ({
  notificationAsync: jest.fn(async () => {}),
  impactAsync: jest.fn(async () => {}),
  selectionAsync: jest.fn(async () => {}),
  NotificationFeedbackType: { Success: "s", Warning: "w" },
  ImpactFeedbackStyle: { Light: "l" },
}));

type Opts = { method?: string; body?: unknown };
type Handler = (opts: Opts) => unknown;
/** Routes keyed by path, or by "METHOD path" for one method only. */
function serve(routes: Record<string, unknown | Handler>) {
  mockApi.request.mockImplementation(async (raw: string, opts: Opts = {}) => {
    const path = raw.replace(/\?fields=core$/, "");
    const r = routes[`${opts.method ?? "GET"} ${path}`] ?? routes[path];
    if (r === undefined) throw new ApiError("not_found", "nope", 404);
    if (r instanceof Error) throw r;
    return typeof r === "function" ? (r as Handler)(opts) : r;
  });
}

const writes = () =>
  mockApi.request.mock.calls
    .filter(([, o]) => o?.method && o.method !== "GET")
    .map(([p, o]) => [o.method, p, o.body]);

const KG = meDto({ weightUnit: "kg" });
const LB = meDto({ weightUnit: "lb" });

beforeEach(() => {
  jest.clearAllMocks();
});

describe("Settings → Units (A4c design Screen 2)", () => {
  let client!: QueryClient;
  const capture = (c: QueryClient) => {
    client = c;
  };
  const row = (name: string) => screen.getByRole("button", { name });
  const selected = (name: string) =>
    row(name).props.accessibilityState?.selected === true;
  const cachedUnit = () =>
    client.getQueryData<{ weightUnit?: string }>(QUERY_KEYS.me)?.weightUnit;

  it("lists Pounds and Kilograms with the account's unit checked and the shared footer", async () => {
    serve({});
    await render(
      <Providers me={LB} seed={capture}>
        <UnitsScreen />
      </Providers>,
    );
    expect(selected("Pounds")).toBe(true);
    expect(selected("Kilograms")).toBe(false);
    // The rows read "Pounds (lb)"; VoiceOver says the word alone.
    expect(screen.getByText("Pounds (lb)")).toBeTruthy();
    expect(screen.getByText("Kilograms (kg)")).toBeTruthy();
    expect(screen.getByText(UNITS_COPY.helper)).toBeTruthy();
    // The footer "?" opens the units article (`settings.units`).
    expect(screen.getByTestId("help-button-settings.units")).toBeTruthy();
  });

  it("a tap moves the check at once, saves it, then the whole app reads it and VoiceOver hears it", async () => {
    let release!: () => void;
    serve({
      "PUT /me/weight-unit": ({ body }: Opts) =>
        new Promise((r) => {
          release = () => r(body);
        }),
    });
    await render(
      <Providers me={LB} seed={capture}>
        <UnitsScreen />
      </Providers>,
    );
    await fireEvent.press(row("Kilograms"));
    expect(selected("Kilograms")).toBe(true);
    // The cache moves only once the server has the choice.
    expect(cachedUnit()).toBe("lb");
    await act(async () => release());
    await waitFor(() => expect(cachedUnit()).toBe("kg"));
    expect(writes()).toEqual([
      ["PUT", "/me/weight-unit", { weightUnit: "kg" }],
    ]);
    expect(
      AccessibilityInfo.announceForAccessibilityWithOptions,
    ).toHaveBeenCalledWith("Units: Kilograms.", { queue: true });
  });

  it("the last choice wins: a tap during a save is sent next, and only the newest", async () => {
    const releases: (() => void)[] = [];
    serve({
      "PUT /me/weight-unit": ({ body }: Opts) =>
        new Promise((r) => releases.push(() => r(body))),
    });
    await render(
      <Providers me={LB} seed={capture}>
        <UnitsScreen />
      </Providers>,
    );
    await fireEvent.press(row("Kilograms"));
    await fireEvent.press(row("Pounds"));
    await fireEvent.press(row("Kilograms"));
    await fireEvent.press(row("Pounds"));
    expect(selected("Pounds")).toBe(true);
    await act(async () => releases[0]!());
    await waitFor(() => expect(releases).toHaveLength(2));
    await act(async () => releases[1]!());
    await waitFor(() => expect(cachedUnit()).toBe("lb"));
    expect(writes()).toEqual([
      ["PUT", "/me/weight-unit", { weightUnit: "kg" }],
      ["PUT", "/me/weight-unit", { weightUnit: "lb" }],
    ]);
    expect(selected("Pounds")).toBe(true);
  });

  it("a failed save returns the saved unit and says so", async () => {
    serve({
      "PUT /me/weight-unit": new ApiError("network", "offline", 0),
    });
    await render(
      <Providers me={LB} seed={capture}>
        <UnitsScreen />
      </Providers>,
    );
    await fireEvent.press(row("Kilograms"));
    expect(await screen.findByText(UNITS_COPY.failed)).toBeTruthy();
    expect(selected("Pounds")).toBe(true);
    expect(cachedUnit()).toBe("lb");
  });
});

describe("a unit change refreshes the account's reads (spec §17)", () => {
  function Probe() {
    const unit = useWeightUnit();
    useWeightUnitRefresh(unit);
    useQuery({
      queryKey: ["workouts", "ls-1"],
      queryFn: async () => ({ n: 1 }),
    });
    return <Text>{`unit:${unit}`}</Text>;
  }

  it("every screen re-reads in the new unit; app-config and me are left alone", async () => {
    let client!: QueryClient;
    await render(
      <Providers
        me={LB}
        seed={(c) => {
          client = c;
          c.setQueryData(["workouts", "ls-1"], { n: 0 });
        }}
      >
        <Probe />
      </Providers>,
    );
    expect(screen.getByText("unit:lb")).toBeTruthy();
    const invalid = (key: readonly unknown[]) =>
      client.getQueryState(key)?.isInvalidated;
    expect(invalid(["workouts", "ls-1"])).toBe(false);
    await act(async () => {
      client.setQueryData(QUERY_KEYS.me, KG);
    });
    expect(screen.getByText("unit:kg")).toBeTruthy();
    await waitFor(() =>
      expect(client.getQueryData(["workouts", "ls-1"])).toEqual({ n: 1 }),
    );
    expect(invalid(QUERY_KEYS.me)).toBe(false);
    expect(invalid(QUERY_KEYS.appConfig)).toBe(false);
  });
});

describe("the set editor in kilograms (A4c design Screen 3)", () => {
  const SET_1 = "/logged-exercises/le-bench/sets/1";
  const kgCard = () =>
    card({
      suggestedWeightLbs: 180,
      suggestedWeight: { lb: 180, kg: 81.65, unit: "lb" },
    });
  const savedSet = (over: Partial<LoggedSetDto> = {}): LoggedSetDto => ({
    id: "set-1",
    loggedExerciseId: "le-bench",
    setNumber: 1,
    weightLbs: 180,
    weight: { lb: 180, kg: 81.65, unit: "lb" },
    reps: 5,
    rir: null,
    createdAt: "2026-11-14T15:00:00.000Z",
    updatedAt: "2026-11-14T15:00:00.000Z",
    ...over,
  });
  async function open() {
    await render(
      <Providers me={KG}>
        <WorkoutScreen loggedSessionId="ls-1" />
      </Providers>,
    );
    await screen.findByText("Barbell Bench Press");
  }
  const logButton = (n: number) =>
    screen.getAllByRole("button", { name: `Log set ${n}` })[0];

  it("offers last time's 180 lb as 81.65 kg, named in kilograms for VoiceOver", async () => {
    serve({ "/workouts/ls-1": view(workout({ exercises: [kgCard()] })) });
    await open();
    const box = screen.getByLabelText("Set 1 weight in kilograms");
    expect(box.props.value).toBe("81.65");
    expect(screen.queryByLabelText("Set 1 weight in pounds")).toBeNull();
  });

  it("M1: left as offered, the weight goes back exactly as entered (180 lb, not 81.65 kg)", async () => {
    const put = jest.fn((o: Opts) =>
      savedSet({
        reps: 5,
        ...(o.body as object),
        weight: { lb: 180, kg: 81.65, unit: "lb" },
      }),
    );
    serve({
      "/workouts/ls-1": view(workout({ exercises: [kgCard()] })),
      [SET_1]: put,
    });
    await open();
    await fireEvent.changeText(screen.getByLabelText("Set 1 reps"), "5");
    await fireEvent.press(logButton(1));
    await waitFor(() => expect(put).toHaveBeenCalledTimes(1));
    expect(put.mock.calls[0]![0].body).toEqual({
      weight: { value: 180, unit: "lb" },
      reps: 5,
    });
  });

  it("a typed weight goes with its unit, and VoiceOver hears it in kilograms", async () => {
    const put = jest.fn(() =>
      savedSet({
        weightLbs: 176.37,
        weight: { lb: 176.37, kg: 80, unit: "kg" },
      }),
    );
    serve({
      "/workouts/ls-1": view(workout({ exercises: [kgCard()] })),
      [SET_1]: put,
    });
    await open();
    await fireEvent.changeText(
      screen.getByLabelText("Set 1 weight in kilograms"),
      "80",
    );
    await fireEvent.changeText(screen.getByLabelText("Set 1 reps"), "5");
    await fireEvent.press(logButton(1));
    await waitFor(() => expect(put).toHaveBeenCalledTimes(1));
    expect((put.mock.calls[0] as unknown as [Opts])[0].body).toEqual({
      weight: { value: 80, unit: "kg" },
      reps: 5,
    });
    await waitFor(() =>
      expect(
        AccessibilityInfo.announceForAccessibilityWithOptions,
      ).toHaveBeenCalledWith("Set 1 logged, 80 kilograms for 5.", {
        queue: true,
      }),
    );
  });

  it("refuses a kilogram weight over its own limit before sending anything", async () => {
    serve({ "/workouts/ls-1": view(workout({ exercises: [kgCard()] })) });
    await open();
    await fireEvent.changeText(
      screen.getByLabelText("Set 1 weight in kilograms"),
      "4600",
    );
    await fireEvent.changeText(screen.getByLabelText("Set 1 reps"), "5");
    await fireEvent.press(logButton(1));
    expect(
      await screen.findByText("Enter a weight of 4,535.92 kg or less."),
    ).toBeTruthy();
    expect(writes()).toEqual([]);
  });

  it("the steppers move in kilogram steps and say so", async () => {
    serve({ "/workouts/ls-1": view(workout({ exercises: [kgCard()] })) });
    await open();
    expect(
      screen.getAllByRole("button", {
        name: /^Increase weight by .*kilograms$/,
      }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryAllByRole("button", {
        name: /^Increase weight by .*pounds$/,
      }),
    ).toHaveLength(0);
  });
});

describe("Edit set in kilograms (A4c design Screen 4)", () => {
  const stored = (
    set: { weightLbs: number | null; weight: LoggedSetDto["weight"] } = {
      weightLbs: 225,
      weight: { lb: 225, kg: 102.06, unit: "lb" },
    },
  ) =>
    view(
      workout({
        exercises: [
          card({
            sets: [
              {
                setNumber: 1,
                loggedSetId: "set-1",
                ...set,
                reps: 5,
                rir: null,
                saved: true,
                extra: false,
              },
              ...rows(3).slice(1),
            ],
          }),
        ],
      }),
    );
  let client!: QueryClient;
  async function openEdit() {
    await render(
      <Providers
        me={KG}
        seed={(c) => {
          client = c;
        }}
      >
        <EditSetScreen
          loggedSessionId="ls-1"
          loggedSetId="set-1"
          from="workout"
        />
      </Providers>,
    );
  }
  const save = () => screen.getByRole("button", { name: "Save" });

  it('opens in kilograms with "Logged as 225 lb"; an untouched weight goes back as entered', async () => {
    const patch = jest.fn((o: Opts) => ({
      id: "set-1",
      loggedExerciseId: "le-bench",
      setNumber: 1,
      weightLbs: 225,
      weight: { lb: 225, kg: 102.06, unit: "lb" },
      reps: (o.body as { reps: number }).reps,
      rir: null,
      createdAt: "2026-11-14T15:00:00.000Z",
      updatedAt: "2026-11-14T15:00:00.000Z",
    }));
    serve({ "/workouts/ls-1": stored(), "/sets/set-1": patch });
    await openEdit();
    expect(
      (await screen.findByLabelText("Weight in kilograms")).props.value,
    ).toBe("102.06");
    expect(screen.getByText("Logged as 225 lb")).toBeTruthy();
    expect(save().props.accessibilityState.disabled).toBe(true);
    await fireEvent.changeText(screen.getByLabelText("Reps"), "6");
    await fireEvent.press(save());
    await waitFor(() => expect(mockRouter.back).toHaveBeenCalledTimes(1));
    expect(writes()).toEqual([
      ["PATCH", "/sets/set-1", { weight: { value: 225, unit: "lb" }, reps: 6 }],
    ]);
  });

  it("a changed weight is sent in kilograms and the Logged as line goes", async () => {
    serve({
      "/workouts/ls-1": stored(),
      "/sets/set-1": () => ({}),
    });
    await openEdit();
    await fireEvent.changeText(
      await screen.findByLabelText("Weight in kilograms"),
      "100",
    );
    expect(screen.queryByText("Logged as 225 lb")).toBeNull();
    await fireEvent.press(save());
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0]).toEqual([
      "PATCH",
      "/sets/set-1",
      { weight: { value: 100, unit: "kg" }, reps: 5 },
    ]);
  });
  it("keeps the unit it opened with: a unit change mid-edit sends the stored weight as entered", async () => {
    serve({ "/workouts/ls-1": stored(), "/sets/set-1": () => ({}) });
    await openEdit();
    await screen.findByLabelText("Weight in kilograms");
    // The web switches the account to pounds and the foreground GET /me
    // brings it here while the sheet is open.
    await act(async () => {
      client.setQueryData(QUERY_KEYS.me, LB);
    });
    expect(screen.getByLabelText("Weight in kilograms").props.value).toBe(
      "102.06",
    );
    await fireEvent.changeText(screen.getByLabelText("Reps"), "6");
    await fireEvent.press(save());
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0]).toEqual([
      "PATCH",
      "/sets/set-1",
      { weight: { value: 225, unit: "lb" }, reps: 6 },
    ]);
  });

  it("a weight typed where none was stored is checked in its unit before sending", async () => {
    serve({
      "/workouts/ls-1": stored({ weightLbs: null, weight: null }),
      "/sets/set-1": () => ({}),
    });
    await openEdit();
    await fireEvent.changeText(
      await screen.findByLabelText("Weight in kilograms"),
      "4600",
    );
    await fireEvent.press(save());
    expect(
      await screen.findByText("Enter a weight of 4,535.92 kg or less."),
    ).toBeTruthy();
    expect(writes()).toEqual([]);
    await fireEvent.changeText(
      screen.getByLabelText("Weight in kilograms"),
      "100",
    );
    await fireEvent.press(save());
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0]).toEqual([
      "PATCH",
      "/sets/set-1",
      { weight: { value: 100, unit: "kg" }, reps: 5 },
    ]);
  });
});

describe("goals in kilograms (A4c design Screen 6)", () => {
  const BENCH: ActiveGoalDto = {
    exerciseArchived: false,
    gymId: null,
    gymName: null,
    gymArchived: false,
    createdAtIso: "2026-10-12T15:00:00.000Z",
    createdLabel: "Oct 12, 2026",
    goalId: "goal-bench",
    exerciseId: "ex-bench",
    exerciseName: "Barbell Bench Press",
    targetWeightLbs: 225,
    targetWeight: { lb: 225, kg: 102.06, unit: "lb" },
    targetReps: 5,
    // The server's text, in whichever unit the read had: never shown.
    targetLabel: "225 lb × 5",
    percent: 85,
    targetE1rm: 263,
    targetE1rmByUnit: { lb: 263, kg: 119.5 },
    best: null,
  };

  it("the target reads in the account's unit, from the per-unit field", async () => {
    expect(goalTargetText(BENCH, "kg")).toBe("102.06 kg × 5");
    expect(goalTargetText(BENCH, "lb")).toBe("225 lb × 5");
    await render(
      <Providers me={KG}>
        <GoalCard goal={BENCH} onPress={() => {}} />
      </Providers>,
    );
    expect(screen.getByText("102.06 kg × 5")).toBeTruthy();
    expect(screen.queryByText("225 lb × 5")).toBeNull();
  });

  it("Set goal takes a kilogram target and sends it with its unit", async () => {
    serve({
      "GET /exercises/ex-bench/goal-form": {
        kind: "ok",
        exercise: {
          id: "ex-bench",
          name: "Barbell Bench Press",
          meta: "Chest · Barbell",
          imageUrl: null,
        },
        gymVariable: false,
        gyms: [],
        defaultGymId: null,
      },
      "POST /goals": { id: "goal-new", outcome: "active" },
    });
    await render(
      <Providers me={KG}>
        <NewGoalScreen exerciseId="ex-bench" gymId={null} from="goals" />
      </Providers>,
    );
    await fireEvent.changeText(
      await screen.findByLabelText("Target weight in kilograms"),
      "102.5",
    );
    await fireEvent.changeText(screen.getByLabelText("Target reps"), "5");
    await fireEvent.press(screen.getByRole("button", { name: "Set goal" }));
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0]![2]).toEqual({
      exerciseId: "ex-bench",
      gymId: null,
      targetWeight: { value: 102.5, unit: "kg" },
      targetReps: 5,
    });
  });
});

describe("records and the trend in kilograms (A4c design Screen 7)", () => {
  const set = (lb: number, kg: number, reps: number, unit: "lb" | "kg") => ({
    weightLbs: lb,
    weight: { lb, kg, unit },
    reps,
    dateIso: "2026-11-10",
    dateLabel: "Nov 10",
  });
  const RECORDS: ExerciseRecordsDto = {
    kind: "loaded",
    bestSet: set(220.46, 100, 5, "kg"),
    bestE1rm: 257,
    bestE1rmByUnit: { lb: 257, kg: 116.5 },
    heaviest: set(225, 102.06, 3, "lb"),
    repRecords: [set(185, 83.91, 10, "lb"), set(225, 102.06, 3, "lb")],
  };

  it("every record tile prints and speaks kilograms", () => {
    const tiles = recordTiles(RECORDS, { unit: "kg" });
    const by = (k: string) => tiles.find((t) => t.key === k)!;
    expect(by("best-set").value).toBe("100 × 5");
    expect(by("best-set").spoken).toBe("Best set, 100 kilograms for 5, Nov 10");
    expect([by("best-e1rm").value, by("best-e1rm").unit]).toEqual([
      "116.5",
      "kg",
    ]);
    expect(by("heaviest").spoken).toBe(
      "Heaviest, 102.06 kilograms for 3, Nov 10",
    );
    expect(by("rep-records").note).toBe("83.91–102.06 kg");
    expect(by("rep-records").spoken).toBe(
      "Rep records, 2, from 83.91 to 102.06 kilograms",
    );
    // Pounds are unchanged.
    expect(recordTiles(RECORDS).find((t) => t.key === "heaviest")!.unit).toBe(
      "lb",
    );
  });

  it("a chart point reads and speaks kilograms", () => {
    const p = {
      index: 0,
      x: 0,
      y: 0,
      dateIso: "2026-11-10",
      dateLabel: "Nov 10",
      value: 116.5,
      setsLabel: "100 × 5 · 5",
      deload: false,
      projected: null,
      projectedY: null,
    };
    expect(pointReadout(p as never, "kg")).toBe(
      "Nov 10 · 116.5 kg · 100 × 5 · 5",
    );
    expect(pointSpoken(p as never, "kg")).toBe(
      "Nov 10, 116.5 kilograms, 100 kilograms for 5, 5",
    );
  });
});
