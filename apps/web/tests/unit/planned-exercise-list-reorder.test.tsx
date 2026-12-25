/**
 * @jest-environment jsdom
 */
import { act, useEffect, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { PlannedExerciseDto } from "@overload/shared/contracts/plan";

/**
 * Overload 2.0 phase F4 (spec RD-F-21..RD-F-24): web reorder feedback. After
 * a CONFIRMED move, once the refreshed list is shown, a polite status line
 * says "<Exercise>, position n of m" (the iPhone's words, shared). A failure
 * keeps the error toast and says nothing. Focus stays on the pressed arrow;
 * when that arrow is now disabled at the top or bottom, focus moves to the
 * row's other arrow, never to the page. Ordering semantics are unchanged:
 * the action gets the slot id and the direction.
 */

type Result =
  | { ok: true; data: { id: string } }
  | {
      ok: false;
      error: { code: string; message: string };
    };
const mockMove = jest.fn<
  Promise<Result>,
  [{ sessionExerciseId: string; direction: "up" | "down" }]
>();
jest.mock("@/app/(app)/plan/actions", () => ({
  moveSessionExerciseAction: (input: {
    sessionExerciseId: string;
    direction: "up" | "down";
  }) => mockMove(input),
}));
const mockToastError = jest.fn();
jest.mock("sonner", () => ({
  toast: { error: (...a: unknown[]) => mockToastError(...a) },
}));
jest.mock("@/components/plan/planned-exercise-dialog", () => ({
  PlannedExerciseDialog: () => null,
}));
jest.mock("@/components/plan/planned-exercise-row", () => ({
  PlannedExerciseRowContent: ({ e }: { e: { exerciseName: string } }) => (
    <span>{e.exerciseName}</span>
  ),
  plannedRowClass: () => "",
}));

import { PlannedExerciseList } from "@/components/plan/planned-exercise-list";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const slot = (
  id: string,
  name: string,
  position: number,
): PlannedExerciseDto => ({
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

const START: PlannedExerciseDto[] = [
  slot("se1", "Back Squat", 0),
  slot("se2", "Romanian Deadlift", 1),
  slot("se3", "Leg Press", 2),
];

/** The server's swap, as `moveSessionExercise` does it. */
function swapped(
  list: PlannedExerciseDto[],
  id: string,
  direction: "up" | "down",
): PlannedExerciseDto[] {
  const i = list.findIndex((e) => e.id === id);
  const j = direction === "up" ? i - 1 : i + 1;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next.map((e, position) => ({ ...e, position }));
}

let setList: (l: PlannedExerciseDto[]) => void = () => {};
let current: PlannedExerciseDto[] = START;
function Page() {
  const [list, set] = useState(START);
  // The server action's refresh: hand the page's setter to the mock.
  useEffect(() => {
    setList = (l) => {
      current = l;
      set(l);
    };
  }, []);
  return (
    <>
      <button type="button" data-outside>
        Elsewhere
      </button>
      <PlannedExerciseList
        mesocycleId="m1"
        sessionId="s1"
        sessionName="Lower A"
        dayLine="Thursday · 3 exercises"
        exercises={list}
      />
    </>
  );
}

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  jest.clearAllMocks();
  current = START;
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  // A confirmed move: the server swaps, refreshes the page, then answers.
  mockMove.mockImplementation(async ({ sessionExerciseId, direction }) => {
    setList(swapped(current, sessionExerciseId, direction));
    return { ok: true, data: { id: sessionExerciseId } };
  });
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const status = () => host.querySelector('[role="status"]')!;
const arrow = (id: string, dir: "up" | "down") =>
  host.querySelector<HTMLButtonElement>(`[data-move="${id}-${dir}"]`)!;

const outside = () => host.querySelector<HTMLButtonElement>("[data-outside]")!;

function toggle(name: "Reorder" | "Done") {
  const button = [...host.querySelectorAll("button")].find(
    (b) => b.textContent === name,
  )!;
  act(() => button.click());
}

async function openReorder() {
  act(() => root.render(<Page />));
  toggle("Reorder");
}

/** An action that answers only when `answer` is called. */
function deferredMove() {
  let answer: (r: Result) => void = () => {};
  mockMove.mockImplementationOnce(
    () => new Promise<Result>((resolve) => (answer = resolve)),
  );
  return (r: Result) => answer(r);
}

async function flush() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
}

async function press(button: HTMLButtonElement) {
  button.focus();
  await act(async () => {
    button.click();
    await Promise.resolve();
  });
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
}

describe("web reorder feedback (F4)", () => {
  it("a confirmed move: the status line says the new position, in the iPhone's words, and focus stays on the arrow", async () => {
    await openReorder();
    expect(status().getAttribute("aria-live")).toBe("polite");
    expect(status().className).toContain("sr-only");
    expect(status().textContent).toBe("");
    await press(arrow("se1", "down"));
    expect(mockMove).toHaveBeenCalledWith({
      sessionExerciseId: "se1",
      direction: "down",
    });
    expect(status().textContent).toBe("Back Squat, position 2 of 3");
    expect(document.activeElement).toBe(arrow("se1", "down"));
    expect(arrow("se1", "down").disabled).toBe(false);
  });

  it("reaching the bottom: the pressed Move down is disabled, so focus moves to the row's Move up", async () => {
    await openReorder();
    await press(arrow("se2", "down"));
    expect(status().textContent).toBe("Romanian Deadlift, position 3 of 3");
    expect(arrow("se2", "down").disabled).toBe(true);
    expect(document.activeElement).toBe(arrow("se2", "up"));
    expect(document.activeElement).not.toBe(document.body);
  });

  it("reaching the top: the pressed Move up is disabled, so focus moves to the row's Move down", async () => {
    await openReorder();
    await press(arrow("se2", "up"));
    expect(status().textContent).toBe("Romanian Deadlift, position 1 of 3");
    expect(arrow("se2", "up").disabled).toBe(true);
    expect(document.activeElement).toBe(arrow("se2", "down"));
  });

  it("a failed move: the error toast as before, nothing announced, focus back on the arrow", async () => {
    mockMove.mockResolvedValueOnce({
      ok: false,
      error: {
        code: "internal_error",
        message: "Couldn't reorder. Nothing changed.",
      },
    });
    await openReorder();
    await press(arrow("se1", "down"));
    expect(mockToastError).toHaveBeenCalledWith(
      "Couldn't reorder. Nothing changed.",
      { duration: Infinity },
    );
    expect(status().textContent).toBe("");
    expect(document.activeElement).toBe(arrow("se1", "down"));
  });

  it("a second move replaces the words", async () => {
    await openReorder();
    await press(arrow("se1", "down"));
    expect(status().textContent).toBe("Back Squat, position 2 of 3");
    await press(arrow("se1", "down"));
    expect(status().textContent).toBe("Back Squat, position 3 of 3");
    expect(document.activeElement).toBe(arrow("se1", "up"));
  });

  it("the status line is emptied at the start of each move, so the same words are spoken again", async () => {
    await openReorder();
    await press(arrow("se1", "down"));
    expect(status().textContent).toBe("Back Squat, position 2 of 3");
    const answer = deferredMove();
    await press(arrow("se1", "up"));
    // Pending: the region is empty before the next words arrive.
    expect(status().textContent).toBe("");
    act(() => setList(swapped(current, "se1", "up")));
    answer({ ok: true, data: { id: "se1" } });
    await flush();
    expect(status().textContent).toBe("Back Squat, position 1 of 3");
  });

  it("closing and reopening Reorder starts with an empty status line (always mounted)", async () => {
    await openReorder();
    await press(arrow("se1", "down"));
    expect(status().textContent).toBe("Back Squat, position 2 of 3");
    toggle("Done");
    expect(status()).toBeTruthy();
    expect(status().textContent).toBe("");
    toggle("Reorder");
    expect(status().textContent).toBe("");
  });

  it("a refresh triggered elsewhere neither announces nor takes focus", async () => {
    await openReorder();
    outside().focus();
    act(() => setList(swapped(current, "se2", "down")));
    await flush();
    expect(status().textContent).toBe("");
    expect(document.activeElement).toBe(outside());
  });

  it("a lifter who moved focus away while the move saved is not pulled back; the words still come", async () => {
    await openReorder();
    const answer = deferredMove();
    await press(arrow("se1", "down"));
    outside().focus();
    act(() => setList(swapped(current, "se1", "down")));
    answer({ ok: true, data: { id: "se1" } });
    await flush();
    expect(status().textContent).toBe("Back Squat, position 2 of 3");
    expect(document.activeElement).toBe(outside());
  });

  it("a confirmed move waits for the refreshed list before speaking (never the old position)", async () => {
    await openReorder();
    const answer = deferredMove();
    await press(arrow("se1", "down"));
    // The action answers before the page shows the new order.
    answer({ ok: true, data: { id: "se1" } });
    await flush();
    expect(status().textContent).toBe("");
    act(() => setList(swapped(current, "se1", "down")));
    await flush();
    expect(status().textContent).toBe("Back Squat, position 2 of 3");
    expect(document.activeElement).toBe(arrow("se1", "down"));
  });

  it("a request that fails outright: the error toast, nothing announced, focus back on the arrow, nothing left waiting", async () => {
    mockMove.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await openReorder();
    await press(arrow("se1", "down"));
    expect(mockToastError).toHaveBeenCalledWith(
      "Couldn't reorder. Nothing changed.",
      { duration: Infinity },
    );
    expect(status().textContent).toBe("");
    expect(document.activeElement).toBe(arrow("se1", "down"));
    expect(arrow("se1", "down").disabled).toBe(false);
    // Nothing is left armed: a later refresh says nothing.
    act(() => setList(swapped(current, "se1", "down")));
    await flush();
    expect(status().textContent).toBe("");
  });
});
