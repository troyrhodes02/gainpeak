/**
 * Overload 2.0 phase F4 (spec RD-F-17..RD-F-20): the iPhone Plan Builder
 * reorder settles. Just before the new order is applied, an update-only
 * LayoutAnimation over `motion.standard` is configured, unless Reduce
 * Motion is on; a 409 or a failed save settles back the same way. The
 * order sent, the selection haptic, the VoiceOver "position n of m" and the
 * Move up / Move down actions are unchanged, and the save is never delayed.
 */
import { AccessibilityInfo, LayoutAnimation } from "react-native";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";
import type { PlanSessionDto } from "@overload/shared/contracts/plan";
import { motion } from "@overload/shared/design/motion";
import { reorderPositionLabel } from "@overload/shared/plan/order";
import { ApiError } from "../src/api/errors";
import { SessionScreen } from "../src/plan/SessionScreen";
import { Providers } from "./harness";

const mockApi = { request: jest.fn() };
jest.mock("../src/api/ApiProvider", () => ({ useApi: () => mockApi }));
jest.mock("../src/config/env", () => ({
  ENV: { ok: true, config: { apiOrigin: "https://staging.test" } },
  APP_VERSION: "0.1.0",
  webOrigin: () => "https://staging.test",
}));
jest.mock("expo-router", () => ({
  Stack: { Screen: () => null },
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({}),
  useFocusEffect: () => {},
}));
const mockSelection = jest.fn();
const mockWarning = jest.fn();
jest.mock("../src/ui/haptics", () => ({
  haptic: {
    light: jest.fn(),
    success: jest.fn(),
    warning: () => mockWarning(),
    selection: () => mockSelection(),
  },
}));

function session(): PlanSessionDto {
  const slot = (id: string, name: string, position: number) => ({
    id,
    exerciseId: `e-${id}`,
    exerciseName: name,
    primaryMuscleLabel: "Legs",
    equipmentLabel: "Barbell",
    isCustom: false,
    imageUrl: null,
    isArchived: false,
    plannedSets: 3,
    targetRepMin: 8,
    targetRepMax: 10,
    position,
    requiresExternalWeight: true,
  });
  return {
    id: "s-lo",
    name: "Lower A",
    dayOfWeek: 4,
    mesocycle: { id: "m1", name: "Upper / Lower", status: "active" },
    exercises: [
      slot("se1", "Back Squat", 0),
      slot("se2", "Romanian Deadlift", 1),
      slot("se3", "Leg Press", 2),
    ],
    cardio: null,
  } as PlanSessionDto;
}

type Call = { path: string; method: string; body?: unknown };
let calls: Call[] = [];
function serve(put: unknown) {
  calls = [];
  mockApi.request.mockImplementation(
    async (path: string, opts?: { method?: string; body?: unknown }) => {
      const method = opts?.method ?? "GET";
      calls.push({ path, method, body: opts?.body });
      if (method === "GET" && path === "/mesocycles/m1/sessions/s-lo") {
        return session();
      }
      if (method === "PUT") {
        if (put instanceof Error) throw put;
        return put;
      }
      throw new ApiError("not_found", "nope", 404);
    },
  );
}
const writes = () => calls.filter((c) => c.method !== "GET");

let configure: jest.SpyInstance;
let spoken: jest.SpyInstance;
function reduceMotion(on: boolean) {
  jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(on);
}

