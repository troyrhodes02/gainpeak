/**
 * Overload 2.0 B PR 5 — the iPhone You profile (spec §11, §15 "iPhone";
 * design §6.1, §6.3–§6.5, §6.11, §8, §10; `p3s-me-*`, `p3s-meWorkouts-*`).
 * You opens on your profile: the handle with its lock, the header with
 * three counts that open things, the Friend requests and Shared with me
 * rows, the Highlights · Blocks · Workouts tabs, the owner note and the
 * compact bar. Each read fails on its own; a failed summary never shows
 * zeros and has one Retry (RD-B-32, RD-B-82); Highlights come from the
 * summary alone, with no call, lock or Pro value (RD-B-43).
 */
import { AccessibilityInfo, Animated, StyleSheet } from "react-native";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react-native";
import {
  assertIphoneWords,
  IPHONE_PURCHASE_FORBIDDEN,
} from "@overload/shared/billing/iphone-words";
import type { ProfileSummaryDto } from "@overload/shared/contracts/profile";
import { achievementLabel } from "@overload/shared/profile/achievements";
import type { QueryClient } from "@tanstack/react-query";
import type { MeDto } from "@overload/shared/contracts/account";
import { ApiError } from "../src/api/errors";
import { PROFILE_KEYS } from "../src/api/profile";
import { QUERY_KEYS } from "../src/api/queries";
import { exerciseHistoryHref } from "../src/exercise-history/history-model";
import MoreScreen from "../src/app/(tabs)/more/index";
import { meDto, Providers } from "./harness";
import {
  ACTIVE,
  ARCHIVED,
  DECEMBER,
  LIBRARY,
  MY_SOCIAL,
  historyMonth,
  NOVEMBER,
  PROFILE_TODAY,
  profileRead,
  SUMMARY,
} from "./fixtures/profile";
import { renderedText } from "./support/rendered-text";

const mockApi = { request: jest.fn() };
jest.mock("../src/api/ApiProvider", () => ({ useApi: () => mockApi }));
const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  navigate: jest.fn(),
};
jest.mock("expo-router", () => ({
  Stack: { Screen: () => null },
  get router() {
    return mockRouter;
  },
  useLocalSearchParams: () => ({}),
  useFocusEffect: () => {},
}));
let mockFontScale = 1;
jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => ({
  __esModule: true,
  default: () => ({
    width: 393,
    height: 852,
    scale: 3,
    fontScale: mockFontScale,
  }),
}));
jest.mock("expo-haptics", () => ({
  selectionAsync: jest.fn(async () => {}),
  impactAsync: jest.fn(async () => {}),
  notificationAsync: jest.fn(async () => {}),
  ImpactFeedbackStyle: { Light: "l" },
  NotificationFeedbackType: { Success: "s", Warning: "w" },
}));

let overrides: Record<string, unknown> = {};
function serve(over: Record<string, unknown> = {}) {
  overrides = over;
  mockApi.request.mockImplementation(
    async (path: string, opts: { method?: string } = {}) => {
      if (opts.method) throw new Error(`unexpected write ${path}`);
      const answer = profileRead(path, overrides);
      if (answer === undefined) {
        throw new ApiError("not_found", `unexpected ${path}`, 404);
      }
      return answer;
    },
  );
}
const failing = () => () => {
  throw new ApiError("network", "offline");
};
const reads = () => mockApi.request.mock.calls.map(([p]) => p as string);

let client: QueryClient;
async function renderYou(me: MeDto | null = meDto()) {
  await render(
    <Providers
      me={me ?? meDto()}
      seed={(c) => {
        client = c;
        if (me === null) c.removeQueries({ queryKey: QUERY_KEYS.me });
      }}
    >
      <MoreScreen />
    </Providers>,
  );
  await screen.findByTestId("owner-note");
}
/** Re-read the profile's Workouts months, as when You is shown again. */
async function rereadMonths() {
  await act(() => client.refetchQueries({ queryKey: PROFILE_KEYS.months }));
}

const tab = (name: "Highlights" | "Blocks" | "Workouts") =>
  screen.getByRole("button", { name });

beforeEach(() => {
  jest.clearAllMocks();
  mockFontScale = 1;
  serve();
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
});

