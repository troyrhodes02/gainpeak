/**
 * GainPeak E2 (O2-E): the Balanced workout card on iPhone against the
 * r3a-workout and r3a-workoutKb boards (design.md §3.6, §6), with the two
 * owner corrections:
 *
 * - UX-02 (RD-E-40): the weight and reps boxes are one size and one baseline,
 *   focused or not; the numerals are centred and step down by length.
 * - UX-03 (RD-E-41): an upcoming set row has no trailing "Next".
 *
 * Presentation only: the same API calls as before (workout-a3.test.tsx).
 */
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import { colors } from "@overload/shared/design/tokens";
import { SET_ENTRY_BOX } from "@overload/shared/design/set-entry";
import { ApiError } from "../src/api/errors";
import { WorkoutScreen } from "../src/workout/WorkoutScreen";
import { card, rows, view, workout } from "./fixtures/workout";
import { autoConfirmFinish, Providers } from "./harness";

let mockFontScale = 1;
jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => ({
  __esModule: true,
  default: () => ({
    width: 390,
    height: 844,
    scale: 3,
    fontScale: mockFontScale,
  }),
}));
// Symbols render as a View named for the symbol, so a test can find one.
jest.mock("../src/ui/Symbol", () => {
  const { createElement } = jest.requireActual("react");
  const { View } = jest.requireActual("react-native");
  return {
    Symbol: ({ name }: { name: string }) =>
      createElement(View, { testID: `symbol-${name}` }),
  };
});
const mockApi = { request: jest.fn() };
jest.mock("../src/api/ApiProvider", () => ({ useApi: () => mockApi }));
jest.mock("expo-router", () => ({
  Stack: { Screen: () => null },
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    navigate: jest.fn(),
    dismissAll: jest.fn(),
  },
  useLocalSearchParams: () => ({}),
  useFocusEffect: () => {},
}));
jest.mock("expo-haptics", () => ({
  notificationAsync: jest.fn(async () => {}),
  impactAsync: jest.fn(async () => {}),
  selectionAsync: jest.fn(async () => {}),
  NotificationFeedbackType: { Success: "s", Warning: "w" },
  ImpactFeedbackStyle: { Light: "l" },
}));

function serve(routes: Record<string, unknown>) {
  mockApi.request.mockImplementation(async (raw: string) => {
    const r = routes[raw.replace(/\?fields=core$/, "")];
    if (r === undefined) throw new ApiError("not_found", "nope", 404);
    return r;
  });
}

const flat = (s: unknown): Record<string, unknown> =>
  Array.isArray(s)
    ? Object.assign({}, ...s.map(flat))
    : s && typeof s === "object"
      ? (s as Record<string, unknown>)
      : {};

/** Set 1 saved, set 2 current, set 3 upcoming: the board's state. */
const oneSaved = () =>
  view(
    workout({
      exercises: [
        card({
          sets: rows(3).map((r, i) =>
            i === 0
              ? {
                  ...r,
                  loggedSetId: "s1",
                  weightLbs: 185,
                  reps: 8,
                  saved: true,
                }
              : r,
          ),
          suggestedWeightLbs: 185,
        }),
      ],
    }),
  );

async function open() {
  await render(
    <Providers>
      <WorkoutScreen loggedSessionId="ls-1" />
    </Providers>,
  );
  await screen.findByRole("header", { name: "Barbell Bench Press" });
}

const weightBox = () => screen.getByLabelText(/^Set \d+ weight in pounds$/);
const repsBox = () => screen.getByLabelText(/^Set \d+ reps$/);
const boxes = () => screen.getAllByTestId("number-box");
const outlines = () => screen.getAllByTestId("number-outline");

let finishConfirm: jest.SpyInstance;
beforeEach(() => {
  jest.clearAllMocks();
  finishConfirm = autoConfirmFinish();
});
afterEach(() => {
  finishConfirm.mockRestore();
  jest.restoreAllMocks();
});

describe("UX-03: no trailing Next on an upcoming set (RD-E-41)", () => {
  it("the upcoming row shows its offered value and nothing after it", async () => {
    serve({ "/workouts/ls-1": oneSaved() });
    await open();
    const upcoming = screen.getByLabelText("Set 3, not logged yet");
    expect(within(upcoming).queryByText("Next")).toBeNull();
    // Its offered value, in "lb" (the board; A4c RD-U13).
    expect(within(upcoming).getByText("185 lb × –")).toBeTruthy();
    // The saved row reads "Done", and the current set says Now.
    expect(screen.getByText("185 lb × 8")).toBeTruthy();
    expect(screen.getByText("Set 2 · Now")).toBeTruthy();
  });
});

