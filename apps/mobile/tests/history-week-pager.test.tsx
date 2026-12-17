/**
 * The History week pager (Overload 2.0 phase F, UX-06; spec RD-F-1..RD-F-8):
 * `‹ Week 3 of 6 ›` with the range and block under the label; Previous week
 * and Next week as 44-point icon buttons named for VoiceOver, shown disabled
 * (never hidden) at a bound and while a week loads; a compact This week
 * (spoken "Back to this week") only off this week; the selection haptic on a
 * move; the new week spoken once shown; and a detail line that may take a
 * third line at the accessibility text sizes. In light and dark.
 */
import {
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import { AccessibilityInfo, Appearance } from "react-native";
import { useEffect, useState } from "react";
import type { HistoryWeekPagerLabel } from "@overload/shared/progression/logged-exercise-list";
import { colors } from "@overload/shared/design/tokens";
import { WeekPager } from "../src/history/WeekPager";
import { useThemeContext } from "../src/ui/ThemeProvider";
import { Providers } from "./harness";

let mockFontScale = 1;
jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => ({
  __esModule: true,
  default: () => ({
    width: 320,
    height: 568,
    scale: 2,
    fontScale: mockFontScale,
  }),
}));
// The SF Symbol drawn as a host view carrying its tint, so a test reads it.
jest.mock("../src/ui/Symbol", () => {
  const { View } = jest.requireActual("react-native");
  return {
    Symbol: ({ color }: { color: string }) => (
      <View testID="symbol" tint={color} />
    ),
  };
});
const mockSelection = jest.fn();
jest.mock("../src/ui/haptics", () => ({
  haptic: {
    light: jest.fn(),
    success: jest.fn(),
    warning: jest.fn(),
    selection: () => mockSelection(),
  },
}));

const WEEKS: HistoryWeekPagerLabel[] = [
  {
    title: "Week 1 of 6",
    detail: "Nov 23 – 29 · Strength Block 2",
    range: "Nov 23 – 29",
    context: "Strength Block 2",
    spoken: "Week 1 of 6, Nov 23 – 29, Strength Block 2",
  },
  {
    title: "Week 2 of 6",
    detail: "Nov 30 – Dec 6 · Strength Block 2",
    range: "Nov 30 – Dec 6",
    context: "Strength Block 2",
    spoken: "Week 2 of 6, Last week, Nov 30 – Dec 6, Strength Block 2",
  },
  {
    title: "Week 3 of 6",
    detail: "Dec 7 – 13 · Strength Block 2",
    range: "Dec 7 – 13",
    context: "Strength Block 2",
    spoken: "Week 3 of 6, This week, Dec 7 – 13, Strength Block 2",
  },
];

/** Three weeks: index 0 is the earliest, 2 is this week. */
function Harness({
  start = 2,
  busy = false,
}: {
  start?: number;
  busy?: boolean;
}) {
  const [i, setI] = useState(start);
  return (
    <WeekPager
      label={WEEKS[i]}
      busy={busy}
      onPrevious={i > 0 ? () => setI(i - 1) : null}
      onNext={i < 2 ? () => setI(i + 1) : null}
      onThisWeek={i === 2 ? null : () => setI(2)}
    />
  );
}

/** The in-app appearance, set the way Settings sets it. */
function Scheme({ scheme }: { scheme: "light" | "dark" }) {
  const { setPreference } = useThemeContext();
  useEffect(() => setPreference(scheme), [scheme, setPreference]);
  return null;
}

const show = (
  start = 2,
  busy = false,
  scheme: "light" | "dark" | null = null,
) =>
  render(
    <Providers>
      {scheme ? <Scheme scheme={scheme} /> : null}
      <Harness start={start} busy={busy} />
    </Providers>,
  );

const state = (name: string) =>
  screen.getByRole("button", { name }).props.accessibilityState;

beforeEach(() => {
  mockFontScale = 1;
  mockSelection.mockClear();
});