describe("Y1 your profile", () => {
  it("leads with your handle, header, counts, rows, tabs and the owner note", async () => {
    await renderYou();
    // The handle with its lock: hidden from search (RD-B-17).
    expect(
      screen.getByRole("header", {
        name: "@sam_lifts, Private profile, hidden from search",
      }),
    ).toBeTruthy();
    expect(screen.getByText("Sam Rivera")).toBeTruthy();
    expect(screen.getByText("@sam_lifts · Private profile")).toBeTruthy();
    expect(screen.getByText(MY_SOCIAL.bio!)).toBeTruthy();
    // Three counts, each one button read as a phrase.
    for (const name of ["86 workouts", "6 friends", "4 goals reached"]) {
      expect(screen.getByRole("button", { name })).toBeTruthy();
    }
    // The two rows, each with its badge spoken after the title.
    expect(
      await screen.findByRole("button", {
        name: "Friend requests, 2 new, Tess Ng and @ben_rows",
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: "Shared with me, 2 new, Hypertrophy Base from Jordan Lee",
      }),
    ).toBeTruthy();
    // The badge is drawn, and hidden from VoiceOver (the label says "2 new").
    expect(
      within(screen.getByTestId("inbox-friends")).getByText("2", {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();
    // Highlights is selected first.
    expect(tab("Highlights").props.accessibilityState).toMatchObject({
      selected: true,
    });
    expect(tab("Blocks").props.accessibilityState).toMatchObject({
      selected: false,
    });
    expect(
      screen.getByText(
        "Only you see Highlights, Blocks and Workouts. Friends see your name, username and bio, and only what you choose to show them.",
        { exact: false },
      ),
    ).toBeTruthy();
    // A2's privacy line left the header (RD-B-17) and the old note is gone.
    expect(screen.queryByText(/Only you see this page/)).toBeNull();
    // Nothing offers to buy anything (A6 spec §7.3), and no plan word.
    assertIphoneWords(renderedText(), IPHONE_PURCHASE_FORBIDDEN);
    expect(renderedText()).not.toMatch(/\bPro\b|Explore|Upgrade|locked/i);
  });

  it("every part opens its place, pushed in the You stack", async () => {
    await renderYou();
    for (const [name, href] of [
      ["Help", "/more/help"],
      ["Settings", "/more/settings"],
      ["Edit profile", "/more/profile-social"],
      ["Find friends", "/more/people"],
      ["6 friends", "/more/friends"],
      ["4 goals reached", "/more/goal-history"],
      [/^Friend requests/, "/more/friends"],
      [/^Shared with me/, "/more/shared-with-me"],
    ] as const) {
      await fireEvent.press(screen.getByRole("button", { name }));
      expect(mockRouter.push).toHaveBeenLastCalledWith(href);
    }
  });

  it("the Workouts count opens the Workouts tab", async () => {
    await renderYou();
    await fireEvent.press(screen.getByRole("button", { name: "86 workouts" }));
    expect(tab("Workouts").props.accessibilityState).toMatchObject({
      selected: true,
    });
    expect(await screen.findByText("December · 2 workouts")).toBeTruthy();
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it("with no username: Your profile, You, and the way to choose one", async () => {
    serve({
      "/me/social": { ...MY_SOCIAL, username: null, displayName: null },
    });
    const me = meDto();
    await renderYou({
      ...me,
      profile: { ...me.profile, username: null },
    } as unknown as typeof me);
    expect(screen.getByRole("header", { name: "You" })).toBeTruthy();
    expect(screen.getByText("Your profile")).toBeTruthy();
    expect(screen.queryByText(/Private profile/)).toBeNull();
    await fireEvent.press(
      screen.getByRole("button", {
        name: "Choose a username so friends can find you.",
      }),
    );
    expect(mockRouter.push).toHaveBeenLastCalledWith("/more/profile");
  });

  it("a findable profile with no display name: the handle is the name, no lock", async () => {
    serve({
      "/me/social": { ...MY_SOCIAL, displayName: null, discoverable: true },
    });
    await renderYou();
    expect(screen.getByRole("header", { name: "@sam_lifts" })).toBeTruthy();
    expect(screen.queryByText(/Private profile/)).toBeNull();
    // The name line is the handle, so there is no second handle line.
    expect(screen.getAllByText("@sam_lifts")).toHaveLength(2);
    expect(screen.queryByTestId("profile-handle-line")).toBeNull();
  });

  it("a hidden profile with no display name never repeats the handle (RD-B-116)", async () => {
    serve({ "/me/social": { ...MY_SOCIAL, displayName: null } });
    await renderYou();
    // The heading row and the name line show the handle; the line under
    // the name says only that it is private.
    expect(screen.getAllByText("@sam_lifts")).toHaveLength(2);
    const line = screen.getByTestId("profile-handle-line");
    expect(line.props.children).toBe("Private profile");
    expect(line.props.accessibilityLabel).toBe(
      "Private profile, hidden from search",
    );
    expect(screen.queryByText("@sam_lifts · Private profile")).toBeNull();
  });

  it("the rows, tabs and note (and the tour's anchors) render while your own fields fail (RD-B-114)", async () => {
    serve({ "/me": failing(), "/me/social": failing() });
    await renderYou(null);
    expect(await screen.findByText("Couldn't load your profile.")).toBeTruthy();
    expect(
      await screen.findByRole("button", { name: /^Friend requests/ }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /^Shared with me/ }),
    ).toBeTruthy();
    expect(screen.getByTestId("profile-tabs")).toBeTruthy();
    expect(screen.getByTestId("owner-note")).toBeTruthy();
    expect(screen.getByRole("header", { name: "You" })).toBeTruthy();
  });

  it("nothing waiting: Friends · No requests waiting, Nothing waiting, no badges", async () => {
    serve({
      "/friends": { friends: [], incoming: [], outgoing: [], blocked: [] },
      "/invitations": { incoming: [], outgoing: [] },
      "/social/counts": { incomingRequests: 0, pendingInvitations: 0 },
    });
    await renderYou();
    expect(
      screen.getByRole("button", { name: "Friends, No requests waiting" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Shared with me, Nothing waiting" }),
    ).toBeTruthy();
    expect(screen.queryAllByTestId("count-badge")).toHaveLength(0);
  });
});

describe("Highlights", () => {
  it("shows the summary's tiles, reads no exercise list, and opens each lift in You", async () => {
    await renderYou();
    const tiles = screen.getAllByTestId("highlight-tile");
    expect(tiles).toHaveLength(4);
    expect(screen.getByText("225 × 8")).toBeTruthy();
    expect(screen.getByText("BW × 15")).toBeTruthy();
    // Your own gym on your own machine (RD-B-46).
    expect(screen.getByText("at Northside Strength")).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: "Romanian Deadlift, best set 225 pounds for 8 reps, Dec 4, new best set",
      }),
    ).toBeTruthy();
    // RD-B-43: from the summary; no History → Exercises read, no call.
    expect(reads().some((p) => p.startsWith("/history/exercises"))).toBe(false);
    await fireEvent.press(
      screen.getByRole("button", { name: /^Leverage Chest Press/ }),
    );
    expect(mockRouter.push).toHaveBeenLastCalledWith(
      exerciseHistoryHref("more", "e-chest", "g1"),
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "All exercises" }),
    );
    expect(mockRouter.push).toHaveBeenLastCalledWith("/history?view=exercises");
  });

  it("lists achievements under the tiles, each opening its place", async () => {
    await renderYou();
    const rows = screen.getAllByTestId("achievement-row");
    expect(rows).toHaveLength(SUMMARY.achievements.length);
    const [goal, finished, milestone, first] = SUMMARY.achievements;
    await fireEvent.press(
      screen.getByRole("button", {
        name: achievementLabel(goal, PROFILE_TODAY),
      }),
    );
    expect(mockRouter.push).toHaveBeenLastCalledWith("/more/goal-history");
    await fireEvent.press(
      screen.getByRole("button", {
        name: achievementLabel(finished, PROFILE_TODAY),
      }),
    );
    expect(mockRouter.push).toHaveBeenLastCalledWith("/more/block/m-1");
    await fireEvent.press(
      screen.getByRole("button", {
        name: achievementLabel(first, PROFILE_TODAY),
      }),
    );
    expect(mockRouter.push).toHaveBeenLastCalledWith("/more/logged/w-first");
    // A workout milestone opens nothing.
    expect(
      screen.queryByRole("button", {
        name: achievementLabel(milestone, PROFILE_TODAY),
      }),
    ).toBeNull();
    expect(
      screen.getByLabelText(achievementLabel(milestone, PROFILE_TODAY)),
    ).toBeTruthy();
  });

  it("five achievements, then Show all (N) in place", async () => {
    const many: ProfileSummaryDto = {
      ...SUMMARY,
      achievements: ([1000, 500, 250, 100, 50, 25, 10] as const).map(
        (count, i) => ({
          kind: "workouts" as const,
          count,
          dateIso: `2026-${String(11 - i).padStart(2, "0")}-01`,
        }),
      ),
    };
    serve({ "/me/profile-summary": many });
    await renderYou();
    expect(screen.getAllByTestId("achievement-row")).toHaveLength(5);
    await fireEvent.press(screen.getByRole("button", { name: "Show all (7)" }));
    expect(screen.getAllByTestId("achievement-row")).toHaveLength(7);
    expect(screen.queryByText("Show all (7)")).toBeNull();
  });

  it("empty: one sentence and Go to Today; no achievements heading", async () => {
    serve({
      "/me/profile-summary": {
        ...SUMMARY,
        counts: { workouts: 0, friends: 0, goalsReached: 0 },
        achievements: [],
        highlights: [],
      },
    });
    await renderYou();
    expect(
      screen.getByText(
        "Your best set on each lift shows here after your first workout.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText("Achievements")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Go to Today" }));
    expect(mockRouter.navigate).toHaveBeenLastCalledWith("/today");
    // A real zero is shown as one.
    expect(screen.getByRole("button", { name: "0 workouts" })).toBeTruthy();
  });
});

