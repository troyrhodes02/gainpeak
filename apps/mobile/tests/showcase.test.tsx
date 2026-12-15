/**
 * Overload 2.0 C PR 3 — a friend's showcase and What friends see on the
 * iPhone (spec §11, §15 "iPhone"; design §6.2–§6.5, §8, §10; RD-C-10,
 * RD-C-22, RD-C-27, RD-C-38, RD-C-82, RD-C-90).
 *
 * A friend's profile asks `GET /people/{username}/showcase` and draws Shown
 * by {name} above Between you, with the shown-because note, in place of the
 * privacy line; no other relationship asks for it. Off and nothing to show
 * are the same answer and the same screen, to the eye and to VoiceOver. Only
 * the DTO's fields are drawn: lift names, "Week N of M" and the count. A
 * failed read is its own line with Retry. An account you blocked shows no
 * bio. You draws What friends see above the owner note from
 * `GET /me/showcase`; nothing shown is one note; without a username nothing
 * is asked and nothing is shown. The writes that change a showcase mark it.
 * Every screen passes the iPhone purchase-word scan.
 */
import { AccessibilityInfo, Animated, ScrollView } from "react-native";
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
  QueryObserver,
  type QueryClient as QC,
} from "@tanstack/react-query";
import { assertIphoneWords } from "@overload/shared/billing/iphone-words";
import type { ProfileDto } from "@overload/shared/contracts/social";
import type { ShowcaseDto } from "@overload/shared/contracts/visibility";
import { ApiError } from "../src/api/errors";
import { useArchiveBlock, useDuplicateBlock } from "../src/api/library";
import { useRelationship } from "../src/api/social";
import { markDerivedStale, markTrainingStale } from "../src/api/training";
import { VISIBILITY_KEYS } from "../src/api/visibility";
import MoreScreen from "../src/app/(tabs)/more/index";
import { SHOWN_TO_FRIENDS_HREF } from "../src/profile/showcase-links";
import { PersonScreen } from "../src/social/PersonScreen";
import { meDto, Providers } from "./harness";
import { MY_SOCIAL, profileRead } from "./fixtures/profile";
import { renderedText } from "./support/rendered-text";