describe.each(["light", "dark"] as const)("WeekPager in %s", (scheme) => {
  beforeAll(() => {
    jest.spyOn(Appearance, "getColorScheme").mockReturnValue(scheme);
  });

  it("this week: the label, Previous week enabled, Next week disabled, no This week", async () => {
    await show(2);
    expect(screen.getByText("Week 3 of 6")).toBeTruthy();
    expect(screen.getByText("Dec 7 – 13")).toBeTruthy();
    expect(screen.getByText("Strength Block 2")).toBeTruthy();
    expect(
      screen.getByRole("header", {
        name: "Week 3 of 6, This week, Dec 7 – 13, Strength Block 2",
      }),
    ).toBeTruthy();
    expect(state("Previous week")).toMatchObject({ disabled: false });
    expect(state("Next week")).toMatchObject({ disabled: true });
    expect(screen.queryByText("This week")).toBeNull();
  });

  it("the earliest week: Previous week disabled (shown, not hidden), This week offered", async () => {
    await show(0);
    expect(state("Previous week")).toMatchObject({ disabled: true });
    expect(state("Next week")).toMatchObject({ disabled: false });
    expect(screen.getByText("This week")).toBeTruthy();
    expect(state("Back to this week")).toMatchObject({ disabled: false });
  });

  it("chevron icons: enabled in textSecondary, disabled in edgeStrong like ui/Pager (RD-F-25)", async () => {
    await show(2, false, scheme);
    const icon = (name: string) =>
      within(screen.getByRole("button", { name })).getByTestId("symbol").props
        .tint;
    expect(icon("Previous week")).toBe(colors[scheme].textSecondary);
    expect(icon("Next week")).toBe(colors[scheme].edgeStrong);
    // The same treatment as the other pagers, not RD-F-14's inputEdge.
    expect(icon("Next week")).not.toBe(colors[scheme].inputEdge);
    expect(colors[scheme].edgeStrong).not.toBe(colors[scheme].textSecondary);
  });
});

describe("WeekPager moves", () => {
  it("Previous, Next and This week move the week, give the selection haptic, and speak the new week", async () => {
    const spoken = jest
      .spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions")
      .mockImplementation(() => {});
    await show(2);
    // Nothing is spoken for the week first shown.
    expect(spoken).not.toHaveBeenCalled();
    await fireEvent.press(
      screen.getByRole("button", { name: "Previous week" }),
    );
    expect(screen.getByText("Week 2 of 6")).toBeTruthy();
    expect(mockSelection).toHaveBeenCalledTimes(1);
    expect(spoken).toHaveBeenLastCalledWith(
      "Week 2 of 6, Last week, Nov 30 – Dec 6, Strength Block 2",
      expect.anything(),
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "Previous week" }),
    );
    expect(screen.getByText("Week 1 of 6")).toBeTruthy();
    // A disabled chevron does nothing.
    await fireEvent.press(
      screen.getByRole("button", { name: "Previous week" }),
    );
    expect(screen.getByText("Week 1 of 6")).toBeTruthy();
    expect(mockSelection).toHaveBeenCalledTimes(2);
    spoken.mockRestore();
  });

  it("This week moves VoiceOver focus to the header (it goes away) and does not also announce", async () => {
    const spoken = jest
      .spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions")
      .mockImplementation(() => {});
    const focused = jest
      .spyOn(AccessibilityInfo, "sendAccessibilityEvent")
      .mockImplementation(() => {});
    await show(0);
    await fireEvent.press(
      screen.getByRole("button", { name: "Back to this week" }),
    );
    expect(screen.getByText("Week 3 of 6")).toBeTruthy();
    expect(mockSelection).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByRole("button", { name: "Back to this week" }),
    ).toBeNull();
    expect(focused).toHaveBeenCalledTimes(1);
    expect(focused).toHaveBeenCalledWith(expect.anything(), "focus");
    expect(spoken).not.toHaveBeenCalled();
    // A chevron afterwards announces again (focus stays on it).
    await fireEvent.press(
      screen.getByRole("button", { name: "Previous week" }),
    );
    expect(spoken).toHaveBeenLastCalledWith(
      "Week 2 of 6, Last week, Nov 30 – Dec 6, Strength Block 2",
      expect.anything(),
    );
    expect(focused).toHaveBeenCalledTimes(1);
    spoken.mockRestore();
    focused.mockRestore();
  });

  it("while a week loads every control holds still", async () => {
    await show(1, true);
    for (const name of ["Previous week", "Next week", "Back to this week"]) {
      expect(state(name)).toMatchObject({ disabled: true });
    }
    await fireEvent.press(screen.getByRole("button", { name: "Next week" }));
    expect(screen.getByText("Week 2 of 6")).toBeTruthy();
    expect(mockSelection).not.toHaveBeenCalled();
  });

  it("default text: the detail is one line, the range whole and the block shortened; large text: title and detail take up to three lines", async () => {
    await show(2);
    const detail = screen.getByTestId("history-week-detail");
    const range = within(detail).getByText("Dec 7 – 13");
    const block = within(detail).getByText("Strength Block 2");
    expect(range.props.numberOfLines).toBe(1);
    expect(block.props.numberOfLines).toBe(1);
    expect(block.props.ellipsizeMode).toBe("tail");
    expect(block.props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ flexShrink: 1 })]),
    );
    expect(screen.getByText("Week 3 of 6").props.numberOfLines).toBe(2);
    mockFontScale = 2;
    await show(2);
    expect(
      screen.getAllByText("Dec 7 – 13 · Strength Block 2").at(-1)!.props
        .numberOfLines,
    ).toBe(3);
    expect(screen.getAllByText("Week 3 of 6").at(-1)!.props.numberOfLines).toBe(
      3,
    );
  });
});
