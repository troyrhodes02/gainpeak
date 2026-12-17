/**
 * Pitch 21k spec §7.4 (RD-5, RD-6): reading the root navigation state.
 */
import {
  hrefPath,
  onlyAboveTabRoot,
  overTabs,
  routeHref,
  screensAboveTabRoot,
  tabAtRoot,
  type NavState,
} from "../src/tour/navigation";

const tabs = (over: Record<string, NavState | undefined> = {}): NavState => ({
  index: 0,
  routes: [
    {
      name: "(tabs)",
      state: {
        index: 4,
        routes: ["today", "history", "plan", "goals", "more"].map((name) => ({
          name,
          state: over[name],
        })),
      },
    },
  ],
});

const stack = (...names: string[]): NavState => ({
  index: names.length - 1,
  routes: names.map((name) => ({ name })),
});

describe("overTabs", () => {
  it("false when the tabs are on top", () => {
    expect(overTabs(tabs())).toBe(false);
  });

  it("true when a workout (or any root screen) is over the tabs", () => {
    const s = tabs();
    const withWorkout: NavState = {
      index: 1,
      routes: [...s.routes, { name: "workout/[loggedSessionId]/index" }],
    };
    expect(overTabs(withWorkout)).toBe(true);
    expect(
      overTabs({ index: 1, routes: [...s.routes, { name: "goal-new" }] }),
    ).toBe(true);
  });

  it("true while the state is unknown", () => {
    expect(overTabs(undefined)).toBe(true);
    expect(overTabs({ routes: [] })).toBe(true);
  });
});

describe("tabAtRoot", () => {
  it("a tab never opened, or at its root screen, can be entered", () => {
    expect(tabAtRoot(tabs(), "goals")).toBe(true);
    expect(tabAtRoot(tabs({ goals: stack("index") }), "goals")).toBe(true);
    expect(tabAtRoot(undefined, "plan")).toBe(true);
  });

  it("a tab with a pushed screen (a half-filled form) is left alone", () => {
    const s = tabs({ goals: stack("index", "new") });
    expect(tabAtRoot(s, "goals")).toBe(false);
    expect(tabAtRoot(s, "plan")).toBe(true);
  });
});

it("reads through Expo Router's __root wrapper", () => {
  const wrapped = (inner: NavState): NavState => ({
    index: 0,
    routes: [{ name: "__root", state: inner }],
  });
  expect(overTabs(wrapped(tabs()))).toBe(false);
  const s = tabs({ goals: stack("index", "new") });
  expect(tabAtRoot(wrapped(s), "goals")).toBe(false);
  expect(
    overTabs(
      wrapped({ index: 1, routes: [...tabs().routes, { name: "feedback" }] }),
    ),
  ).toBe(true);
});

describe("onlyAboveTabRoot (Overload 2.0 A5, RD-A5-16)", () => {
  const helpOrSettings = (name: string) =>
    name === "settings" || name.startsWith("help");

  it("true for Help (and its topic or article, or Settings under it) over You's root, with You focused", () => {
    for (const more of [
      stack("index", "help/index"),
      stack("index", "settings", "help/index"),
      stack("index", "help/index", "help/topic/[topicId]", "help/[articleId]"),
      stack("index", "help/[articleId]"),
    ]) {
      expect(onlyAboveTabRoot(tabs({ more }), "more", helpOrSettings)).toBe(
        true,
      );
    }
  });

  it("false with any other screen above the root, or only the root", () => {
    expect(
      onlyAboveTabRoot(
        tabs({ more: stack("index", "profile", "help/index") }),
        "more",
        helpOrSettings,
      ),
    ).toBe(false);
    expect(
      onlyAboveTabRoot(
        tabs({ more: stack("index", "friends") }),
        "more",
        helpOrSettings,
      ),
    ).toBe(false);
    expect(
      onlyAboveTabRoot(tabs({ more: stack("index") }), "more", helpOrSettings),
    ).toBe(false);
    expect(onlyAboveTabRoot(tabs(), "more", helpOrSettings)).toBe(false);
  });

  it("false when the top screen isn't the last (a pop in flight)", () => {
    const more: NavState = {
      index: 0,
      routes: [{ name: "index" }, { name: "help/index" }],
    };
    expect(onlyAboveTabRoot(tabs({ more }), "more", helpOrSettings)).toBe(
      false,
    );
  });

  it("false when another tab is focused", () => {
    const state = tabs({ more: stack("index", "help/index") });
    const inner = state.routes[0].state as { index: number };
    inner.index = 0;
    expect(onlyAboveTabRoot(state, "more", helpOrSettings)).toBe(false);
  });
});

/**
 * GainPeak 2.0 E6 (RD-E-80): the Help screens a tour started from, as hrefs
 * it opens again when the run ends.
 */
describe("routeHref and screensAboveTabRoot", () => {
  const helpOrSettings = (name: string) =>
    name === "settings" || name.startsWith("help");

  it("names each Help screen again, params filled and kept", () => {
    expect(routeHref("more", { name: "help/index" })).toBe("/more/help");
    expect(
      routeHref("more", {
        name: "help/index",
        params: { section: "tours" },
      }),
    ).toBe("/more/help?section=tours");
    expect(
      routeHref("more", {
        name: "help/[articleId]",
        params: { articleId: "add-friends" },
      }),
    ).toBe("/more/help/add-friends");
    expect(
      routeHref("more", {
        name: "help/topic/[topicId]",
        params: { topicId: "plans", __internal_expo_router_no_animation: "1" },
      }),
    ).toBe("/more/help/topic/plans");
    expect(routeHref("more", { name: "settings" })).toBe("/more/settings");
  });

  it("null when a dynamic segment has no value", () => {
    expect(routeHref("more", { name: "help/[articleId]" })).toBeNull();
    expect(
      routeHref("more", {
        name: "help/[articleId]",
        params: { articleId: "" },
      }),
    ).toBeNull();
  });

  it("the screens above the focused tab's root, bottom first", () => {
    const more: NavState = {
      index: 2,
      routes: [
        { name: "index" },
        { name: "settings" },
        { name: "help/index", params: { section: "tours" } },
      ],
    };
    expect(screensAboveTabRoot(tabs({ more }), "more", helpOrSettings)).toEqual(
      ["/more/settings", "/more/help?section=tours"],
    );
    expect(
      screensAboveTabRoot(
        tabs({ more: stack("index") }),
        "more",
        helpOrSettings,
      ),
    ).toEqual([]);
    // Another tab focused: nothing.
    const state = tabs({ more });
    (state.routes[0].state as { index: number }).index = 0;
    expect(screensAboveTabRoot(state, "more", helpOrSettings)).toEqual([]);
  });

  it("nothing when any screen above the root isn't Help or Settings", () => {
    const more: NavState = {
      index: 2,
      routes: [
        { name: "index" },
        { name: "edit-profile" },
        { name: "help/index" },
      ],
    };
    expect(screensAboveTabRoot(tabs({ more }), "more", helpOrSettings)).toEqual(
      [],
    );
  });

  it("hrefPath drops the query string", () => {
    expect(hrefPath("/more/help?section=tours")).toBe("/more/help");
    expect(hrefPath("/more/help/x")).toBe("/more/help/x");
  });
});
