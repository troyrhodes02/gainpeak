/**
 * Overload 2.0 B (spec §11.1, RD-B-26; design §3 "iPhone tab badge"): the
 * You tab's badge is incoming friend requests plus pending invitations from
 * `GET /social/counts`, hidden at 0 and while the counts are unknown, "99+"
 * above 99, through `NativeTabs.Trigger.Badge` on the You trigger only.
 */
import { render, screen, within } from "@testing-library/react-native";
import { ApiError } from "../src/api/errors";
import TabsLayout from "../src/app/(tabs)/_layout";
import { badgeText, youBadge } from "../src/profile/profile-model";
import { Providers } from "./harness";

const mockApi = { request: jest.fn() };
jest.mock("../src/api/ApiProvider", () => ({ useApi: () => mockApi }));
jest.mock("../src/tour/TourProvider", () => ({
  TourProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("../src/account/WhatsNewSheet", () => ({
  WhatsNewSheet: () => null,
}));
jest.mock("../src/account/export-file", () => ({ clearExportFiles: () => {} }));
// The system tab bar, drawn as plain views: each trigger and its badge.
jest.mock("expo-router/native-tabs", () => {
  const { Text: T, View: V } =
    jest.requireActual<typeof import("react-native")>("react-native");
  const NativeTabs = ({
    children,
    badgeBackgroundColor,
  }: {
    children: React.ReactNode;
    badgeBackgroundColor?: string;
  }) => (
    <V testID="tabs" accessibilityHint={String(badgeBackgroundColor)}>
      {children}
    </V>
  );
  const Trigger = ({
    name,
    children,
  }: {
    name: string;
    children: React.ReactNode;
  }) => <V testID={`tab-${name}`}>{children}</V>;
  Trigger.Icon = function Icon() {
    return null;
  };
  Trigger.Label = function Label({ children }: { children: React.ReactNode }) {
    return <T>{children}</T>;
  };
  Trigger.Badge = function Badge({ children }: { children?: string }) {
    return <T testID="tab-badge">{children}</T>;
  };
  NativeTabs.Trigger = Trigger;
  return { NativeTabs };
});

beforeEach(() => jest.clearAllMocks());

describe("the badge's words", () => {
  it.each([
    [{ incomingRequests: 2, pendingInvitations: 3 }, "5"],
    [{ incomingRequests: 1, pendingInvitations: 0 }, "1"],
    [{ incomingRequests: 0, pendingInvitations: 1 }, "1"],
    [{ incomingRequests: 0, pendingInvitations: 0 }, null],
    [{ incomingRequests: 60, pendingInvitations: 39 }, "99"],
    [{ incomingRequests: 60, pendingInvitations: 40 }, "99+"],
    [{ incomingRequests: 1000, pendingInvitations: 0 }, "99+"],
  ])("%j → %p", (counts, text) => {
    expect(youBadge(counts)).toBe(text);
  });

  it("is hidden while the counts are unknown", () => {
    expect(youBadge(null)).toBeNull();
    expect(youBadge(undefined)).toBeNull();
  });

  it("never shows a zero, a negative or a fraction", () => {
    expect(badgeText(0)).toBeNull();
    expect(badgeText(-2)).toBeNull();
    expect(badgeText(Number.NaN)).toBeNull();
    expect(badgeText(2.6)).toBe("2");
  });
});

async function renderTabs() {
  await render(
    <Providers>
      <TabsLayout />
    </Providers>,
  );
}

describe("the You trigger", () => {
  it("shows the sum on You, and on no other tab", async () => {
    mockApi.request.mockResolvedValue({
      incomingRequests: 2,
      pendingInvitations: 1,
    });
    await renderTabs();
    const badge = await screen.findByTestId("tab-badge");
    expect(badge.props.children).toBe("3");
    expect(screen.getAllByTestId("tab-badge")).toHaveLength(1);
    // It sits in the You trigger.
    expect(
      within(screen.getByTestId("tab-more")).getByTestId("tab-badge"),
    ).toBe(badge);
    expect(mockApi.request).toHaveBeenCalledWith(
      "/social/counts",
      expect.anything(),
    );
  });

  it("is hidden at 0", async () => {
    mockApi.request.mockResolvedValue({
      incomingRequests: 0,
      pendingInvitations: 0,
    });
    await renderTabs();
    await screen.findByText("You");
    expect(screen.queryByTestId("tab-badge")).toBeNull();
  });

  it("is hidden when the counts fail (never a guess)", async () => {
    mockApi.request.mockRejectedValue(new ApiError("network", "offline"));
    await renderTabs();
    await screen.findByText("You");
    expect(screen.queryByTestId("tab-badge")).toBeNull();
  });

  it("reads 99+ above 99", async () => {
    mockApi.request.mockResolvedValue({
      incomingRequests: 150,
      pendingInvitations: 2,
    });
    await renderTabs();
    expect((await screen.findByTestId("tab-badge")).props.children).toBe("99+");
  });
});
