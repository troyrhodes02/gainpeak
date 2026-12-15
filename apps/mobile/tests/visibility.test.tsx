/**
 * Overload 2.0 C PR 3 — Shown to friends on the iPhone (spec §11, §14.5,
 * §15 "iPhone"; design §6.1, §8, §10, §18; RD-C-25, RD-C-26, RD-C-54).
 *
 * Profile & privacy draws one row per category, in design order, each
 * Only me | Friends from the server's stored value only. Choosing a segment
 * saves that category at once through `PUT /me/visibility/{category}`: the
 * segment moves, the row is busy and reads "Saving…", then "Saved", the
 * spoken sentence and a light haptic; a failure puts the segment back and
 * shows the banner. One category's writes run in order under one TanStack
 * mutation scope; two categories never undo each other. A failed read shows
 * one line with Retry and no control. Every screen passes the iPhone
 * purchase-word scan.
 */
import { AccessibilityInfo, ScrollView, StyleSheet } from "react-native";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react-native";
import {
  QueryClient,
  QueryClientProvider,
  type QueryClient as QC,
} from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { assertIphoneWords } from "@overload/shared/billing/iphone-words";
import type { VisibilitySettingsDto } from "@overload/shared/contracts/visibility";
import { HELP_DESTINATIONS } from "@overload/shared/help/destinations";
import { VISIBILITY_COPY } from "@overload/shared/profile/visibility-copy";
import { ApiError } from "../src/api/errors";
import {
  useMyVisibility,
  useSetVisibility,
  VISIBILITY_KEYS,
} from "../src/api/visibility";
import ProfileSocialRoute from "../src/app/(tabs)/more/profile-social";
import { SHOWN_TO_FRIENDS_HREF } from "../src/profile/showcase-links";
import { SAVED_MS } from "../src/social/VisibilitySection";
import { buildTheme } from "../src/ui/theme";
import { Providers } from "./harness";
import { MY_SOCIAL } from "./fixtures/profile";
import { renderedText } from "./support/rendered-text";

const mockApi = { request: jest.fn() };
jest.mock("../src/api/ApiProvider", () => ({ useApi: () => mockApi }));
const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  navigate: jest.fn(),
  dismissTo: jest.fn(),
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
jest.mock("expo-haptics", () => ({
  selectionAsync: jest.fn(async () => {}),
  impactAsync: jest.fn(async () => {}),
  notificationAsync: jest.fn(async () => {}),
  ImpactFeedbackStyle: { Light: "l" },
  NotificationFeedbackType: { Success: "s", Warning: "w" },
}));

const ALL_ONLY_ME: VisibilitySettingsDto = {
  recentBests: "only_me",
  workoutCount: "only_me",
  currentBlock: "only_me",
};

type Call = { method?: string; body?: unknown };
type Route = unknown | ((o: Call) => unknown);
function serve(routes: Record<string, Route>) {
  mockApi.request.mockImplementation(async (p: string, opts: Call = {}) => {
    const r = routes[`${opts.method ?? "GET"} ${p}`];
    if (r === undefined)
      throw new ApiError("not_found", `unexpected ${p}`, 404);
    if (r instanceof Error) throw r;
    return typeof r === "function" ? (r as (o: Call) => unknown)(opts) : r;
  });
}
const calls = () =>
  mockApi.request.mock.calls.map(
    ([p, o]) => `${(o as Call | undefined)?.method ?? "GET"} ${p as string}`,
  );
const writes = () =>
  mockApi.request.mock.calls
    .filter(([, o]) => (o as Call | undefined)?.method === "PUT")
    .map(([p, o]) => [p as string, (o as Call).body]);

/** A promise the test settles. */
function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

let client: QC;
async function renderSettings(routes: Record<string, Route> = {}) {
  serve({
    "GET /me/social": MY_SOCIAL,
    "GET /me/visibility": ALL_ONLY_ME,
    ...routes,
  });
  await render(
    <Providers
      seed={(c) => {
        client = c;
        // What friends see was read on You before this screen opened.
        c.setQueryData(VISIBILITY_KEYS.myShowcase, {});
      }}
    >
      <ProfileSocialRoute />
    </Providers>,
  );
}

const row = (c: string) => within(screen.getByTestId(`visibility-row-${c}`));
const segment = (c: string, title: string, label: "Only me" | "Friends") =>
  row(c).getByRole("button", { name: `${title}, shown to: ${label}` });

let announced: string[] = [];
beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
  announced = [];
  jest
    .spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions")
    .mockImplementation((m) => {
      announced.push(m);
    });
});