const mockApi = { request: jest.fn() };
jest.mock("../src/api/ApiProvider", () => ({ useApi: () => mockApi }));
const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  navigate: jest.fn(),
  dismissTo: jest.fn(),
  dismiss: jest.fn(),
};
let mockParams: Record<string, string | string[]> = {};
const mockFocus: (() => void)[] = [];
jest.mock("expo-router", () => ({
  Stack: { Screen: () => null },
  get router() {
    return mockRouter;
  },
  useLocalSearchParams: () => mockParams,
  useFocusEffect: (cb: () => void) => {
    mockFocus.push(cb);
  },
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

type Call = { method?: string };
/** Writes and person reads by route; every other GET is You's fixture. */
function serve(routes: Record<string, unknown> = {}) {
  mockApi.request.mockImplementation(async (p: string, opts: Call = {}) => {
    const key = `${opts.method ?? "GET"} ${p}`;
    const r = key in routes ? routes[key] : profileRead(p);
    if (r === undefined)
      throw new ApiError("not_found", "We couldn't find that person.", 404);
    if (r instanceof Error) throw r;
    return typeof r === "function" ? (r as () => unknown)() : r;
  });
}
const calls = () =>
  mockApi.request.mock.calls.map(
    ([p, o]) => `${(o as Call | undefined)?.method ?? "GET"} ${p as string}`,
  );
const showcaseReads = () => calls().filter((c) => /showcase/.test(c));

/** A friend's section once its answer is drawn. */
async function shown() {
  await screen.findByTestId("shown-because");
  return within(screen.getByTestId("friend-showcase"));
}

function wordsClean() {
  expect(() => assertIphoneWords(renderedText())).not.toThrow();
}

const ALL_THREE: ShowcaseDto = {
  recentBests: [
    { exerciseName: "Romanian Deadlift" },
    { exerciseName: "Barbell Bench Press" },
  ],
  currentBlock: { week: 4, weeks: 6 },
  workoutCount: 86,
};

function person(over: Partial<ProfileDto> = {}): ProfileDto {
  return {
    username: "jordan_lee",
    displayName: "Jordan Lee",
    relationship: "friends",
    bio: "Powerlifting, three days a week.",
    canSend: true,
    ...over,
  };
}

async function renderPerson(
  p: ProfileDto | Error,
  showcase: unknown = {},
  username = p instanceof Error ? "quiet_one" : p.username,
) {
  serve({
    [`GET /people/${username}`]: p,
    [`GET /people/${username}/showcase`]: showcase,
  });
  await render(
    <Providers>
      <PersonScreen username={username} />
    </Providers>,
  );
}

let client: QC;
async function renderYou(routes: Record<string, unknown> = {}, me = meDto()) {
  serve(routes);
  await render(
    <Providers me={me} seed={(c) => (client = c)}>
      <MoreScreen />
    </Providers>,
  );
  await screen.findByTestId("owner-note");
}

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
  mockFocus.length = 0;
  mockFontScale = 1;
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  jest
    .spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions")
    .mockImplementation(() => {});
  jest.spyOn(Animated, "timing");
});

describe("P1 a friend's showcase (design §6.2)", () => {
  it("Shown by {name} above Between you: tiles, the week, the count, the note; no privacy line", async () => {
    await renderPerson(person(), ALL_THREE);
    const section = await shown();
    expect(
      section.getByRole("header", { name: "Shown by Jordan Lee" }),
    ).toBeTruthy();
    // Each tile is one element, read as one sentence; no number, no date.
    const tiles = section.getAllByTestId("showcase-best");
    expect(tiles.map((t) => t.props.accessibilityLabel)).toEqual([
      "New best set: Romanian Deadlift, in the 30 days before today",
      "New best set: Barbell Bench Press, in the 30 days before today",
    ]);
    expect(tiles.every((t) => t.props.accessible)).toBe(true);
    expect(section.getAllByText("New best set")).toHaveLength(2);
    expect(section.getByText("Romanian Deadlift")).toBeTruthy();
    // Week N of M, never the block's name; the count, finished before today.
    expect(section.getByText("Week 4 of 6")).toBeTruthy();
    expect(section.getByLabelText("Current block: week 4 of 6")).toBeTruthy();
    expect(section.getByText("86 workouts")).toBeTruthy();
    expect(section.getByText("Finished before today")).toBeTruthy();
    expect(section.getByLabelText("86 workouts finished")).toBeTruthy();
    // Nothing in it opens anything.
    expect(section.queryAllByRole("button")).toHaveLength(0);
    expect(
      section.getByText(
        "Shown because Jordan Lee chose to show it to friends.",
        {
          exact: false,
        },
      ),
    ).toBeTruthy();
    expect(screen.queryByTestId("privacy-note")).toBeNull();
    // Above Between you.
    await screen.findAllByTestId("between-you");
    const lines = renderedText().split("\n");
    const at = (t: string) => lines.findIndex((l) => l.includes(t));
    expect(at("Shown by Jordan Lee")).toBeLessThan(at("Between you"));
    expect(showcaseReads()).toEqual(["GET /people/jordan_lee/showcase"]);
    wordsClean();
  });

  it("each category alone, and one workout", async () => {
    await renderPerson(person(), { workoutCount: 1 });
    const section = await shown();
    expect(section.getByText("1 workout")).toBeTruthy();
    expect(section.queryAllByTestId("showcase-best")).toHaveLength(0);
    expect(section.queryByText("Week", { exact: false })).toBeNull();
  });

  it("shows nothing beyond the DTO's fields, whatever the answer holds", async () => {
    // A defensive check: even an answer with extra keys draws only the
    // three categories' fields (RD-C-65).
    await renderPerson(person(), {
      recentBests: [
        { exerciseName: "Romanian Deadlift", weightLbs: 315, reps: 5 },
      ],
      currentBlock: { week: 3, weeks: 8, name: "Canary Block" },
      workoutCount: 12,
      gym: "Canary Gym",
      lastWorkout: "2026-12-14",
    });
    await shown();
    const text = renderedText();
    // Nor anywhere in the tree: no label, test id or prop carries them.
    const tree = serialised();
    for (const never of ["Canary Block", "Canary Gym", "315", "2026-12-14"]) {
      expect(text).not.toContain(never);
      expect(tree).not.toContain(never);
    }
    expect(text).toContain("Week 3 of 8");
    expect(tree).toContain("Romanian Deadlift");
  });

  it("off and nothing to show (both {}) and a not-found answer draw one screen, to the eye and to VoiceOver (RD-C-10)", async () => {
    await renderPerson(person(), {});
    await screen.findByTestId("privacy-note");
    await screen.findAllByTestId("between-you");
    expect(screen.queryByTestId("friend-showcase")).toBeNull();
    expect(screen.queryByTestId("shown-because")).toBeNull();
    const empty = a11yTree();
    const emptyText = renderedText();
    // A not-found answer between the two reads draws the same (RD-C-81).
    await renderPerson(
      person(),
      new ApiError("not_found", "We couldn't find that person.", 404),
    );
    await screen.findByTestId("privacy-note");
    await screen.findAllByTestId("between-you");
    expect(renderedText()).toBe(emptyText);
    expect(a11yTree()).toEqual(empty);
    expect(
      screen.getByText(
        "Friends see a name, username and bio, and only what each person chooses to show them.",
        { exact: false },
      ),
    ).toBeTruthy();
    wordsClean();
  });

  it("a failed read is its own line with Retry, never the privacy line; Between you is unaffected", async () => {
    await renderPerson(person(), new ApiError("network", "offline"));
    await screen.findByTestId("friend-showcase-failed");
    const section = within(screen.getByTestId("friend-showcase"));
    expect(
      section.getByText("Couldn't load what Jordan Lee shows friends."),
    ).toBeTruthy();
    expect(screen.queryByTestId("privacy-note")).toBeNull();
    expect(await screen.findAllByTestId("between-you")).toBeTruthy();
    serve({
      "GET /people/jordan_lee": person(),
      "GET /people/jordan_lee/showcase": ALL_THREE,
    });
    await fireEvent.press(section.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Week 4 of 6")).toBeTruthy();
    wordsClean();
  });

  it("a not-found re-read after a drawn showcase: the section and the friend state go, and not found shows", async () => {
    await renderPerson(person(), ALL_THREE);
    await shown();
    expect(screen.getByText("Week 4 of 6")).toBeTruthy();
    expect(serialised()).toContain("Romanian");
    // They blocked you (or their account was suspended) since: both reads
    // now answer not found, and the kept answers must not stay on screen.
    const gone = new ApiError(
      "not_found",
      "We couldn't find that person.",
      404,
    );
    serve({
      "GET /people/jordan_lee": gone,
      "GET /people/jordan_lee/showcase": gone,
    });
    await act(async () => {
      await screen
        .getByTestId("person-scroll")
        .props.refreshControl.props.onRefresh();
    });
    expect(await screen.findByTestId("person-not-found")).toBeTruthy();
    expect(screen.queryByTestId("friend-showcase")).toBeNull();
    expect(screen.queryByTestId("person-summary")).toBeNull();
    expect(screen.queryAllByTestId("between-you")).toHaveLength(0);
    expect(renderedText()).not.toContain("Week 4 of 6");
    expect(renderedText()).not.toContain("Jordan Lee");
    expect(serialised()).not.toContain("Romanian");
  });

  it("a not-found showcase re-read alone: the kept tiles go and the privacy line shows (RD-C-81)", async () => {
    await renderPerson(person(), ALL_THREE);
    await shown();
    serve({
      "GET /people/jordan_lee": person(),
      "GET /people/jordan_lee/showcase": new ApiError(
        "not_found",
        "We couldn't find that person.",
        404,
      ),
    });
    await act(async () => mockFocus.forEach((f) => f()));
    expect(await screen.findByTestId("privacy-note")).toBeTruthy();
    expect(screen.queryByTestId("friend-showcase")).toBeNull();
    expect(renderedText()).not.toContain("Week 4 of 6");
    // A failed re-read that isn't a not-found keeps the answer on screen.
    serve({
      "GET /people/jordan_lee": person(),
      "GET /people/jordan_lee/showcase": ALL_THREE,
    });
    await act(async () => mockFocus.forEach((f) => f()));
    await shown();
    serve({
      "GET /people/jordan_lee": person(),
      "GET /people/jordan_lee/showcase": new ApiError("network", "offline"),
    });
    await act(async () => mockFocus.forEach((f) => f()));
    await waitFor(() =>
      expect(
        showcaseReads().filter((c) => c.endsWith("/showcase")).length,
      ).toBeGreaterThan(3),
    );
    expect(screen.getByText("Week 4 of 6")).toBeTruthy();
  });

  it("while it loads: the label and two tile shapes, no privacy line", async () => {
    let answer!: (s: ShowcaseDto) => void;
    await renderPerson(
      person(),
      () => new Promise<ShowcaseDto>((r) => (answer = r)),
    );
    expect(await screen.findByTestId("showcase-loading")).toBeTruthy();
    expect(screen.queryByTestId("privacy-note")).toBeNull();
    await act(async () => answer({}));
    expect(await screen.findByTestId("privacy-note")).toBeTruthy();
    expect(screen.queryByTestId("friend-showcase")).toBeNull();
  });

  it("is asked for only for a friend: never for any other relationship, not found or yourself", async () => {
    for (const relationship of [
      "incoming",
      "outgoing",
      "none",
      "blocked",
    ] as const) {
      mockApi.request.mockClear();
      await renderPerson(person({ relationship }), ALL_THREE);
      await screen.findByTestId("person-summary");
      expect({ relationship, reads: showcaseReads() }).toEqual({
        relationship,
        reads: [],
      });
      expect(screen.queryByTestId("friend-showcase")).toBeNull();
      expect(screen.queryByText("Week 4 of 6")).toBeNull();
    }
    mockApi.request.mockClear();
    await renderPerson(
      new ApiError("not_found", "We couldn't find that person.", 404),
    );
    await screen.findByTestId("person-not-found");
    expect(showcaseReads()).toEqual([]);
    mockApi.request.mockClear();
    await renderPerson(person({ relationship: "self" as never }), ALL_THREE);
    await waitFor(() => expect(mockRouter.dismissTo).toHaveBeenCalled());
    expect(showcaseReads()).toEqual([]);
  });

  it("an account you blocked shows no bio, whatever the answer holds (RD-C-22)", async () => {
    await renderPerson(
      person({
        relationship: "blocked",
        bio: "A bio that must never show here.",
      }),
    );
    expect(
      await screen.findByText("You blocked this account.", { exact: false }),
    ).toBeTruthy();
    expect(screen.queryByText("A bio that must never show here.")).toBeNull();
    expect(renderedText()).not.toContain("A bio that must never show");
    expect(showcaseReads()).toEqual([]);
  });

  it("re-reads when the screen is shown again and on pull to refresh", async () => {
    await renderPerson(person(), ALL_THREE);
    await shown();
    expect(showcaseReads()).toHaveLength(1);
    // staleTime 0: shown again, it is read again.
    await act(async () => mockFocus.forEach((f) => f()));
    await waitFor(() => expect(showcaseReads().length).toBeGreaterThan(1));
    const before = showcaseReads().length;
    await act(async () => {
      await screen
        .getByTestId("person-scroll")
        .props.refreshControl.props.onRefresh();
    });
    expect(showcaseReads().length).toBeGreaterThan(before);
  });

  it("at accessibility text sizes, one tile a row", async () => {
    mockFontScale = 1.5;
    await renderPerson(person(), ALL_THREE);
    const bests = await screen.findByTestId("showcase-bests");
    const rows = bests.children.filter(
      (c) => typeof c !== "string" && c.props.style?.flexDirection === "row",
    );
    expect(rows).toHaveLength(2);
  });
});

describe("Y1 What friends see (design §6.3)", () => {
  it("above the owner note: what a friend receives, and Change opens Shown to friends", async () => {
    await renderYou({ "GET /me/showcase": ALL_THREE });
    const card = within(await screen.findByTestId("what-friends-see"));
    expect(card.getByRole("header", { name: "What friends see" })).toBeTruthy();
    expect(await card.findByText("Week 4 of 6")).toBeTruthy();
    expect(card.getByText("86 workouts")).toBeTruthy();
    expect(card.getAllByTestId("showcase-best")).toHaveLength(2);
    // Without the shown-because note.
    expect(card.queryByTestId("shown-because")).toBeNull();
    await fireEvent.press(card.getByRole("button", { name: "Change" }));
    expect(mockRouter.push).toHaveBeenLastCalledWith(SHOWN_TO_FRIENDS_HREF);
    // The owner note points at it.
    expect(
      screen.getByText("What friends see is shown above.", { exact: false }),
    ).toBeTruthy();
    const lines = renderedText().split("\n");
    const at = (t: string) => lines.findIndex((l) => l.includes(t));
    expect(at("What friends see")).toBeLessThan(
      at("What friends see is shown above."),
    );
    wordsClean();
  });

  it("is what the friend's profile draws, for the same answer (design principle 4)", async () => {
    await renderYou({ "GET /me/showcase": ALL_THREE });
    await screen.findByText("Week 4 of 6");
    const mine = within(screen.getByTestId("what-friends-see")).getByTestId(
      "showcase",
    );
    const ownText = textOfNode(mine);
    const ownLabels = labelsOf(mine);
    await renderPerson(person(), ALL_THREE);
    await shown();
    const theirs = within(screen.getByTestId("friend-showcase")).getByTestId(
      "showcase",
    );
    expect(textOfNode(theirs)).toEqual(ownText);
    expect(labelsOf(theirs)).toEqual(ownLabels);
    expect(ownText).toContain("Week 4 of 6");
  });

  it("nothing shown is one note with its link, never a failure", async () => {
    await renderYou();
    const note = within(await screen.findByTestId("nothing-shown"));
    expect(
      note.getByLabelText(
        "Friends see your name, username and bio. Nothing about your training is shown.",
      ),
    ).toBeTruthy();
    await fireEvent.press(
      note.getByRole("button", { name: "Choose what friends see" }),
    );
    expect(mockRouter.push).toHaveBeenLastCalledWith(SHOWN_TO_FRIENDS_HREF);
    expect(screen.queryByTestId("what-friends-see-failed")).toBeNull();
    wordsClean();
  });

  it("a failed read is its own line with Retry, never the nothing-shown note", async () => {
    await renderYou({ "GET /me/showcase": new ApiError("network", "offline") });
    const card = within(screen.getByTestId("what-friends-see"));
    expect(
      await card.findByText("Couldn't load what friends see."),
    ).toBeTruthy();
    expect(card.queryByTestId("nothing-shown")).toBeNull();
    serve({ "GET /me/showcase": ALL_THREE });
    await fireEvent.press(card.getByRole("button", { name: "Retry" }));
    expect(await card.findByText("Week 4 of 6")).toBeTruthy();
  });

  it("without a username, nothing is asked and nothing is shown (RD-C-90)", async () => {
    const me = meDto({
      profile: { ...meDto().profile, username: null },
    } as never);
    await renderYou(
      {
        "GET /me/social": { ...MY_SOCIAL, username: null },
        // Would be wrong to draw: friends can't receive it.
        "GET /me/showcase": ALL_THREE,
      },
      me,
    );
    expect(await screen.findByTestId("nothing-shown")).toBeTruthy();
    expect(screen.queryByText("Week 4 of 6")).toBeNull();
    expect(calls()).not.toContain("GET /me/showcase");
  });

  it("re-reads when You is shown and on pull to refresh", async () => {
    await renderYou({ "GET /me/showcase": ALL_THREE });
    await screen.findByText("Week 4 of 6");
    const reads = () => calls().filter((c) => c === "GET /me/showcase");
    expect(reads()).toHaveLength(1);
    await act(async () => mockFocus.forEach((f) => f()));
    await waitFor(() => expect(reads().length).toBeGreaterThan(1));
    const before = reads().length;
    await act(async () => {
      await screen
        .getByTestId("profile-scroll")
        .props.refreshControl.props.onRefresh();
    });
    expect(reads().length).toBeGreaterThan(before);
    expect(client.getQueryData(VISIBILITY_KEYS.myShowcase)).toEqual(ALL_THREE);
  });

  /** The test ScrollView's shared `scrollTo` (one per class). */
  const spyScrollTo = () =>
    jest
      .spyOn(
        ScrollView.prototype as unknown as {
          scrollTo: (o: { y: number; animated: boolean }) => void;
        },
        "scrollTo",
      )
      .mockImplementation(() => {});
  const layoutCard = (y: number) =>
    fireEvent(screen.getByTestId("what-friends-see"), "layout", {
      nativeEvent: { layout: { x: 0, y, width: 358, height: 200 } },
    });
  // The harness's safe area (top 59) and the compact bar (56).
  const UNDER_BAR = 59 + 56;

  it("?section=what-friends-see jumps to the card once per link", async () => {
    mockParams = { section: "what-friends-see", n: "a" };
    await renderYou({ "GET /me/showcase": ALL_THREE });
    const scrollTo = spyScrollTo();
    const focus = jest
      .spyOn(AccessibilityInfo, "sendAccessibilityEvent")
      .mockImplementation(() => {});
    await layoutCard(900);
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo.mock.calls[0][0]).toEqual({
      y: 900 - UNDER_BAR,
      animated: true,
    });
    await waitFor(() => expect(focus).toHaveBeenCalledTimes(1));
    expect(focus.mock.calls[0][1]).toBe("focus");
    // Once the lifter touches the screen, a later layout never moves it.
    await fireEvent(screen.getByTestId("profile-scroll"), "touchStart");
    await layoutCard(910);
    await layoutCard(920);
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it("waits for the reads above the card, then lands where the card rests (owner simulator finding)", async () => {
    // A cold link: the summary (the header's counts, Highlights and
    // Achievements) is still loading, so the card sits high, below
    // skeletons.
    let answer!: (v: unknown) => void;
    mockParams = { section: "what-friends-see", n: "cold" };
    await renderYou({
      "GET /me/showcase": ALL_THREE,
      "GET /me/profile-summary": () => new Promise((r) => (answer = r)),
    });
    const scrollTo = spyScrollTo();
    await layoutCard(400);
    expect(scrollTo).not.toHaveBeenCalled();
    // The summary answers; the jump runs (from the card's last measure)…
    await act(async () => answer(profileRead("/me/profile-summary")));
    await waitFor(() => expect(scrollTo).toHaveBeenCalledTimes(1));
    // …and the card's new place, laid out just after, is where it lands,
    // without a second animation.
    await layoutCard(1300);
    expect(scrollTo).toHaveBeenCalledTimes(2);
    expect(scrollTo.mock.calls[1][0]).toEqual({
      y: 1300 - UNDER_BAR,
      animated: false,
    });
  });

  /**
   * Where a jump leaves the card on an iPhone 393 × 852 (safe area 59 top,
   * 34 bottom; the tab bar 49 above it). UIKit's automatic insets let the
   * lifter scroll from -59 to content - 852 + 83. Fabric's `scrollTo` clamps
   * to [0, content - 852] (it reads the scroll view's `contentInset`, which
   * the automatic insets leave at 0) unless `scrollToOverflowEnabled` is
   * set; this replays that clamp from the ScrollView's props, so the test
   * sees what the device draws.
   */
  const SCREEN = 852;
  const ABOVE_TAB_BAR = SCREEN - 34 - 49;
  function jumpLandings(content: { height: number }) {
    const offsets: number[] = [];
    jest
      .spyOn(
        ScrollView.prototype as unknown as {
          scrollTo: (o: { y: number }) => void;
        },
        "scrollTo",
      )
      .mockImplementation(function (
        this: { props: { scrollToOverflowEnabled?: boolean } },
        o: { y: number },
      ) {
        offsets.push(
          this.props.scrollToOverflowEnabled
            ? o.y
            : Math.min(Math.max(o.y, 0), content.height - SCREEN),
        );
      });
    return offsets;
  }
  async function sizeScroll(height: number) {
    const scroll = screen.getByTestId("profile-scroll");
    await fireEvent(scroll, "layout", {
      nativeEvent: { layout: { x: 0, y: 0, width: 393, height: SCREEN } },
    });
    await fireEvent(scroll, "contentSizeChange", 393, height);
  }

  it("tall enough content: the label lands just under the compact bar, every time it is reachable", async () => {
    mockParams = { section: "what-friends-see", n: "tall" };
    await renderYou({ "GET /me/showcase": ALL_THREE });
    const content = { height: 2400 };
    const offsets = jumpLandings(content);
    await sizeScroll(content.height);
    await layoutCard(1200);
    // On screen, the card's label is at its y minus the offset.
    expect(1200 - offsets.at(-1)!).toBe(UNDER_BAR);
    // The furthest by hand is 2400 - 852 + 83: the target is inside it.
    expect(offsets.at(-1)!).toBeLessThanOrEqual(2400 - SCREEN + 83);
  });

  it("short content (the owner's account): the card and everything after it end above the tab bar", async () => {
    mockParams = { section: "what-friends-see", n: "short" };
    await renderYou({ "GET /me/showcase": ALL_THREE });
    // The card (y 1250, 120 tall), then the owner note, then the padding:
    // less than a screen below the card, so its label can't reach the top.
    const content = { height: 1560 };
    const offsets = jumpLandings(content);
    await sizeScroll(content.height);
    await layoutCard(1250);
    const offset = offsets.at(-1)!;
    // The view goes as far as the lifter can by hand…
    expect(offset).toBe(1560 - SCREEN + 34 + 49);
    // …so the card's bottom and the content's end sit above the tab bar.
    expect(1250 + 120 - offset).toBeLessThanOrEqual(ABOVE_TAB_BAR);
    expect(1560 - offset).toBe(ABOVE_TAB_BAR);
    // Fabric's own clamp would have stopped 83 points short, leaving the
    // end under the tab bar (the simulator finding): it is lifted here.
    expect(
      screen.getByTestId("profile-scroll").props.scrollToOverflowEnabled,
    ).toBe(true);
  });

  it("a content size that arrives after the card's layout clamps the settling jump again", async () => {
    mockParams = { section: "what-friends-see", n: "late" };
    await renderYou({ "GET /me/showcase": ALL_THREE });
    const content = { height: 1100 };
    const offsets = jumpLandings(content);
    // The card's final place is laid out before the content's new size is
    // reported: the first clamp uses the old, shorter content.
    await sizeScroll(1100);
    await layoutCard(1250);
    expect(offsets.at(-1)).toBe(1100 - SCREEN + 83);
    content.height = 1560;
    await fireEvent(
      screen.getByTestId("profile-scroll"),
      "contentSizeChange",
      393,
      1560,
    );
    expect(offsets.at(-1)).toBe(1560 - SCREEN + 83);
    expect(1560 - offsets.at(-1)!).toBe(ABOVE_TAB_BAR);
    // After a touch, a size change never moves the view.
    await fireEvent(screen.getByTestId("profile-scroll"), "touchStart");
    const count = offsets.length;
    await fireEvent(
      screen.getByTestId("profile-scroll"),
      "contentSizeChange",
      393,
      1800,
    );
    expect(offsets).toHaveLength(count);
  });

  it("a repeated n is read as its first value: one jump, one focus, no loop", async () => {
    mockParams = {
      section: ["what-friends-see", "x"],
      n: ["1", "2"],
    };
    await renderYou({ "GET /me/showcase": ALL_THREE });
    const scrollTo = spyScrollTo();
    const focus = jest
      .spyOn(AccessibilityInfo, "sendAccessibilityEvent")
      .mockImplementation(() => {});
    await layoutCard(900);
    await waitFor(() => expect(focus).toHaveBeenCalledTimes(1));
    await fireEvent(screen.getByTestId("profile-scroll"), "touchStart");
    // Renders after the jump (a re-read, a new array from the router each
    // time) neither scroll nor focus again.
    mockParams = {
      section: ["what-friends-see"],
      n: ["1", "3"],
    };
    await act(async () => mockFocus.forEach((f) => f()));
    await act(async () => {
      await screen
        .getByTestId("profile-scroll")
        .props.refreshControl.props.onRefresh();
    });
    await new Promise((r) => setTimeout(r, 200));
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(focus).toHaveBeenCalledTimes(1);
  });
});

/**
 * What the screen is to the eye and to VoiceOver: each host node's type,
 * test id, role, label, accessible and hidden flags, and its words, in
 * order (functions and styles left out).
 */
function a11yTree(): unknown {
  const walk = (n: unknown): unknown => {
    if (n === null || typeof n !== "object") return n;
    if (Array.isArray(n)) return n.map(walk);
    const node = n as {
      type: string;
      props: Record<string, unknown>;
      children: unknown[] | null;
    };
    const keep = [
      "testID",
      "accessible",
      "accessibilityRole",
      "accessibilityLabel",
      "accessibilityState",
      "accessibilityElementsHidden",
      "importantForAccessibility",
    ];
    return {
      type: node.type,
      props: Object.fromEntries(
        keep.filter((k) => k in node.props).map((k) => [k, node.props[k]]),
      ),
      children: (node.children ?? []).map(walk),
    };
  };
  return walk(screen.toJSON());
}

/**
 * The whole rendered tree as JSON, every host prop included. A React
 * element held in a prop (the refresh control) is written as its type and
 * props, never its owner (React's own bookkeeping, which reaches the query
 * cache); a value that contains itself is cut where it repeats.
 */
function serialised(): string {
  const walk = (v: unknown, path: readonly object[]): unknown => {
    if (!v || typeof v !== "object") return typeof v === "function" ? "ƒ" : v;
    if (path.includes(v)) return "[cycle]";
    const next = [...path, v];
    if (Array.isArray(v)) return v.map((x) => walk(x, next));
    if (typeof (v as { type?: unknown }).type === "string" && "children" in v) {
      // A host node (its `children` aren't enumerable).
      const node = v as { type: string; props: unknown; children: unknown };
      return {
        type: node.type,
        props: walk(node.props, next),
        children: walk(node.children, next),
      };
    }
    if ("$$typeof" in v && "props" in v) {
      const el = v as unknown as { type: unknown; props: unknown };
      return {
        type:
          typeof el.type === "string"
            ? el.type
            : ((el.type as { name?: string } | null)?.name ?? "element"),
        props: walk(el.props, next),
      };
    }
    return Object.fromEntries(
      Object.entries(v).map(([k, x]) => [k, walk(x, next)]),
    );
  };
  return JSON.stringify(walk(screen.toJSON(), []));
}

/** Every spoken label inside a node, in order. */
function labelsOf(node: unknown): string[] {
  const out: string[] = [];
  const walk = (n: unknown) => {
    if (!n || typeof n !== "object") return;
    const label = (n as { props?: { accessibilityLabel?: unknown } }).props
      ?.accessibilityLabel;
    if (typeof label === "string") out.push(label);
    for (const c of (n as { children?: unknown[] }).children ?? []) walk(c);
  };
  walk(node);
  return out;
}

/** Every Text node's words inside a node, in order. */
function textOfNode(node: unknown): string[] {
  const out: string[] = [];
  const walk = (n: unknown) => {
    if (typeof n === "string") out.push(n);
    else if (n && typeof n === "object" && "children" in n) {
      for (const c of (n as { children: unknown[] }).children) walk(c);
    }
  };
  walk(node);
  return out;
}

describe("the writes that change a showcase mark it (spec §11; RD-C-38)", () => {
  function freshClient() {
    const c = new QueryClient({
      defaultOptions: {
        queries: { retry: false, staleTime: Infinity, gcTime: Infinity },
        mutations: { gcTime: Infinity },
      },
    });
    c.setQueryData(VISIBILITY_KEYS.myShowcase, ALL_THREE);
    return c;
  }
  function wrap(c: QC) {
    return function Wrapper({ children }: { children: React.ReactNode }) {
      return <QueryClientProvider client={c}>{children}</QueryClientProvider>;
    };
  }
  const marked = (c: QC) =>
    c.getQueryState(VISIBILITY_KEYS.myShowcase)?.isInvalidated;

  it("the keys are the literals the write paths name", () => {
    expect(VISIBILITY_KEYS.settings).toEqual(["visibility"]);
    expect(VISIBILITY_KEYS.myShowcase).toEqual(["my-showcase"]);
    expect(VISIBILITY_KEYS.showcase("jo")).toEqual(["showcase", "jo"]);
  });

  it.each([
    ["markDerivedStale", (c: QC) => markDerivedStale(c)],
    ["markTrainingStale", (c: QC) => markTrainingStale(c, "w1")],
  ])(
    "training writes mark your preview without a refetch (%s)",
    async (_, write) => {
      const c = freshClient();
      let fetches = 0;
      const observer = new QueryObserver(c, {
        queryKey: VISIBILITY_KEYS.myShowcase,
        queryFn: async () => {
          fetches += 1;
          return ALL_THREE;
        },
      });
      const stop = observer.subscribe(() => {});
      await write(c);
      expect(marked(c)).toBe(true);
      await act(async () => {});
      expect(fetches).toBe(0);
      stop();
    },
  );

  it.each([
    ["archive", useArchiveBlock],
    ["copy", useDuplicateBlock],
  ])("a block %s marks your preview", async (_, hook) => {
    mockApi.request.mockResolvedValue({});
    const c = freshClient();
    const { result } = await renderHook(() => hook(), { wrapper: wrap(c) });
    await act(async () => {
      await result.current.mutateAsync({ id: "m1", key: "k1" });
    });
    expect(marked(c)).toBe(true);
  });

  it("a friendship or block write drops cached showcases and re-reads the one on screen", async () => {
    mockApi.request.mockResolvedValue({});
    const c = freshClient();
    c.setQueryData(VISIBILITY_KEYS.showcase("someone_else"), ALL_THREE);
    let fetches = 0;
    const observer = new QueryObserver(c, {
      queryKey: VISIBILITY_KEYS.showcase("jordan_lee"),
      queryFn: async () => {
        fetches += 1;
        return {};
      },
    });
    const stop = observer.subscribe(() => {});
    await waitFor(() => expect(fetches).toBe(1));
    const { result } = await renderHook(() => useRelationship(), {
      wrapper: wrap(c),
    });
    await act(async () => {
      await result.current.mutateAsync({ op: "end", username: "jordan_lee" });
    });
    expect(c.getQueryData(VISIBILITY_KEYS.showcase("someone_else"))).toBe(
      undefined,
    );
    await waitFor(() => expect(fetches).toBe(2));
    stop();
  });
});
