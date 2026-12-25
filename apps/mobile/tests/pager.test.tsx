/**
 * The native pager (GainPeak 2.0 E5a; design.md §10.1, RD-E-70): Previous
 * and Next as 44-point icon buttons named for VoiceOver and disabled at the
 * ends, numbers first, current ± 1 and last with gaps, the current page
 * selected, "Page N of M" under the row and spoken once the page changes,
 * hidden with one page, and "2 of 7" at the accessibility text sizes.
 */
import { fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { useState } from "react";
import { pageMeta } from "@overload/shared/pagination/pager";
import { Pager } from "../src/ui/Pager";
import { Providers } from "./harness";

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
const mockSelection = jest.fn();
jest.mock("../src/ui/haptics", () => ({
  haptic: {
    light: jest.fn(),
    success: jest.fn(),
    warning: jest.fn(),
    selection: () => mockSelection(),
  },
}));

function Harness({ total, start = 1 }: { total: number; start?: number }) {
  const [page, setPage] = useState(start);
  return (
    <Pager meta={pageMeta(total, page, 10)} onChange={setPage} testID="p" />
  );
}

const show = (total: number, start = 1) =>
  render(
    <Providers>
      <Harness total={total} start={start} />
    </Providers>,
  );

beforeEach(() => {
  mockFontScale = 1;
  mockSelection.mockClear();
});

describe("Pager", () => {
  it("is hidden with one page", async () => {
    await show(10);
    expect(screen.queryByTestId("p")).toBeNull();
  });

  it("numbers first, current ± 1 and last, with gaps, the current selected", async () => {
    await show(70, 4);
    const labels = screen
      .getAllByRole("button")
      .map((b) => b.props.accessibilityLabel);
    expect(labels).toEqual([
      "Previous page",
      "Page 1",
      "Page 3",
      "Page 4",
      "Page 5",
      "Page 7",
      "Next page",
    ]);
    expect(
      screen.getAllByText("…", { includeHiddenElements: true }),
    ).toHaveLength(2);
    expect(
      screen.getByRole("button", { name: "Page 4" }).props.accessibilityState,
    ).toMatchObject({ selected: true });
    expect(
      screen.getByText("Page 4 of 7", { includeHiddenElements: true }),
    ).toBeTruthy();
  });

  it("disables Previous on the first page and Next on the last", async () => {
    await show(25, 1);
    expect(
      screen.getByRole("button", { name: "Previous page" }).props
        .accessibilityState,
    ).toMatchObject({ disabled: true });
    await fireEvent.press(screen.getByRole("button", { name: "Page 3" }));
    expect(
      screen.getByRole("button", { name: "Next page" }).props
        .accessibilityState,
    ).toMatchObject({ disabled: true });
    expect(
      screen.getByText("Page 3 of 3", { includeHiddenElements: true }),
    ).toBeTruthy();
  });

  it("moves a page, gives the selection haptic, and speaks the new page", async () => {
    const spoken = jest
      .spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions")
      .mockImplementation(() => {});
    await show(25, 1);
    // Nothing is spoken for the page first shown.
    expect(spoken).not.toHaveBeenCalledWith("Page 1 of 3", expect.anything());
    spoken.mockClear();
    await fireEvent.press(screen.getByRole("button", { name: "Next page" }));
    expect(mockSelection).toHaveBeenCalledTimes(1);
    expect(
      screen.getByText("Page 2 of 3", { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(spoken).toHaveBeenCalledWith("Page 2 of 3", expect.anything());
    // The current page does nothing.
    await fireEvent.press(screen.getByRole("button", { name: "Page 2" }));
    expect(mockSelection).toHaveBeenCalledTimes(1);
    spoken.mockRestore();
  });

  it("collapses the numbers to '2 of 7' at the accessibility text sizes", async () => {
    mockFontScale = 2;
    await show(70, 2);
    expect(screen.getByText("2 of 7")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Page 1" })).toBeNull();
    expect(screen.getByRole("button", { name: "Next page" })).toBeTruthy();
  });
});
