/**
 * @jest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import type { ExerciseCardDto } from "@overload/shared/contracts/logging";

/**
 * Weight Units on the web (A4c S4; GainPeak E8c-1, preview §5): Settings →
 * Units, the inline set editor and the set correction in kilograms, the goal
 * form, and the shared formatters every web surface reads through. The
 * preference is a view: a weight typed on the web always travels with its
 * own unit, and a stored weight left as shown goes back as it was entered.
 */
const mockSaveUnit = jest.fn();
const mockLogSet = jest.fn();
const mockEditSet = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: jest.fn(), push: jest.fn() }),
}));
jest.mock("@/app/(app)/settings/actions", () => ({
  updateWeightUnitAction: (...a: unknown[]) => mockSaveUnit(...a),
}));
jest.mock("@/app/(app)/log/actions", () => ({
  logSetAction: (...a: unknown[]) => mockLogSet(...a),
  setExerciseSkippedAction: jest.fn(),
}));
jest.mock("@/app/(app)/history/actions", () => ({
  editLoggedSetAction: (...a: unknown[]) => mockEditSet(...a),
}));
jest.mock("@/app/(app)/goals/actions", () => ({
  createGoalAction: jest.fn(),
}));
jest.mock("sonner", () => ({
  toast: Object.assign(jest.fn(), { success: jest.fn(), error: jest.fn() }),
}));

import { UnitsSetting } from "@/components/settings/units-setting";
import { ExerciseCard } from "@/components/logging/exercise-card";
import { EditSetDialog } from "@/components/logging/edit-set-dialog";
import { GoalTargetForm } from "@/components/goals/goal-target-form";
import { formatSetSummary, offerFor } from "@overload/shared/logging/set-entry";
import { weightGuidance } from "@overload/shared/logging/weight-guidance";
import { upNextDetail } from "@overload/shared/logging/workout-nav";
import { callHelp } from "@overload/shared/help/contextual";
import {
  formatCardSet,
  cardLines,
  CARD_DEFAULT_SELECTION,
} from "@overload/shared/cards/content";
import { goalBestLine, goalTargetLine } from "@overload/shared/goals/goal-card";
import { achievementTitle } from "@overload/shared/profile/achievements";
import {
  formatStoredWeight,
  formatStoredWeightWithUnit,
  storedWeightSpoken,
} from "@overload/shared/units/format";
import type { CardSourceDto } from "@overload/shared/contracts/cards";
import { UnitsGallery } from "@/app/design-system/units-gallery";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  jest.clearAllMocks();
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const q = (label: string) =>
  document.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;
const byText = (tag: string, t: string) =>
  [...document.querySelectorAll(tag)].find(
    (e) => e.textContent?.trim() === t,
  ) as HTMLElement | undefined;