describe("a failed summary (RD-B-32, RD-B-82)", () => {
  it("never shows zeros, has one Retry, and says Highlights couldn't load", async () => {
    serve({ "/me/profile-summary": failing() });
    await renderYou();
    expect(await screen.findByText("Couldn't load your counts.")).toBeTruthy();
    expect(screen.queryByTestId("profile-counts")).toBeNull();
    expect(screen.queryByText("0")).toBeNull();
    expect(screen.queryByRole("button", { name: /^0 / })).toBeNull();
    expect(screen.getByText("Couldn't load your best sets.")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /Retry/ })).toHaveLength(1);
    expect(screen.queryAllByTestId("achievement-row")).toHaveLength(0);
    // The rest of the page still renders from its own reads.
    expect(
      screen.getByRole("button", { name: /^Friend requests/ }),
    ).toBeTruthy();
    // Archived blocks leave the count out rather than show a zero.
    await fireEvent.press(tab("Blocks"));
    expect(screen.getByText("Oct 5 – Nov 15 · 6 weeks")).toBeTruthy();
    // Retry reads the summary again.
    serve();
    await fireEvent.press(screen.getByRole("button", { name: /Retry/ }));
    expect(
      await screen.findByRole("button", { name: "86 workouts" }),
    ).toBeTruthy();
    expect(screen.queryByText("Couldn't load your counts.")).toBeNull();
  });

  it("the Workouts tab decides from the months", async () => {
    serve({ "/me/profile-summary": failing() });
    await renderYou();
    await fireEvent.press(tab("Workouts"));
    expect(await screen.findByText("December · 2 workouts")).toBeTruthy();
  });
});