describe("UX-02: one box, one baseline, centred numerals (RD-E-40)", () => {
  it("weight and reps share one box size", async () => {
    serve({ "/workouts/ls-1": oneSaved() });
    await open();
    const [weight, reps] = boxes().map((b) => flat(b.props.style));
    for (const box of [weight, reps]) {
      expect(box.minHeight).toBe(SET_ENTRY_BOX.height);
      expect(box.borderRadius).toBe(SET_ENTRY_BOX.radius);
      // The outline is drawn over the box, never as its own border.
      expect(box.borderWidth).toBeUndefined();
      expect(box.justifyContent).toBe("center");
    }
    expect(weight.marginHorizontal).toBe(reps.marginHorizontal);
    expect(weight.paddingHorizontal).toBe(reps.paddingHorizontal);
  });

  it("focus changes only colors: no size, padding or border width moves", async () => {
    serve({ "/workouts/ls-1": oneSaved() });
    await open();
    const before = flat(boxes()[0].props.style);
    const outlineBefore = flat(outlines()[0].props.style);
    expect(outlineBefore.borderColor).toBe("transparent");
    expect(outlineBefore.borderWidth).toBe(SET_ENTRY_BOX.outlineWidth);
    expect(screen.getAllByTestId("number-underline")).toHaveLength(2);

    await act(async () => {
      fireEvent(weightBox(), "focus");
    });
    const after = flat(boxes()[0].props.style);
    const outlineAfter = flat(outlines()[0].props.style);
    for (const key of [
      "minHeight",
      "height",
      "marginHorizontal",
      "paddingHorizontal",
      "paddingVertical",
      "borderWidth",
      "borderRadius",
    ])
      expect(after[key]).toBe(before[key]);
    expect(outlineAfter.borderWidth).toBe(SET_ENTRY_BOX.outlineWidth);
    // The full-strength focus ring (3:1, A6), not the accent edge.
    expect(outlineAfter.borderColor).toBe(colors.light.ring);
    // The focused box fills (light: surfaceRaised); the underline hides.
    expect(after.backgroundColor).toBe(colors.light.surfaceRaised);
    expect(screen.getAllByTestId("number-underline")).toHaveLength(1);
  });

  it("the field carries no line height or vertical padding, so iOS centres it", async () => {
    serve({ "/workouts/ls-1": oneSaved() });
    await open();
    for (const input of [weightBox(), repsBox()]) {
      const s = flat(input.props.style);
      expect(s.lineHeight).toBeUndefined();
      expect(s.paddingVertical).toBe(0);
      expect(s.fontFamily).toBe("Geist_500Medium");
      expect(input.props.allowFontScaling).toBe(false);
    }
    // The number and its unit share a baseline in a centred row.
    const row = flat(screen.getAllByTestId("number-row")[0].props.style);
    expect(row.alignItems).toBe("baseline");
    expect(row.justifyContent).toBe("center");
  });

  it("the numeral is 46 up to four characters and steps down so long values fit", async () => {
    serve({ "/workouts/ls-1": oneSaved() });
    await open();
    const size = () => flat(weightBox().props.style).fontSize;
    await fireEvent.changeText(weightBox(), "185");
    expect(size()).toBe(46);
    await fireEvent.changeText(weightBox(), "1000");
    expect(size()).toBe(46);
    await fireEvent.changeText(weightBox(), "102.5");
    expect(size()).toBe(40);
    await fireEvent.changeText(weightBox(), "102.25");
    expect(size()).toBe(34);
    await fireEvent.changeText(weightBox(), "9999.99");
    expect(size()).toBe(30);
    // Reps take the same rule: the two fields are symmetrical.
    await fireEvent.changeText(repsBox(), "8");
    expect(flat(repsBox().props.style).fontSize).toBe(46);
  });

  it("larger text grows the numeral up to 1.3×, then the box grows rather than clipping", async () => {
    mockFontScale = 2;
    try {
      serve({ "/workouts/ls-1": oneSaved() });
      await open();
      await fireEvent.changeText(weightBox(), "185");
      // 46 × 1.3, capped (no measured width in a test render).
      expect(flat(weightBox().props.style).fontSize).toBe(60);
      // The box keeps its minimum and has no fixed height to clip to.
      const box = flat(boxes()[0].props.style);
      expect(box.minHeight).toBe(SET_ENTRY_BOX.height);
      expect(box.height).toBeUndefined();
    } finally {
      mockFontScale = 1;
    }
  });
});