/** The test ScrollView's shared `scrollTo` (one per class, so spy on it). */
const spyScrollTo = () =>
  jest
    .spyOn(
      ScrollView.prototype as unknown as { scrollTo: (o: object) => void },
      "scrollTo",
    )
    .mockImplementation(() => {});

function wordsClean() {
  expect(() => assertIphoneWords(renderedText())).not.toThrow();
}

describe("S1 Shown to friends (design §6.1)", () => {
  it("three rows in design order, each Only me | Friends from the stored value", async () => {
    await renderSettings({
      "GET /me/visibility": { ...ALL_ONLY_ME, currentBlock: "friends" },
    });
    await screen.findByTestId("visibility-row-recent_bests");
    const section = within(screen.getByTestId("visibility-section"));
    expect(
      section.getByRole("header", { name: "Shown to friends" }),
    ).toBeTruthy();
    // Design order: New best sets, Current block week, Workout count.
    const titles = ["New best sets", "Current block week", "Workout count"];
    const ids = screen
      .getAllByTestId(/^visibility-row-/)
      .map((n) => n.props.testID as string);
    expect(ids).toEqual([
      "visibility-row-recent_bests",
      "visibility-row-current_block",
      "visibility-row-workout_count",
    ]);
    for (const [i, c] of [
      "recent_bests",
      "current_block",
      "workout_count",
    ].entries()) {
      const words = VISIBILITY_COPY.rows[c as "recent_bests"];
      expect(row(c).getByText(titles[i])).toBeTruthy();
      expect(row(c).getByText(words.help)).toBeTruthy();
    }
    // The stored values, never guessed; segments read with their row.
    expect(
      segment("recent_bests", "New best sets", "Only me").props
        .accessibilityState,
    ).toMatchObject({ selected: true });
    expect(
      segment("current_block", "Current block week", "Friends").props
        .accessibilityState,
    ).toMatchObject({ selected: true });
    expect(
      segment("current_block", "Current block week", "Only me").props
        .accessibilityState,
    ).toMatchObject({ selected: false });
    // The footer note and its link; nothing about another person.
    const footer = within(screen.getByTestId("visibility-footer"));
    expect(
      footer.getByText(VISIBILITY_COPY.footer.rest, { exact: false }),
    ).toBeTruthy();
    // It sits after the search switch and before who can send you workouts.
    const order = renderedText().split("\n");
    const at = (t: string) => order.findIndex((l) => l.includes(t));
    expect(at("People can find me by username")).toBeLessThan(
      at("Shown to friends"),
    );
    expect(at("Shown to friends")).toBeLessThan(at("Who can send me workouts"));
    wordsClean();
  });

  it("saves one row at once: moves, busy with Saving…, then Saved, spoken, a light haptic", async () => {
    const put = deferred<VisibilitySettingsDto>();
    // The server's row: a re-read answers what is stored.
    const stored = { ...ALL_ONLY_ME };
    await renderSettings({
      "GET /me/visibility": () => ({ ...stored }),
      "PUT /me/visibility/recent-bests": () => put.promise,
    });
    await screen.findByTestId("visibility-row-recent_bests");
    await fireEvent.press(segment("recent_bests", "New best sets", "Friends"));
    expect(writes()).toEqual([
      ["/me/visibility/recent-bests", { visibility: "friends" }],
    ]);
    // Moved at once, and busy: every segment disabled, presses ignored.
    await waitFor(() =>
      expect(
        segment("recent_bests", "New best sets", "Friends").props
          .accessibilityState,
      ).toMatchObject({ selected: true, busy: true, disabled: true }),
    );
    expect(
      segment("recent_bests", "New best sets", "Only me").props
        .accessibilityState,
    ).toMatchObject({ selected: false, busy: true, disabled: true });
    expect(
      screen.getByTestId("visibility-status-recent_bests"),
    ).toHaveTextContent("Saving…");
    await fireEvent.press(segment("recent_bests", "New best sets", "Only me"));
    expect(writes()).toHaveLength(1);
    // Another row is its own write and is not busy.
    expect(
      segment("workout_count", "Workout count", "Friends").props
        .accessibilityState,
    ).not.toMatchObject({ busy: true });
    stored.recentBests = "friends";
    await act(async () => put.resolve({ ...stored }));
    expect(await screen.findByText(VISIBILITY_COPY.saved)).toBeTruthy();
    expect(
      segment("recent_bests", "New best sets", "Friends").props
        .accessibilityState,
    ).toMatchObject({ selected: true, disabled: false });
    expect(announced).toContain("New best sets: shown to friends. Saved.");
    expect(Haptics.impactAsync).toHaveBeenCalled();
    expect(SAVED_MS).toBe(2000);
    // Your preview is marked by the write.
    expect(
      client.getQueryState(VISIBILITY_KEYS.myShowcase)?.isInvalidated,
    ).toBe(true);
    wordsClean();
  });

  it("a failed save puts the segment back, shows the banner and warns", async () => {
    await renderSettings({
      "PUT /me/visibility/workout-count": new ApiError(
        "internal_error",
        "Something went wrong.",
        500,
      ),
    });
    await screen.findByTestId("visibility-row-workout_count");
    await fireEvent.press(segment("workout_count", "Workout count", "Friends"));
    expect(await screen.findByText(VISIBILITY_COPY.saveFailed)).toBeTruthy();
    await waitFor(() =>
      expect(
        segment("workout_count", "Workout count", "Only me").props
          .accessibilityState,
      ).toMatchObject({ selected: true }),
    );
    expect(Haptics.notificationAsync).toHaveBeenCalledWith("w");
    expect(announced).toContain(VISIBILITY_COPY.saveFailed);
    expect(screen.queryByText(VISIBILITY_COPY.saved)).toBeNull();
    // The next choice clears the banner.
    serve({
      "GET /me/social": MY_SOCIAL,
      "GET /me/visibility": ALL_ONLY_ME,
      "PUT /me/visibility/workout-count": {
        ...ALL_ONLY_ME,
        workoutCount: "friends",
      },
    });
    await fireEvent.press(segment("workout_count", "Workout count", "Friends"));
    expect(await screen.findByText(VISIBILITY_COPY.saved)).toBeTruthy();
    expect(screen.queryByText(VISIBILITY_COPY.saveFailed)).toBeNull();
    wordsClean();
  });

  it("a failed read shows one line with Retry and no control (fail closed)", async () => {
    await renderSettings({
      "GET /me/visibility": new ApiError("network", "offline"),
    });
    expect(await screen.findByText(VISIBILITY_COPY.loadFailed)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /shown to:/ })).toBeNull();
    expect(screen.queryAllByTestId(/^visibility-row-/)).toHaveLength(0);
    // The form is unaffected.
    expect(screen.getByText("People can find me by username")).toBeTruthy();
    serve({
      "GET /me/social": MY_SOCIAL,
      "GET /me/visibility": ALL_ONLY_ME,
    });
    await fireEvent.press(
      within(screen.getByTestId("visibility-failed")).getByRole("button", {
        name: "Retry",
      }),
    );
    expect(
      await screen.findByRole("button", {
        name: "New best sets, shown to: Only me",
      }),
    ).toBeTruthy();
    wordsClean();
  });

  it("while loading, the rows' shapes and no control", async () => {
    const read = deferred<VisibilitySettingsDto>();
    await renderSettings({ "GET /me/visibility": () => read.promise });
    const loading = await screen.findByTestId("visibility-row-recent_bests");
    expect(screen.queryByRole("button", { name: /shown to:/ })).toBeNull();
    // The control's place is a bar in the control's track color
    // (`surfaceInset`, design §6.1), not the muted skeleton gray.
    type Node = { props: { style?: unknown }; children: unknown[] };
    const bars: Node[] = [];
    const walk = (n: unknown) => {
      if (!n || typeof n !== "object" || !("props" in n)) return;
      const node = n as Node;
      if (StyleSheet.flatten(node.props.style as never)?.height === 44)
        bars.push(node);
      node.children.forEach(walk);
    };
    walk(loading);
    expect(bars).toHaveLength(1);
    const { colors } = buildTheme("light");
    expect(
      StyleSheet.flatten(bars[0].props.style as never).backgroundColor,
    ).toBe(colors.surfaceInset);
    expect(colors.surfaceInset).not.toBe(colors.muted);
    await act(async () => read.resolve(ALL_ONLY_ME));
    expect(
      await screen.findByRole("button", {
        name: "New best sets, shown to: Friends",
      }),
    ).toBeTruthy();
  });

  it("the settings read starts with the form's, not after it", async () => {
    const social = deferred<unknown>();
    await renderSettings({ "GET /me/social": () => social.promise });
    expect(calls()).toEqual(
      expect.arrayContaining(["GET /me/social", "GET /me/visibility"]),
    );
    await act(async () => social.resolve(MY_SOCIAL));
  });

  it("See what friends see goes back to You at the card, a new link each time", async () => {
    await renderSettings();
    const footer = within(await screen.findByTestId("visibility-footer"));
    await fireEvent.press(
      footer.getByRole("button", { name: "See what friends see" }),
    );
    await fireEvent.press(
      footer.getByRole("button", { name: "See what friends see" }),
    );
    const [[a], [b]] = mockRouter.dismissTo.mock.calls as [string][];
    expect(a).toMatch(/^\/more\?section=what-friends-see&n=.+/);
    expect(b).toMatch(/^\/more\?section=what-friends-see&n=.+/);
    expect(a).not.toBe(b);
  });

  it("?section=shown-to-friends opens at the section and moves VoiceOver to it", async () => {
    expect(SHOWN_TO_FRIENDS_HREF).toBe(
      "/more/profile-social?section=shown-to-friends",
    );
    // Help's "Choose what friends see" (Overload 2.0 C PR 4, design §17)
    // opens the same link.
    expect(HELP_DESTINATIONS.shownToFriends.ios).toBe(SHOWN_TO_FRIENDS_HREF);
    const focus = jest.spyOn(AccessibilityInfo, "sendAccessibilityEvent");
    mockParams = { section: "shown-to-friends" };
    await renderSettings();
    const section = await screen.findByTestId("visibility-section");
    const scrollTo = spyScrollTo();
    await fireEvent(section, "layout", {
      nativeEvent: { layout: { x: 0, y: 420, width: 390, height: 300 } },
    });
    expect(scrollTo).toHaveBeenCalledWith({ y: 420, animated: false });
    await waitFor(() => expect(focus).toHaveBeenCalledTimes(1));
    expect(focus.mock.calls[0][1]).toBe("focus");
    // Once only: a later layout doesn't jump again.
    await fireEvent(section, "layout", {
      nativeEvent: { layout: { x: 0, y: 430, width: 390, height: 300 } },
    });
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });

  it("without ?section=, it opens at the top", async () => {
    await renderSettings();
    const section = await screen.findByTestId("visibility-section");
    const scrollTo = spyScrollTo();
    await fireEvent(section, "layout", {
      nativeEvent: { layout: { x: 0, y: 420, width: 390, height: 300 } },
    });
    expect(scrollTo).not.toHaveBeenCalled();
  });
});