function typeInto(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )!.set!;
  act(() => {
    setter.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("Settings → Units (A4c design Screen 1)", () => {
  const tiles = () =>
    [...host.querySelectorAll('[role="radio"]')] as HTMLButtonElement[];

  it("draws Pounds (lb) and Kilograms (kg) with the saved choice selected and the helper", () => {
    act(() => root.render(<UnitsSetting initial="lb" />));
    expect(host.querySelector("h2")?.textContent).toBe("Units");
    expect(
      [...host.querySelectorAll("[data-unit-tile]")].map((t) =>
        t.textContent?.trim(),
      ),
    ).toEqual(["Pounds (lb)", "Kilograms (kg)"]);
    expect(tiles().map((t) => t.getAttribute("aria-checked"))).toEqual([
      "true",
      "false",
    ]);
    expect(host.textContent).toContain(
      "Weights show and are typed in this unit. Your logged sets don't change.",
    );
  });

  it("a tap saves through the shipped action and says so politely", async () => {
    mockSaveUnit.mockResolvedValue({ ok: true, data: { weightUnit: "kg" } });
    act(() => root.render(<UnitsSetting initial="lb" />));
    await act(async () => tiles()[1].click());
    expect(mockSaveUnit).toHaveBeenCalledWith("kg");
    expect(tiles()[1].getAttribute("aria-checked")).toBe("true");
    expect(host.querySelector('[aria-live="polite"]')?.textContent).toBe(
      "Units: Kilograms.",
    );
    expect(host.querySelector('[role="alert"]')).toBeNull();
  });

  it("a failed save puts the tile back and says so inline", async () => {
    mockSaveUnit.mockResolvedValue({
      ok: false,
      error: { code: "internal_error", message: "x" },
    });
    act(() => root.render(<UnitsSetting initial="lb" />));
    await act(async () => tiles()[1].click());
    expect(tiles()[0].getAttribute("aria-checked")).toBe("true");
    expect(host.querySelector('[role="alert"]')?.textContent).toBe(
      "Couldn't save your units. Try again.",
    );
  });

  it("the last choice wins when saves overlap", async () => {
    let first: (v: unknown) => void = () => {};
    mockSaveUnit
      .mockImplementationOnce(() => new Promise((r) => (first = r)))
      .mockResolvedValueOnce({ ok: true, data: { weightUnit: "lb" } });
    act(() => root.render(<UnitsSetting initial="lb" />));
    await act(async () => tiles()[1].click());
    await act(async () => tiles()[0].click());
    await act(async () => first({ ok: true, data: { weightUnit: "kg" } }));
    expect(tiles()[0].getAttribute("aria-checked")).toBe("true");
  });
});

const open = (n: number) => ({
  setNumber: n,
  loggedSetId: null,
  weightLbs: null,
  reps: null,
  rir: null,
  saved: false,
  extra: false,
});

const card: ExerciseCardDto = {
  loggedExerciseId: "le-1",
  performedExerciseName: "Barbell Bench Press",
  plannedExerciseName: "Barbell Bench Press",
  performedExerciseId: "ex-1",
  plannedPrimaryMuscle: "chest",
  swapped: false,
  performedArchived: false,
  isGymVariable: false,
  requiresExternalWeight: true,
  equipmentType: "barbell",
  gymName: null,
  plannedSets: 3,
  plannedRepRange: { min: 6, max: 8 },
  suggestedWeightLbs: 225,
  suggestedWeight: { lb: 225, kg: 102.06, unit: "lb" },
  workingWeightFromBaseline: false,
  previousPerformance: null,
  referencePerformance: null,
  weightContext: "trusted",
  skipped: false,
  sets: [open(1), open(2), open(3)],
};

describe("the inline set editor in kilograms (A4c design Screen 3)", () => {
  const weightBox = (n: number) =>
    q(`Set ${n} weight in kilograms`) as HTMLInputElement;
  const logButton = () =>
    [...document.querySelectorAll("button")].find((b) =>
      b.getAttribute("aria-label")?.startsWith("Log set"),
    )!;

  it("offers last time's weight in kilograms, with kilogram steps", () => {
    act(() =>
      root.render(<ExerciseCard unit="kg" exercise={card} gymLocked={false} />),
    );
    expect(weightBox(1).value).toBe("102.06");
    expect(q("Weight step, 2.5 kilograms. Change step")).toBeTruthy();
    expect(q("Increase weight by 2.5 kilograms")).toBeTruthy();
  });

  it("Log set sends the typed kilograms with their unit, never pounds", async () => {
    mockLogSet.mockResolvedValue({ ok: true, data: {} });
    act(() =>
      root.render(<ExerciseCard unit="kg" exercise={card} gymLocked={false} />),
    );
    typeInto(weightBox(1), "100");
    await act(async () => q("One rep more")!.click());
    expect(logButton().getAttribute("aria-label")).toBe(
      "Log set 1, 100 kilograms for 6 reps",
    );
    await act(async () => logButton().click());
    expect(mockLogSet).toHaveBeenCalledWith({
      loggedExerciseId: "le-1",
      setNumber: 1,
      weight: { value: 100, unit: "kg" },
      reps: 6,
      rir: null,
    });
  });

  it("RD-E-112: a box left showing the offer sends the offer as entered, not its kilograms", async () => {
    mockLogSet.mockResolvedValue({ ok: true, data: {} });
    // Set 1 was typed as 180 lb; the next box shows it as 81.65 kg.
    const saved = {
      ...open(1),
      loggedSetId: "s-1",
      weightLbs: 180,
      weight: { lb: 180, kg: 81.65, unit: "lb" as const },
      reps: 6,
      saved: true,
    };
    act(() =>
      root.render(
        <ExerciseCard
          unit="kg"
          exercise={{ ...card, sets: [saved, open(2), open(3)] }}
          gymLocked={false}
        />,
      ),
    );
    expect(weightBox(2).value).toBe("81.65");
    await act(async () => q("One rep more")!.click());
    await act(async () => logButton().click());
    // Not { value: 81.65, unit: "kg" }, which would store 180.01 lb.
    expect(mockLogSet).toHaveBeenLastCalledWith(
      expect.objectContaining({
        setNumber: 2,
        weight: { value: 180, unit: "lb" },
      }),
    );
  });

  it("RD-E-112: stepping away and back to the offer still sends it as entered; a new number is typed", async () => {
    mockLogSet.mockResolvedValue({ ok: true, data: {} });
    act(() =>
      root.render(<ExerciseCard unit="kg" exercise={card} gymLocked={false} />),
    );
    // Last time 225 lb, shown as 102.06 kg.
    await act(async () => q("Increase weight by 2.5 kilograms")!.click());
    expect(weightBox(1).value).toBe("104.56");
    await act(async () => q("Decrease weight by 2.5 kilograms")!.click());
    expect(weightBox(1).value).toBe("102.06");
    await act(async () => q("One rep more")!.click());
    await act(async () => logButton().click());
    expect(mockLogSet).toHaveBeenLastCalledWith(
      expect.objectContaining({ weight: { value: 225, unit: "lb" } }),
    );
    // A different number is the lifter's own, in the box's unit.
    await act(async () => q("Increase weight by 2.5 kilograms")!.click());
    await act(async () => logButton().click());
    expect(mockLogSet).toHaveBeenLastCalledWith(
      expect.objectContaining({ weight: { value: 104.56, unit: "kg" } }),
    );
  });

  it("refuses more than 4,535.92 kg before sending", async () => {
    act(() =>
      root.render(<ExerciseCard unit="kg" exercise={card} gymLocked={false} />),
    );
    typeInto(weightBox(1), "4535.93");
    await act(async () => q("One rep more")!.click());
    await act(async () => logButton().click());
    expect(mockLogSet).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain(
      "Enter a weight of 4,535.92 kg or less.",
    );
  });

  it("a saved set shows as typed and offers its own kilograms to the next set", () => {
    const saved = {
      ...open(1),
      loggedSetId: "s-1",
      weightLbs: 220.46,
      weight: { lb: 220.46, kg: 100, unit: "kg" as const },
      reps: 6,
      saved: true,
    };
    act(() =>
      root.render(
        <ExerciseCard
          unit="kg"
          exercise={{ ...card, sets: [saved, open(2), open(3)] }}
          gymLocked={false}
        />,
      ),
    );
    expect(
      q("Set 1, 100 kilograms, 6 reps, logged. Correct this set"),
    ).toBeTruthy();
    expect(weightBox(2).value).toBe("100");
  });
});

describe("the set correction in kilograms (A4c design Screen 4)", () => {
  const props = {
    loggedSetId: "ls-1",
    setNumber: 2,
    exerciseName: "Barbell Bench Press",
    requiresExternalWeight: true,
    weightLbs: 225,
    weight: { lb: 225, kg: 102.06, unit: "lb" as const },
    reps: 8,
    rir: 2,
  };
  const openDialog = async () => {
    act(() => root.render(<EditSetDialog unit="kg" {...props} />));
    await act(async () => byText("button", "edit")!.click());
  };
  const weightInput = () =>
    [...document.querySelectorAll("input")].find(
      (i) => i.id === "w-ls-1",
    ) as HTMLInputElement;

  it("labels the field in kilograms, prefilled converted, and says how it was logged", async () => {
    await openDialog();
    expect(byText("label", "Weight (kg)")).toBeTruthy();
    expect(weightInput().value).toBe("102.06");
    expect(document.body.textContent).toContain("Logged as 225 lb");
  });

  it("saving reps alone sends the weight exactly as it was entered", async () => {
    mockEditSet.mockResolvedValue({ ok: true, data: {} });
    await openDialog();
    const reps = [...document.querySelectorAll("input")].find(
      (i) => i.id === "r-ls-1",
    ) as HTMLInputElement;
    typeInto(reps, "9");
    await act(async () => byText("button", "Save")!.click());
    expect(mockEditSet).toHaveBeenCalledWith(
      expect.objectContaining({
        loggedSetId: "ls-1",
        weight: { value: 225, unit: "lb" },
        reps: 9,
      }),
    );
  });

  it("a changed weight is sent as typed, in kilograms", async () => {
    mockEditSet.mockResolvedValue({ ok: true, data: {} });
    await openDialog();
    typeInto(weightInput(), "105");
    expect(document.body.textContent).not.toContain("Logged as 225 lb");
    await act(async () => byText("button", "Save")!.click());
    expect(mockEditSet).toHaveBeenCalledWith(
      expect.objectContaining({ weight: { value: 105, unit: "kg" } }),
    );
  });
});

describe("the goal form in kilograms (A4c design Screen 6)", () => {
  it("types the target in kilograms and sends its unit", () => {
    const html = renderToStaticMarkup(
      <GoalTargetForm
        unit="kg"
        exerciseId="ex-1"
        gymVariable={false}
        gyms={[]}
        defaultGymId={null}
      />,
    );
    expect(html).toContain("Target weight in kilograms");
    expect(html).toMatch(/name="targetWeightUnit"[^>]*value="kg"/);
    expect(html).toContain('name="targetWeight"');
    expect(html).not.toContain("targetWeightLbs");
    expect(html).toMatch(/>kg<\/span>/);
  });
});

describe("the shared words in kilograms (A4c spec §8.4)", () => {
  it("a set typed in kilograms prints as typed; one in pounds, converted", () => {
    const sets = [
      {
        weightLbs: 220.46,
        weight: { lb: 220.46, kg: 100, unit: "kg" as const },
        reps: 5,
      },
      {
        weightLbs: 220.46,
        weight: { lb: 220.46, kg: 100, unit: "kg" as const },
        reps: 5,
      },
    ];
    expect(formatSetSummary(sets, "kg")).toBe("100 × 5, 5");
    expect(formatSetSummary(sets, "lb")).toBe("220.46 × 5, 5");
    expect(formatSetSummary(sets)).toBe("220.46 × 5, 5");
  });

  it("RD-E-101: 0.01 lb reads <0.01 kg, never 0 kg", () => {
    expect(formatStoredWeight(0)).toBe("<0.01");
    expect(formatStoredWeightWithUnit(0, "kg")).toBe("<0.01 kg");
    expect(storedWeightSpoken(0, "kg")).toBe("less than 0.01 kilograms");
    expect(
      formatSetSummary(
        [{ weightLbs: 0.01, weight: { lb: 0.01, kg: 0, unit: "lb" }, reps: 5 }],
        "kg",
      ),
    ).toBe("<0.01 × 5");
  });

  it("the offer is in the box's unit, and pounds when no unit is given", () => {
    const args = {
      requiresExternalWeight: true,
      sets: [],
      workingWeightLbs: 225,
      workingWeight: { lb: 225, kg: 102.06, unit: "lb" as const },
    };
    expect(offerFor(args, "kg")?.value).toBe(102.06);
    expect(offerFor(args, "kg")?.entered).toEqual({ value: 225, unit: "lb" });
    // A machine's baseline has no typed unit: its pounds.
    expect(
      offerFor({ ...args, workingWeight: undefined }, "kg")?.entered,
    ).toEqual({ value: 225, unit: "lb" });
    expect(offerFor(args)).toEqual({
      weightLbs: 225,
      source: { kind: "working_weight", fromBaseline: false },
    });
  });

  it("RD-E-102: Use is offered in the unit, and not for a suggestion the box would refuse", () => {
    const base = {
      offer: null,
      typed: null,
      callKind: "progress",
      externalLoad: true,
      anySaved: false,
      unit: "kg" as const,
    };
    expect(
      weightGuidance({ ...base, suggestedLbs: 230, suggested: 104.5 }).use,
    ).toEqual({ lbs: 230, value: 104.5, label: "Use 104.5 kg" });
    expect(
      weightGuidance({ ...base, suggestedLbs: 10005, suggested: 4538.2 }).use,
    ).toBeNull();
  });

  it("Up next, the call's help title, cards, goals and achievements read in kilograms", () => {
    expect(
      upNextDetail(
        {
          sets: [],
          plannedSets: 3,
          plannedRepRange: { min: 5, max: 5 },
          openEnded: false,
          requiresExternalWeight: true,
          suggestedWeightLbs: 225,
          suggestedWeight: { lb: 225, kg: 102.06, unit: "lb" },
          weightContext: "trusted",
          skipped: false,
        } as unknown as Parameters<typeof upNextDetail>[0],
        "kg",
      ),
    ).toContain("102.06 kg");
    const help = callHelp({
      recommendation: {
        kind: "progress",
        tone: "strong",
        action: "Try 104.5 kg today",
        evidence: "Top of range 2 sessions running",
      },
      tag: null,
      rirEffect: null,
      repTarget: "5",
      when: "today",
      externalLoad: true,
      unit: "kg",
    });
    expect(help?.title).toBe("Why +2.5 kg today?");
    expect(formatCardSet(100, 5, "kg")).toBe("100 kg × 5");
    const set = {
      kind: "set",
      exerciseName: "Bench",
      weightLbs: 220.46,
      weight: { lb: 220.46, kg: 100, unit: "kg" },
      reps: 5,
      dateIso: "2026-12-01",
      identity: { displayName: null, username: null },
    } as unknown as CardSourceDto;
    expect(cardLines(set, CARD_DEFAULT_SELECTION, "kg")).toMatchObject({
      result: "100 kg × 5",
      spoken: { result: "100 kilograms, 5 reps" },
    });
    expect(
      goalBestLine(
        {
          e1rm: 263,
          e1rmByUnit: { lb: 263, kg: 119 },
          weightLbs: 225,
          weight: { lb: 225, kg: 102.06, unit: "lb" },
          reps: 5,
          dateIso: "2026-12-01",
          dateLabel: "Dec 1",
        },
        "kg",
      ),
    ).toBe("119 kg e1RM · from 102.06 × 5 · Dec 1");
    expect(goalTargetLine(263, "kg", { lb: 263, kg: 119 })).toBe("119 kg e1RM");
    expect(
      achievementTitle(
        {
          kind: "goal_reached",
          exerciseName: "Bench",
          targetWeightLbs: 220.46,
          targetWeight: { lb: 220.46, kg: 100, unit: "kg" },
          targetReps: 5,
          gymName: null,
        } as never,
        "kg",
      ),
    ).toBe("Bench 100 × 5");
  });
});

describe("the gallery's kilogram fixtures (A4c §8.4; review of #542, M2)", () => {
  it("draws Units on kg, the kg editor and step sheet, Logged as, records and goal detail", () => {
    act(() => root.render(<UnitsGallery />));
    const checked = (scope: string) =>
      [...host.querySelectorAll(`${scope} [aria-checked="true"]`)].map(
        (e) => e.getAttribute("aria-label") ?? e.textContent?.trim(),
      );
    expect(
      host
        .querySelector('[data-unit-tile="kg"] [role="radio"]')
        ?.getAttribute("aria-checked"),
    ).toBe("true");
    expect(q("Set 1 weight in kilograms")).toBeTruthy();
    expect((q("Set 1 weight in kilograms") as HTMLInputElement).value).toBe(
      "81.65",
    );
    expect(host.textContent).toContain("Use 84 kg");
    expect(checked('[aria-label="Weight step"]')).toEqual(["2.5 kilograms"]);
    expect(host.textContent).toContain("Logged as 225 lb");
    expect(host.textContent).toContain("81.65 × 8");
    expect(host.textContent).toContain("120 kg × 5");
    expect(host.textContent).toContain("140 kg e1RM");
    // A view only: no Archive control without its action.
    expect(byText("button", "Archive goal")).toBeUndefined();
  });
});