describe("UX-02 review: long values and large text (PR #533)", () => {
  // Geist 500, tabular, −0.04em (measured): a digit 0.572 em, the point 0.173.
  const em = (v: string) =>
    [...v].reduce((n, ch) => n + (ch === "." ? 0.173 : 0.572), 0);

  it("the field is as wide as its value plus caret room, so a long value never scrolls and clips", async () => {
    serve({ "/workouts/ls-1": oneSaved() });
    await open();
    // The box's measured width at 390 pt and the unit beside the number.
    await act(async () => {
      fireEvent(boxes()[0], "layout", {
        nativeEvent: { layout: { width: 134, height: 62, x: 0, y: 0 } },
      });
      fireEvent(within(boxes()[0]).getByText("lb"), "layout", {
        nativeEvent: { layout: { width: 13, height: 20, x: 0, y: 0 } },
      });
    });
    const room = 134 - 2 * 4 - 13 - 5;
    for (const v of ["9", "99", "999", "9999", "9999.", "9999.9", "9999.99"]) {
      await fireEvent.changeText(weightBox(), v);
      const s = flat(weightBox().props.style);
      const width = Math.max(em(v), em("00")) + 0.1;
      expect(s.width).toBe(Math.ceil(width * (s.fontSize as number)));
      // The whole field, caret room included, fits the box's room.
      expect(s.width).toBeLessThanOrEqual(room + 1);
      // Never a shrink-to-text field that iOS scrolls for the caret.
      expect(s.flexShrink).toBeUndefined();
      // A smaller numeral keeps the same field height as the reps field.
      expect(s.height).toBe(Math.ceil(46 * 1.3));
      expect(flat(repsBox().props.style).height).toBe(s.height);
    }
  });

  it("both fields have one explicit height (Geist's 1.3 em line box), focused or not, at the largest text", async () => {
    mockFontScale = 3.1;
    try {
      serve({ "/workouts/ls-1": oneSaved() });
      await open();
      await fireEvent.changeText(weightBox(), "185");
      await fireEvent.changeText(repsBox(), "8");
      const w = flat(weightBox().props.style);
      const r = flat(repsBox().props.style);
      expect(w.fontSize).toBe(60);
      expect(w.height).toBe(Math.ceil(60 * 1.3));
      expect(r.height).toBe(w.height);
      await act(async () => {
        fireEvent(weightBox(), "focus");
      });
      expect(flat(weightBox().props.style).height).toBe(w.height);
      expect(flat(weightBox().props.style).width).toBe(w.width);
    } finally {
      mockFontScale = 1;
    }
  });
});

describe("the pager row at accessibility text sizes (PR #533 review)", () => {
  it("wraps the position and All exercises onto two lines instead of overlapping", async () => {
    serve({ "/workouts/ls-1": oneSaved() });
    await open();
    const row = flat(screen.getByTestId("exercise-pager-row").props.style);
    expect(row.flexWrap).toBe("wrap");
    expect(row.rowGap).toBeGreaterThan(0);
    // The position may wrap too: it is never forced onto one line.
    const position = screen.getByText(/^Exercise \d+ of \d+$/);
    expect(position.props.numberOfLines).toBeUndefined();
  });
});

describe("Log set carries the checkmark (PR #533 review)", () => {
  it("leads with the icon map's logSet symbol, as the board and the web do", async () => {
    serve({ "/workouts/ls-1": oneSaved() });
    await open();
    const bar = screen.getByTestId("log-set-bar");
    expect(
      within(bar).getByTestId("symbol-checkmark", {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();
  });
});

describe("the current set (design.md §3.6)", () => {
  it("is the editor shape: radius 20, the accent edge, the 4-point halo and the top light", async () => {
    serve({ "/workouts/ls-1": oneSaved() });
    await open();
    const editor = screen.getByTestId("set-editor");
    const s = flat(editor.props.style);
    expect(s.borderRadius).toBe(20);
    expect(s.borderWidth).toBe(1);
    expect(s.borderColor).toBe(colors.light.accentEdge);
    // Light: a white card inside the white exercise card (dark: raised).
    expect(s.backgroundColor).toBe(colors.light.surface);
    const halo = flat(within(editor).getByTestId("selection-halo").props.style);
    expect(halo.borderWidth).toBe(4);
    expect(halo.borderColor).toBe(colors.light.selectionHalo);
    expect(
      within(editor).getByTestId("top-light", { includeHiddenElements: true }),
    ).toBeTruthy();
    // No shadow on it at all (OD-15).
    expect(s.shadowOpacity).toBeUndefined();
  });
});