describe("each other read fails on its own line", () => {
  it("your own fields: the handle from your account, one line, the rest renders", async () => {
    serve({ "/me/social": failing() });
    await renderYou();
    expect(screen.getByRole("header", { name: "@sam_lifts" })).toBeTruthy();
    expect(await screen.findByText("Couldn't load your profile.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "86 workouts" })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /^Friend requests/ }),
    ).toBeTruthy();
  });

  it("the rows keep their titles and places with no subtitle or badge", async () => {
    serve({
      "/friends": failing(),
      "/invitations": failing(),
      "/social/counts": failing(),
    });
    await renderYou();
    expect(screen.getByRole("button", { name: "Friends" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Shared with me" })).toBeTruthy();
    expect(screen.queryAllByTestId("count-badge")).toHaveLength(0);
  });

  it("blocks", async () => {
    serve({ "/mesocycles": failing() });
    await renderYou();
    await fireEvent.press(tab("Blocks"));
    expect(await screen.findByText("Couldn't load your blocks.")).toBeTruthy();
  });

  it("workouts", async () => {
    serve({ "/history/calendar": failing() });
    await renderYou();
    await fireEvent.press(tab("Workouts"));
    expect(
      await screen.findByText("Couldn't load your workouts."),
    ).toBeTruthy();
  });
});

describe("Blocks", () => {
  it("lists active then archived, with meta and tag, opening in You", async () => {
    await renderYou();
    await fireEvent.press(tab("Blocks"));
    const rows = screen.getAllByTestId("block-row");
    expect(rows.map((r) => r.props.accessibilityLabel)).toEqual([
      `${ACTIVE.name}, Active, Week 4 of 6 · Upper/lower · 4 sessions`,
      `${ARCHIVED.name}, Archived, Oct 5 – Nov 15 · 6 weeks · 22 workouts`,
    ]);
    await fireEvent.press(rows[1]);
    expect(mockRouter.push).toHaveBeenLastCalledWith("/more/block/m-1");
  });

  it("empty: No blocks yet. with Build a block", async () => {
    serve({
      "/mesocycles": { ...LIBRARY, active: null, archived: [] },
    });
    await renderYou();
    await fireEvent.press(tab("Blocks"));
    expect(screen.getByText("No blocks yet.")).toBeTruthy();
    await fireEvent.press(
      screen.getByRole("button", { name: "Build a block" }),
    );
    expect(mockRouter.navigate).toHaveBeenLastCalledWith("/plan");
  });
});

describe("Workouts", () => {
  it("this month's tiles, then Show {month} adds the one before", async () => {
    await renderYou();
    // Not read until the tab is shown.
    expect(reads()).not.toContain("/history/calendar");
    await fireEvent.press(tab("Workouts"));
    expect(await screen.findByText("December · 2 workouts")).toBeTruthy();
    const tiles = screen.getAllByTestId("workout-tile");
    expect(tiles.map((t) => t.props.accessibilityLabel)).toEqual([
      "Friday, Dec 4, Lower A, 9 of 12 planned sets",
      "Thursday, Dec 3, Upper A, 14 sets, 12 planned",
    ]);
    expect(screen.getByText("Fri · Dec 4")).toBeTruthy();
    expect(screen.getByText("14 sets, 12 planned")).toBeTruthy();
    // 9 of 12: nine filled dots of twelve.
    const dots = within(tiles[0]).getAllByTestId(/^dot-/, {
      includeHiddenElements: true,
    });
    expect(dots).toHaveLength(12);
    expect(dots.filter((d) => d.props.testID === "dot-filled")).toHaveLength(9);
    // The workout in progress is not a tile.
    expect(screen.queryByText("Upper B")).toBeNull();
    await fireEvent.press(tiles[0]);
    expect(mockRouter.push).toHaveBeenLastCalledWith("/more/logged/w-fri");
    await fireEvent.press(
      screen.getByRole("button", { name: "Calendar, December" }),
    );
    // A fresh link each tap (RD-B-117); this month's has no month.
    expect(mockRouter.push).toHaveBeenLastCalledWith(
      expect.stringMatching(/^\/history\?view=calendar&link=[^&]+$/),
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "Show November" }),
    );
    expect(await screen.findByText("November · 1 workout")).toBeTruthy();
    expect(screen.getByText("7 sets")).toBeTruthy();
    expect(reads()).toContain("/history/calendar?month=2026-11");
    await fireEvent.press(
      screen.getByRole("button", { name: "Calendar, November" }),
    );
    expect(mockRouter.push).toHaveBeenLastCalledWith(
      expect.stringMatching(
        /^\/history\?view=calendar&month=2026-11&link=[^&]+$/,
      ),
    );
    // November is the first month: nothing earlier to show.
    expect(screen.queryByRole("button", { name: /^Show / })).toBeNull();
  });

  it("an empty month loads the one before at once", async () => {
    serve({
      "/history/calendar": { ...DECEMBER, days: [] },
    });
    await renderYou();
    await fireEvent.press(tab("Workouts"));
    expect(
      await screen.findByText("No workouts finished in December yet."),
    ).toBeTruthy();
    expect(await screen.findByText("November · 1 workout")).toBeTruthy();
    expect(NOVEMBER.prevMonth).toBeNull();
  });

  it('a past month with none says so without "yet" (RD-B-118)', async () => {
    serve({
      "/history/calendar?month=2026-11": { ...NOVEMBER, days: [] },
    });
    await renderYou();
    await fireEvent.press(tab("Workouts"));
    await screen.findByText("December · 2 workouts");
    await fireEvent.press(
      screen.getByRole("button", { name: "Show November" }),
    );
    expect(
      await screen.findByText("No workouts finished in November."),
    ).toBeTruthy();
    expect(screen.queryByText(/November yet/)).toBeNull();
  });

  // An unbroken run of months back from this one (RD-B-112).
  const OCTOBER = historyMonth(
    "2026-10",
    { "2026-10-20": [{ id: "w-oct", name: "Upper A" }] },
    null,
  );
  const EARLY: Record<string, unknown> = {
    "/history/calendar": { ...DECEMBER, days: [] },
    "/history/calendar?month=2026-11": { ...NOVEMBER, prevMonth: "2026-10" },
    "/history/calendar?month=2026-10": OCTOBER,
  };

  it("finishing a workout early in the month keeps every month shown", async () => {
    serve(EARLY);
    await renderYou();
    await fireEvent.press(tab("Workouts"));
    expect(await screen.findByText("November · 1 workout")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Show October" }));
    expect(await screen.findByText("October · 1 workout")).toBeTruthy();
    // A workout is finished this month; You is shown again.
    serve({ ...EARLY, "/history/calendar": DECEMBER });
    await rereadMonths();
    expect(await screen.findByText("December · 2 workouts")).toBeTruthy();
    expect(screen.getByText("November · 1 workout")).toBeTruthy();
    expect(screen.getByText("October · 1 workout")).toBeTruthy();
  });

  it("a new month leaves no gap: the run starts again from it", async () => {
    serve();
    await renderYou();
    await fireEvent.press(tab("Workouts"));
    await screen.findByText("December · 2 workouts");
    await fireEvent.press(
      screen.getByRole("button", { name: "Show November" }),
    );
    await screen.findByText("November · 1 workout");
    // January begins; You is shown again.
    const JANUARY = {
      ...historyMonth(
        "2027-01",
        { "2027-01-02": [{ id: "w-jan", name: "Lower B" }] },
        "2026-12",
      ),
      thisMonth: "2027-01",
      isThisMonth: true,
    };
    serve({
      "/history/calendar": JANUARY,
      "/history/calendar?month=2026-12": DECEMBER,
    });
    await rereadMonths();
    expect(await screen.findByText("January 2027 · 1 workout")).toBeTruthy();
    // December follows January: the month shown before is never skipped.
    expect(await screen.findByText("December · 2 workouts")).toBeTruthy();
    expect(screen.queryByText("November · 1 workout")).toBeNull();
    expect(screen.getByRole("button", { name: "Show November" })).toBeTruthy();
  });

  it("never finished one: the summary decides, and no month is read (RD-B-81)", async () => {
    serve({
      "/me/profile-summary": {
        ...SUMMARY,
        counts: { ...SUMMARY.counts, workouts: 0 },
      },
    });
    await renderYou();
    await fireEvent.press(tab("Workouts"));
    expect(screen.getByText("Finished workouts show here.")).toBeTruthy();
    expect(reads().some((p) => p.startsWith("/history/calendar"))).toBe(false);
    await fireEvent.press(screen.getByRole("button", { name: "Go to Today" }));
    expect(mockRouter.navigate).toHaveBeenLastCalledWith("/today");
  });

  it("stops twelve months back, as on the web (RD-B-76)", async () => {
    // Every month has one workout and a month before it.
    const months: Record<string, unknown> = {};
    for (let i = 0; i < 14; i++) {
      const d = new Date(Date.UTC(2026, 11 - i, 1));
      const m = d.toISOString().slice(0, 7);
      const p = new Date(Date.UTC(2026, 10 - i, 1)).toISOString().slice(0, 7);
      months[i === 0 ? "/history/calendar" : `/history/calendar?month=${m}`] = {
        ...DECEMBER,
        month: m,
        isThisMonth: i === 0,
        prevMonth: p,
        days: [
          {
            dateIso: `${m}-02`,
            entries: [{ ...DECEMBER.days[0].entries[0], loggedSessionId: m }],
          },
        ],
      };
    }
    serve(months);
    await renderYou();
    await fireEvent.press(tab("Workouts"));
    await screen.findByText("December · 1 workout");
    for (let i = 0; i < 11; i++) {
      const show = await screen.findByRole("button", { name: /^Show / });
      await fireEvent.press(show);
      await waitFor(() =>
        expect(screen.getAllByTestId("workout-tile")).toHaveLength(i + 2),
      );
    }
    expect(screen.queryByRole("button", { name: /^Show / })).toBeNull();
    expect(reads()).not.toContain("/history/calendar?month=2025-12");
  });
});

describe("at accessibility text sizes (design §9, §10)", () => {
  it("each tab stacks its icon above a label that wraps, never truncated (RD-B-115)", async () => {
    mockFontScale = 2;
    await renderYou();
    for (const t of ["highlights", "blocks", "workouts"]) {
      const content = within(
        screen.getByTestId(`profile-tab-${t}`),
      ).getByTestId("profile-tab-content");
      expect(StyleSheet.flatten(content.props.style).flexDirection).toBe(
        "column",
      );
    }
    const label = within(
      screen.getByTestId("profile-tab-highlights"),
    ).getByText("Highlights");
    expect(label.props.numberOfLines).toBeUndefined();
    expect(StyleSheet.flatten(label.props.style).flexShrink).toBe(1);
    // Highlights tiles go to one column.
    const tiles = screen.getByTestId("highlight-tiles");
    expect(tiles.children).toHaveLength(SUMMARY.highlights.length);
  });

  it("at the default size the tab's icon and label share a row", async () => {
    await renderYou();
    const content = within(
      screen.getByTestId("profile-tab-highlights"),
    ).getByTestId("profile-tab-content");
    expect(StyleSheet.flatten(content.props.style).flexDirection).toBe("row");
  });
});

describe("the compact bar (RD-B-27)", () => {
  const bar = () =>
    screen.getByTestId("compact-profile-bar", { includeHiddenElements: true });
  async function scrollPastHeader() {
    const frame = screen.getByTestId("profile-header-frame");
    await act(async () => {
      fireEvent(frame, "layout", {
        nativeEvent: { layout: { x: 0, y: 60, width: 361, height: 380 } },
      });
    });
    const scroller = screen.getByTestId("profile-scroll");
    await act(async () => {
      fireEvent.scroll(scroller, {
        nativeEvent: {
          contentOffset: { x: 0, y: 400 },
          contentSize: { width: 393, height: 2000 },
          layoutMeasurement: { width: 393, height: 852 },
        },
      });
    });
  }

  it("is hidden and untouchable over the header, and appears once it scrolls under", async () => {
    await renderYou();
    expect(bar().props.pointerEvents).toBe("none");
    expect(bar().props.accessibilityElementsHidden).toBe(true);
    await scrollPastHeader();
    expect(bar().props.pointerEvents).toBe("box-none");
    expect(bar().props.accessibilityElementsHidden).toBe(false);
    expect(
      within(bar()).getByRole("header", { name: "Sam Rivera" }),
    ).toBeTruthy();
    await fireEvent.press(
      within(bar()).getByRole("button", { name: "Settings" }),
    );
    expect(mockRouter.push).toHaveBeenLastCalledWith("/more/settings");
  });

  it("fades with the standard preset, on the solid glass fill", async () => {
    await renderYou();
    const timing = jest.spyOn(Animated, "timing");
    await scrollPastHeader();
    expect(timing).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 1, duration: 200 }),
    );
    const style = StyleSheet.flatten(bar().props.style);
    expect(style.borderBottomWidth).toBe(1);
    expect(style.backgroundColor).toBeTruthy();
  });

  it("appears at once under Reduce Motion: no fade", async () => {
    jest
      .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
      .mockResolvedValue(true);
    await renderYou();
    const timing = jest.spyOn(Animated, "timing");
    timing.mockClear();
    await scrollPastHeader();
    expect(bar().props.pointerEvents).toBe("box-none");
    expect(timing).not.toHaveBeenCalled();
  });
});