describe("useSetVisibility (spec §11; RD-C-54)", () => {
  function hookClient() {
    const c = new QueryClient({
      defaultOptions: {
        queries: { retry: false, staleTime: Infinity, gcTime: Infinity },
        mutations: { gcTime: Infinity },
      },
    });
    c.setQueryData(VISIBILITY_KEYS.settings, ALL_ONLY_ME);
    return c;
  }
  function wrap(c: QC) {
    return function Wrapper({ children }: { children: React.ReactNode }) {
      return <QueryClientProvider client={c}>{children}</QueryClientProvider>;
    };
  }

  it("one category's writes run in order under its mutation scope", async () => {
    const first = deferred<VisibilitySettingsDto>();
    const order: string[] = [];
    mockApi.request.mockImplementation(async (p: string, o: Call = {}) => {
      if (o.method !== "PUT") return ALL_ONLY_ME;
      const v = (o.body as { visibility: string }).visibility;
      order.push(`start ${v}`);
      if (v === "friends") {
        const r = await first.promise;
        order.push("end friends");
        return r;
      }
      order.push("end only_me");
      return ALL_ONLY_ME;
    });
    const c = hookClient();
    const { result } = await renderHook(
      () => useSetVisibility("recent_bests"),
      { wrapper: wrap(c) },
    );
    await act(async () => {
      result.current.mutate("friends");
      result.current.mutate("only_me");
    });
    // The second waits for the first: it has not been sent.
    expect(order).toEqual(["start friends"]);
    await act(async () =>
      first.resolve({ ...ALL_ONLY_ME, recentBests: "friends" }),
    );
    await waitFor(() =>
      expect(order).toEqual([
        "start friends",
        "end friends",
        "start only_me",
        "end only_me",
      ]),
    );
    await waitFor(() =>
      expect(
        c.getQueryData<VisibilitySettingsDto>(VISIBILITY_KEYS.settings)
          ?.recentBests,
      ).toBe("only_me"),
    );
  });

  it("two categories save side by side and never undo each other", async () => {
    const bests = deferred<VisibilitySettingsDto>();
    const count = deferred<VisibilitySettingsDto>();
    mockApi.request.mockImplementation(async (p: string, o: Call = {}) => {
      if (o.method !== "PUT") return ALL_ONLY_ME;
      return p.endsWith("recent-bests") ? bests.promise : count.promise;
    });
    const c = hookClient();
    const { result } = await renderHook(
      () => ({
        bests: useSetVisibility("recent_bests"),
        count: useSetVisibility("workout_count"),
      }),
      { wrapper: wrap(c) },
    );
    await act(async () => {
      result.current.bests.mutate("friends");
      result.current.count.mutate("friends");
    });
    // Both sent at once (different scopes), both shown at once.
    expect(writes().map(([p]) => p)).toEqual([
      "/me/visibility/recent-bests",
      "/me/visibility/workout-count",
    ]);
    const now = () =>
      c.getQueryData<VisibilitySettingsDto>(VISIBILITY_KEYS.settings);
    expect(now()).toEqual({
      recentBests: "friends",
      workoutCount: "friends",
      currentBlock: "only_me",
    });
    // The first answer was written before the second save landed: it moves
    // only its own category, and the settings are not re-read yet.
    await act(async () =>
      bests.resolve({ ...ALL_ONLY_ME, recentBests: "friends" }),
    );
    expect(now()?.workoutCount).toBe("friends");
    expect(calls().filter((x) => x === "GET /me/visibility")).toHaveLength(0);
    // The second fails: only its own category goes back.
    await act(async () => count.reject(new ApiError("network", "offline")));
    await waitFor(() => expect(now()?.workoutCount).toBe("only_me"));
    expect(now()?.recentBests).toBe("friends");
  });

  it("a failed write never puts the row back under a later write of the same row still waiting", async () => {
    // The screen sends one write a row at a time (busy), but the hook
    // allows a second while the first is out; its answer decides the row.
    const first = deferred<VisibilitySettingsDto>();
    const second = deferred<VisibilitySettingsDto>();
    const puts = [first, second];
    mockApi.request.mockImplementation(async (_p: string, o: Call = {}) => {
      if (o.method !== "PUT") return ALL_ONLY_ME;
      return puts.shift()!.promise;
    });
    const c = hookClient();
    const { result } = await renderHook(
      () => useSetVisibility("recent_bests"),
      { wrapper: wrap(c) },
    );
    await act(async () => {
      result.current.mutate("friends");
      result.current.mutate("friends");
    });
    const now = () =>
      c.getQueryData<VisibilitySettingsDto>(VISIBILITY_KEYS.settings)
        ?.recentBests;
    expect(now()).toBe("friends");
    // The first fails while the second waits its turn: the row stays.
    await act(async () => first.reject(new ApiError("network", "offline")));
    await waitFor(() => expect(writes()).toHaveLength(2));
    expect(now()).toBe("friends");
    await act(async () =>
      second.resolve({ ...ALL_ONLY_ME, recentBests: "friends" }),
    );
    await waitFor(() =>
      expect(c.isMutating({ mutationKey: ["visibility"] })).toBe(0),
    );
    expect(now()).toBe("friends");
  });

  it("a settings re-read during a row's save keeps that row; the other rows take the read", async () => {
    const put = deferred<VisibilitySettingsDto>();
    // The server, read before the write lands: the old value for the row
    // being saved, a new one for another row.
    const read: VisibilitySettingsDto = {
      ...ALL_ONLY_ME,
      workoutCount: "friends",
    };
    mockApi.request.mockImplementation(async (_p: string, o: Call = {}) =>
      o.method === "PUT" ? put.promise : read,
    );
    const c = hookClient();
    const { result } = await renderHook(
      () => ({
        read: useMyVisibility(),
        save: useSetVisibility("recent_bests"),
      }),
      { wrapper: wrap(c) },
    );
    await act(async () => result.current.save.mutate("friends"));
    // The save is out (its optimistic value drawn, the PUT sent).
    await waitFor(() => expect(writes()).toHaveLength(1));
    await waitFor(() =>
      expect(result.current.read.data?.recentBests).toBe("friends"),
    );
    // A foreground re-read answers while the save is in flight.
    await act(async () => {
      await c.refetchQueries({ queryKey: VISIBILITY_KEYS.settings });
    });
    await waitFor(() =>
      expect(result.current.read.data).toEqual({
        recentBests: "friends",
        workoutCount: "friends",
        currentBlock: "only_me",
      }),
    );
    await act(async () => put.resolve({ ...read, recentBests: "friends" }));
    await waitFor(() =>
      expect(c.isMutating({ mutationKey: ["visibility"] })).toBe(0),
    );
    expect(result.current.read.data?.recentBests).toBe("friends");
    // With no save in flight, a re-read is taken whole.
    mockApi.request.mockImplementation(async () => ALL_ONLY_ME);
    await act(async () => {
      await c.refetchQueries({ queryKey: VISIBILITY_KEYS.settings });
    });
    await waitFor(() => expect(result.current.read.data).toEqual(ALL_ONLY_ME));
  });
});