beforeEach(() => {
  jest.clearAllMocks();
  configure = jest
    .spyOn(LayoutAnimation, "configureNext")
    .mockImplementation(() => {});
  spoken = jest
    .spyOn(AccessibilityInfo, "announceForAccessibility")
    .mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

async function openReorder() {
  await render(
    <Providers>
      <SessionScreen mesocycleId="m1" sessionId="s-lo" exerciseHref={null} />
    </Providers>,
  );
  await screen.findByText("Back Squat");
  // Let the Reduce Motion read answer.
  await act(async () => {});
  await fireEvent.press(screen.getByRole("button", { name: "Reorder" }));
}

const SETTLE = {
  duration: motion.standard.durationMs,
  update: { type: LayoutAnimation.Types.easeInEaseOut },
};

describe("F4 iPhone reorder settle", () => {
  it("Reduce Motion off: an update-only settle over motion.standard, then the same order, haptic and words as before", async () => {
    reduceMotion(false);
    serve({ id: "s-lo", order: ["se2", "se1", "se3"] });
    await openReorder();
    await fireEvent.press(
      screen.getByRole("button", { name: "Move Back Squat down" }),
    );
    expect(configure).toHaveBeenCalledTimes(1);
    expect(configure).toHaveBeenCalledWith(SETTLE);
    expect(SETTLE.duration).toBe(200);
    // Only `update`: a reorder creates and deletes nothing.
    expect(Object.keys(configure.mock.calls[0][0]).sort()).toEqual([
      "duration",
      "update",
    ]);
    // Unchanged: the whole order is sent at once (no delay), the selection
    // haptic, and VoiceOver's "position n of m".
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0]).toMatchObject({
      method: "PUT",
      body: { order: ["se2", "se1", "se3"] },
    });
    expect(mockSelection).toHaveBeenCalledTimes(1);
    expect(spoken).toHaveBeenCalledWith(
      reorderPositionLabel("Back Squat", 2, 3),
    );
    expect(reorderPositionLabel("Back Squat", 2, 3)).toBe(
      "Back Squat, position 2 of 3",
    );
    expect(
      screen.getByRole("button", { name: "Move Back Squat up" }).props
        .accessibilityState?.disabled,
    ).toBe(false);
  });

  it("Reduce Motion on: no settle; the order, haptic and words are the same", async () => {
    reduceMotion(true);
    serve({ id: "s-lo", order: ["se2", "se1", "se3"] });
    await openReorder();
    await fireEvent.press(
      screen.getByRole("button", { name: "Move Back Squat down" }),
    );
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(configure).not.toHaveBeenCalled();
    expect(mockSelection).toHaveBeenCalledTimes(1);
    expect(spoken).toHaveBeenCalledWith("Back Squat, position 2 of 3");
  });

  it("a 409 settles back the same way (RD-F-19), with the warning haptic", async () => {
    reduceMotion(false);
    serve(
      new ApiError(
        "conflict",
        "The exercises in this session changed. Review and try again.",
        409,
      ),
    );
    await openReorder();
    await fireEvent.press(
      screen.getByRole("button", { name: "Move Leg Press up" }),
    );
    expect(
      await screen.findByText("This session changed. Showing the latest."),
    ).toBeTruthy();
    expect(configure).toHaveBeenCalledTimes(2);
    expect(configure).toHaveBeenLastCalledWith(SETTLE);
    expect(mockWarning).toHaveBeenCalledTimes(1);
  });

  it("a failed save under Reduce Motion reverts with no settle", async () => {
    reduceMotion(true);
    serve(new ApiError("network", "offline"));
    await openReorder();
    await fireEvent.press(
      screen.getByRole("button", { name: "Move Back Squat down" }),
    );
    expect(
      await screen.findByText("Couldn't save. Your entries are still here."),
    ).toBeTruthy();
    expect(configure).not.toHaveBeenCalled();
  });

  it("the VoiceOver Move up / Move down actions still move (and settle)", async () => {
    reduceMotion(false);
    serve({ id: "s-lo", order: ["se1", "se3", "se2"] });
    await openReorder();
    const row = screen.getByLabelText(/^Leg Press/);
    expect(
      row.props.accessibilityActions.map((a: { name: string }) => a.name),
    ).toEqual(["moveUp"]);
    await act(async () => {
      row.props.onAccessibilityAction({
        nativeEvent: { actionName: "moveUp" },
      });
    });
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0].body).toEqual({ order: ["se1", "se3", "se2"] });
    expect(configure).toHaveBeenCalledWith(SETTLE);
    expect(spoken).toHaveBeenCalledWith("Leg Press, position 2 of 3");
  });
});
