/**
 * Overload 2.0 B PR 6 — Friends and a person's profile on the iPhone (spec
 * §11, §15 "iPhone"; design §6.6–§6.10, §8, §10; `p3s-friends-*`,
 * `p3s-friend-*`, `p3s-states-*` frames 1–7).
 *
 * Friends filters on the device; Requests, Sent, Friends and Blocked
 * accounts use the shipped writes; Find people is its own screen with the
 * RD-B-59 hint. A person's profile draws every relationship state of design
 * §6.9 with exactly the shipped fields (RD-B-2), Between you from the
 * viewer's own inbox (RD-B-13), and the privacy line; not found is one state
 * with no Between you. Send a workout is enabled wherever it shows, whatever
 * `canSend` says, and the shipped refusal appears only after a confirmed
 * send (RD-B-42). The picker lists the lifter's own sources and opens the
 * shipped confirmation with `share-send?to=`. Every screen passes the iPhone
 * purchase-word scan.
 */
import {
  AccessibilityInfo,
  ActionSheetIOS,
  Alert,
  StyleSheet,
  type AlertButton,
} from "react-native";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react-native";
import { assertIphoneWords } from "@overload/shared/billing/iphone-words";
import { formatMonthDay, todayIso } from "@overload/shared/plan/calendar";
import type { PlanOverviewDto } from "@overload/shared/contracts/plan";
import type {
  InvitationsResponseDto,
  ProfileDto,
} from "@overload/shared/contracts/social";
import { ApiError } from "../src/api/errors";
import ShareSendRoute from "../src/app/share-send";
import { BlockedAccountsScreen } from "../src/social/BlockedAccountsScreen";
import { FindPeopleScreen } from "../src/social/FindPeopleScreen";
import { FriendsScreen } from "../src/social/FriendsScreen";
import { PersonScreen } from "../src/social/PersonScreen";
import { SendInOverloadScreen } from "../src/social/SendInOverloadScreen";
import { SendPickerScreen } from "../src/social/SendPickerScreen";
import { sendSourcesOf } from "../src/social/send-sources";
import { sendConfirmHref, sendToHref } from "../src/social/social-model";
import { meDto, Providers } from "./harness";
import {
  ACTIVE,
  ARCHIVED,
  DECEMBER,
  invitation,
  LIBRARY,
  MY_SOCIAL,
  NOVEMBER,
  paged,
} from "./fixtures/profile";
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
  setParams: jest.fn(),
};
let mockParams: Record<string, string> = {};
const mockFocus: (() => void)[] = [];
jest.mock("expo-router", () => ({
  Stack: {
    Screen: ({
      options,
    }: {
      options?: {
        title?: string;
        unstable_headerLeftItems?: (
          p: object,
        ) => { element?: React.ReactNode }[];
        unstable_headerRightItems?: (
          p: object,
        ) => { element?: React.ReactNode }[];
      };
    }) => {
      const { Text } =
        jest.requireActual<typeof import("react-native")>("react-native");
      return (
        <>
          {options?.title ? (
            <Text testID="screen-title">{options.title}</Text>
          ) : null}
          {options?.unstable_headerLeftItems?.({})[0]?.element}
          {options?.unstable_headerRightItems?.({})[0]?.element}
        </>
      );
    },
  },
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

type Call = { method?: string; body?: unknown };
type Answer = unknown;
function serve(routes: Record<string, Answer>) {
  mockApi.request.mockImplementation(async (p: string, opts: Call = {}) => {
    const key = `${opts.method ?? "GET"} ${p}`;
    // `GET /friends?*` answers every query of that path (the server's search).
    const wild = `${opts.method ?? "GET"} ${p.split("?")[0]}?*`;
    const r =
      routes[key] ??
      (p.includes("?") && routes[wild] !== undefined
        ? routes[wild] instanceof Error
          ? routes[wild]
          : (o: Call) => (routes[wild] as (o: Call, p: string) => unknown)(o, p)
        : undefined);
    if (r === undefined)
      throw new ApiError("not_found", "We couldn't find that person.", 404);
    if (r instanceof Error) throw r;
    return typeof r === "function" ? (r as (o: Call) => unknown)(opts) : r;
  });
}
const calls = () =>
  mockApi.request.mock.calls.map(
    ([p, o]) => `${(o as Call | undefined)?.method ?? "GET"} ${p as string}`,
  );

let sheet: {
  options: { options: string[]; destructiveButtonIndex?: number };
  pick: (i: number) => void;
} | null = null;
let alert: { title: string; body?: string; buttons: AlertButton[] } | null =
  null;
beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
  mockFocus.length = 0;
  mockFontScale = 1;
  sheet = null;
  alert = null;
  jest
    .spyOn(ActionSheetIOS, "showActionSheetWithOptions")
    .mockImplementation((options, pick) => {
      sheet = {
        options: options as {
          options: string[];
          destructiveButtonIndex?: number;
        },
        pick,
      };
    });
  jest.spyOn(Alert, "alert").mockImplementation((title, body, buttons) => {
    alert = {
      title: String(title),
      body: body ?? undefined,
      buttons: buttons ?? [],
    };
  });
});

function wordsClean() {
  expect(() => assertIphoneWords(renderedText())).not.toThrow();
}

// ---------------------------------------------------------------------------
// Fixtures

const TESS = {
  username: "tess_squats",
  displayName: "Tess Ng",
  relationship: "incoming" as const,
};
const BEN = {
  username: "ben_rows",
  displayName: null,
  relationship: "incoming" as const,
};
const NINA = {
  username: "nina_lifts",
  displayName: "Nina",
  relationship: "outgoing" as const,
};
const JORDAN = {
  username: "jordan_lee",
  displayName: "Jordan Lee",
  relationship: "friends" as const,
};
const PRIYA = {
  username: "priya_lifts",
  displayName: "Priya",
  relationship: "friends" as const,
};
const GONE = {
  username: "gone_guy",
  displayName: null,
  relationship: "blocked" as const,
};
const FRIENDS = {
  friends: [JORDAN, PRIYA],
  incoming: [TESS, BEN],
  outgoing: [NINA],
  blocked: [GONE],
};

/**
 * The server's paged Friends answer (GainPeak 2.0 E5b, RD-E-79) for a
 * request path: each list one page of 20, narrowed by `q` on the username
 * or display name (ignoring case and a leading "@"), as `listFriendsPage`.
 */
function friendsServer(lists: typeof FRIENDS, asked: string[] = []) {
  return (_o: Call, path: string) => {
    asked.push(path);
    const sp = new URL(`https://x${path}`).searchParams;
    const q = sp.get("q") ?? "";
    const needle = q.replace(/^@/, "").toLowerCase();
    const match = (p: { username: string; displayName: string | null }) =>
      needle === "" ||
      p.username.includes(needle) ||
      (p.displayName ?? "").toLowerCase().includes(needle);
    return {
      friends: paged(lists.friends.filter(match)),
      incoming: paged(lists.incoming.filter(match)),
      outgoing: paged(lists.outgoing.filter(match)),
      blockedCount: lists.blocked.length,
      q,
    };
  };
}

function profile(over: Partial<ProfileDto> = {}): ProfileDto {
  return {
    username: "jordan_lee",
    displayName: "Jordan Lee",
    relationship: "friends",
    bio: "Powerlifting, three days a week. Squat first, always.",
    canSend: true,
    ...over,
  };
}

/** Jordan's exchanges, plus someone else's that must never show. */
const BETWEEN: InvitationsResponseDto = {
  incoming: [
    invitation({ id: "in-pending", title: "Hypertrophy Base" }),
    invitation({
      id: "in-added",
      kind: "template",
      title: "Push Day",
      status: "accepted",
      createdAt: "2026-11-29T15:00:00.000Z",
      respondedAt: "2026-11-30T15:00:00.000Z",
    }),
    invitation({
      id: "in-declined",
      title: "Declined One",
      status: "declined",
    }),
    invitation({
      id: "in-other",
      title: "Priya's Plan",
      person: PRIYA,
    }),
  ],
  outgoing: [
    invitation({
      id: "out-pending",
      kind: "structure",
      title: "Upper B",
      createdAt: "2026-12-04T15:00:00.000Z",
    }),
  ],
};

const PLAN = {
  today: "2026-12-10",
  block: {
    summary: ACTIVE,
    position: { kind: "running", week: 4, scheduledDeloadWeek: false },
    deloadWeeks: [5],
    template: [
      {
        id: "s-upper",
        name: "Upper A",
        dayOfWeek: 0,
        exerciseCount: 6,
        archivedCount: 0,
      },
      null,
      {
        id: "s-lower",
        name: "Lower A",
        dayOfWeek: 2,
        exerciseCount: 5,
        archivedCount: 0,
      },
      {
        id: "s-empty",
        name: "Empty Day",
        dayOfWeek: 3,
        exerciseCount: 0,
        archivedCount: 0,
      },
      null,
      null,
      null,
    ],
    templateCardio: [null, null, null, null, null, null, null],
    unscheduled: [],
    week: {} as never,
  },
  otherBlocks: { drafts: 0, previous: 1 },
} as unknown as PlanOverviewDto;

async function renderPerson(
  answer: ProfileDto | Error,
  extra: Record<string, Answer> = {},
) {
  serve({
    [`GET /people/${answer instanceof Error ? "quiet_one" : answer.username}`]:
      answer,
    "GET /invitations": BETWEEN,
    ...extra,
  });
  const username = answer instanceof Error ? "quiet_one" : answer.username;
  await render(
    <Providers>
      <PersonScreen username={username} />
    </Providers>,
  );
}

// ---------------------------------------------------------------------------

describe("F1 Friends (design §6.6)", () => {
  const asked: string[] = [];
  async function renderFriends(lists = FRIENDS) {
    asked.length = 0;
    serve({
      "GET /friends?*": friendsServer(lists, asked),
      "GET /me/social": MY_SOCIAL,
      "POST /friends/tess_squats/accept": { person: { ...TESS } },
      "POST /friends/ben_rows/decline": { person: { ...BEN } },
      "DELETE /friends/nina_lifts": { person: { ...NINA } },
    });
    await render(
      <Providers>
        <FriendsScreen />
      </Providers>,
    );
    await screen.findByTestId("friends-list");
  }

  it("lists Requests, Sent, Friends and Blocked accounts with their counts", async () => {
    await renderFriends();
    expect(screen.getByText(/Requests · 2/i)).toBeTruthy();
    expect(screen.getByText(/^Sent$/i)).toBeTruthy();
    expect(screen.getByText(/Friends · 2/i)).toBeTruthy();
    // Names as typed, or @username (RD-B-21).
    expect(screen.getByText("Tess Ng")).toBeTruthy();
    // No display name: the row is named @ben_rows.
    expect(
      screen.getByRole("button", { name: "@ben_rows, @ben_rows" }),
    ).toBeTruthy();
    expect(screen.getByText("@nina_lifts · Requested")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Blocked accounts, 1" }),
    ).toBeTruthy();
    wordsClean();
  });

  it("searches on the server once typing rests, and says when nothing matches (E5b, RD-E-79)", async () => {
    await renderFriends();
    expect(asked).toEqual(["/friends?friendsPage=1&requestsPage=1&sentPage=1"]);
    await fireEvent.changeText(screen.getByLabelText("Search friends"), "@PR");
    await fireEvent.changeText(screen.getByLabelText("Search friends"), "@PRI");
    // Nothing is filtered on the device, and the server is asked once.
    expect(screen.getByText("Jordan Lee")).toBeTruthy();
    await waitFor(() => expect(screen.queryByText("Jordan Lee")).toBeNull());
    expect(asked.slice(1)).toEqual([
      // Trimmed, the leading @ dropped (the server's own rule).
      "/friends?friendsPage=1&requestsPage=1&sentPage=1&q=PRI",
    ]);
    expect(screen.getByText("Priya")).toBeTruthy();
    expect(screen.queryByText("Tess Ng")).toBeNull();
    // A list's count is the server's total for the search.
    expect(screen.getByText(/Friends · 1/i)).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText("Search friends"), "zz");
    expect(await screen.findByText('No friends match "zz".')).toBeTruthy();
    // The field and Blocked accounts stay while a search finds nobody.
    expect(screen.getByLabelText("Search friends")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Blocked accounts, 1" }),
    ).toBeTruthy();
  });

  it("a search is at most 64 characters, and a failed search keeps its box so it can be cleared (E5b review)", async () => {
    const asked: string[] = [];
    const lists = friendsServer(FRIENDS, asked);
    let failSearch = true;
    serve({
      "GET /friends?*": (o: Call, path: string) => {
        if (failSearch && path.includes("q="))
          throw new ApiError("validation_error", "x", 400, { q: "Too long." });
        return lists(o, path);
      },
      "GET /me/social": MY_SOCIAL,
    });
    await render(
      <Providers>
        <FriendsScreen />
      </Providers>,
    );
    await screen.findByTestId("friends-list");
    const box = () => screen.getByLabelText("Search friends");
    // The box itself stops at the server's limit.
    expect(box().props.maxLength).toBe(64);
    // Even if more arrives (a paste), only 64 characters are asked for.
    await fireEvent.changeText(box(), `  @${"a".repeat(70)}  `);
    expect(await screen.findByText("Couldn't load your friends.")).toBeTruthy();
    expect(asked).toEqual(["/friends?friendsPage=1&requestsPage=1&sentPage=1"]);
    const sent = mockApi.request.mock.calls
      .map(([p]) => p as string)
      .filter((p) => p.includes("q="));
    expect(sent.at(-1)).toBe(
      `/friends?friendsPage=1&requestsPage=1&sentPage=1&q=${"a".repeat(64)}`,
    );
    // The lists failed, not the search: the box is still there to change.
    expect(box().props.value).toBe(`  @${"a".repeat(70)}  `);
    failSearch = false;
    await fireEvent.changeText(box(), "");
    expect(await screen.findByText("Jordan Lee")).toBeTruthy();
    expect(screen.queryByText("Couldn't load your friends.")).toBeNull();
  });

  it("a long list pages: its pager reads the next page, and the page is in the route (E5b)", async () => {
    const many = Array.from({ length: 21 }, (_, i) => ({
      username: `friend_${String(i + 1).padStart(2, "0")}`,
      displayName: null,
      relationship: "friends" as const,
    }));
    const pageOf = (n: number) =>
      paged(n === 1 ? many.slice(0, 20) : many.slice(20), {
        page: n,
        total: 21,
        totalPages: 2,
      });
    serve({
      "GET /friends?friendsPage=1&requestsPage=1&sentPage=1": {
        friends: pageOf(1),
        incoming: paged([]),
        outgoing: paged([]),
        blockedCount: 0,
        q: "",
      },
      "GET /friends?friendsPage=2&requestsPage=1&sentPage=1": {
        friends: pageOf(2),
        incoming: paged([]),
        outgoing: paged([]),
        blockedCount: 0,
        q: "",
      },
      "GET /me/social": MY_SOCIAL,
    });
    await render(
      <Providers>
        <FriendsScreen />
      </Providers>,
    );
    expect(await screen.findByText(/Friends · 21/i)).toBeTruthy();
    expect(screen.queryByTestId("requests-pager")).toBeNull();
    await fireEvent.press(screen.getByTestId("friends-pager-next"));
    expect(
      await screen.findByRole("button", { name: /^@friend_21/ }),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^@friend_01/ })).toBeNull();
    expect(mockRouter.setParams).toHaveBeenLastCalledWith({
      friendsPage: "2",
    });
  });

  it("Accept, × and Cancel are the shipped writes, by username", async () => {
    await renderFriends();
    await fireEvent.press(
      screen.getByRole("button", { name: "Accept Tess Ng" }),
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "Decline @ben_rows" }),
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "Cancel request to Nina" }),
    );
    expect(calls()).toEqual(
      expect.arrayContaining([
        "POST /friends/tess_squats/accept",
        "POST /friends/ben_rows/decline",
        "DELETE /friends/nina_lifts",
      ]),
    );
    // Decline and Cancel ask nothing (shipped).
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it("rows open the profile; + opens Find people; Blocked accounts opens its screen", async () => {
    await renderFriends();
    await fireEvent.press(
      screen.getByRole("button", { name: "Jordan Lee, @jordan_lee" }),
    );
    expect(mockRouter.push).toHaveBeenLastCalledWith("/more/person/jordan_lee");
    await fireEvent.press(screen.getByRole("button", { name: "Find people" }));
    expect(mockRouter.push).toHaveBeenLastCalledWith("/more/people");
    await fireEvent.press(
      screen.getByRole("button", { name: "Blocked accounts, 1" }),
    );
    expect(mockRouter.push).toHaveBeenLastCalledWith("/more/blocked");
  });

  it("with nobody: the empty state, and a note when you're hidden from search", async () => {
    await renderFriends({
      friends: [],
      incoming: [],
      outgoing: [],
      blocked: [],
    });
    expect(screen.getByText("No friends yet")).toBeTruthy();
    expect(screen.queryByLabelText("Search friends")).toBeNull();
    expect(
      await screen.findByText("People can't find you by username right now."),
    ).toBeTruthy();
    await fireEvent.press(
      screen.getByRole("button", { name: "Change in Profile & privacy" }),
    );
    expect(mockRouter.push).toHaveBeenLastCalledWith("/more/profile-social");
    wordsClean();
  });

  it("a failed read is its own line with Retry, never an empty list", async () => {
    serve({ "GET /friends?*": new ApiError("network", "offline") });
    await render(
      <Providers>
        <FriendsScreen />
      </Providers>,
    );
    expect(await screen.findByText("Couldn't load your friends.")).toBeTruthy();
    expect(screen.queryByText("No friends yet")).toBeNull();
  });
});

describe("Blocked accounts (RD-B-120)", () => {
  it("lists your blocks, each with Unblock (the shipped write)", async () => {
    // GainPeak 2.0 E5b (RD-E-79): `GET /blocks?page=`, 20 a page.
    serve({
      "GET /blocks?page=1": paged([GONE]),
      "DELETE /blocks/gone_guy": { person: { ...GONE, relationship: "none" } },
    });
    await render(
      <Providers>
        <BlockedAccountsScreen />
      </Providers>,
    );
    expect(
      await screen.findByRole("button", { name: "Unblock @gone_guy" }),
    ).toBeTruthy();
    await fireEvent.press(
      screen.getByRole("button", { name: "Unblock @gone_guy" }),
    );
    expect(calls()).toContain("DELETE /blocks/gone_guy");
    wordsClean();
  });
});

describe("F2 Find people (design §6.7)", () => {
  it("its own screen: the RD-B-59 hint, tags and Add, the shipped rules", async () => {
    let asked = false;
    serve({
      "GET /me/social": { ...MY_SOCIAL, discoverable: true },
      // The server's answer: Jorge becomes Requested once asked.
      "GET /people?q=jor": () => ({
        results: [
          JORDAN,
          {
            username: "jorge_lifts",
            displayName: "Jorge",
            relationship: asked ? "outgoing" : "none",
          },
        ],
      }),
      "POST /friends": ({ body }: Call) => {
        asked = true;
        expect(body).toEqual({ username: "jorge_lifts" });
        return {
          person: {
            username: "jorge_lifts",
            displayName: "Jorge",
            relationship: "outgoing",
          },
        };
      },
    });
    await render(
      <Providers>
        <FindPeopleScreen />
      </Providers>,
    );
    const hint =
      "Only people who turned on search appear here. Type 3 or more characters of a username.";
    // Shown under the field, and spoken once as the field's hint.
    expect(
      screen.getByText(hint, { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(screen.getByLabelText("Find people").props.accessibilityHint).toBe(
      hint,
    );
    await fireEvent.changeText(screen.getByLabelText("Find people"), "jo");
    expect(calls().filter((c) => c.startsWith("GET /people"))).toEqual([]);
    await fireEvent.changeText(screen.getByLabelText("Find people"), "jor");
    expect(await screen.findByText("Jorge")).toBeTruthy();
    expect(screen.getByText("Friends")).toBeTruthy();
    await fireEvent.press(
      screen.getByRole("button", { name: "Add Jorge as a friend" }),
    );
    expect(await screen.findByText("Requested")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Add Jorge as a friend" }),
    ).toBeNull();
    wordsClean();
  });

  it("without a username, says to choose one and links Account details", async () => {
    serve({ "GET /me/social": MY_SOCIAL });
    await render(
      <Providers
        me={meDto({
          profile: {
            firstName: "Sam",
            lastName: "Ortiz",
            username: "",
            timeZone: "America/Chicago",
          },
        })}
      >
        <FindPeopleScreen />
      </Providers>,
    );
    expect(
      screen.getByText("Choose a username so friends can find you."),
    ).toBeTruthy();
    await fireEvent.press(
      screen.getByRole("button", { name: "Account details" }),
    );
    expect(mockRouter.push).toHaveBeenLastCalledWith("/more/profile");
  });
});

describe("P1 a person's profile (design §6.8, §6.9)", () => {
  it("a friend: exactly the shipped fields, Friends ▾, Send primary, Between you, the privacy line", async () => {
    await renderPerson(profile());
    expect(await screen.findByTestId("person-name")).toHaveTextContent(
      "Jordan Lee",
    );
    expect(screen.getByTestId("screen-title")).toHaveTextContent("@jordan_lee");
    expect(screen.getByText("@jordan_lee · Friends")).toBeTruthy();
    expect(
      screen.getByText("Powerlifting, three days a week. Squat first, always."),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Friends" })).toBeTruthy();
    const send = screen.getByRole("button", { name: "Send a workout" });
    expect(send.props.accessibilityState?.disabled).toBe(false);
    // Between you: Jordan's pending and accepted, and my send; never the
    // declined one, never another person's (RD-B-13).
    await screen.findAllByTestId("between-you-row");
    const between = screen.getByTestId("between-you");
    const text = within(between);
    expect(
      text.getByText("Training block from Jordan Lee · waiting for you"),
    ).toBeTruthy();
    // "Nov 30" in the fixtures' year, "Nov 30, 2026" once the viewer's today
    // is in a later year (the screen's own rule, in the profile's zone).
    const today = todayIso("America/Chicago");
    expect(
      text.getByText(
        `Workout from Jordan Lee · added ${formatMonthDay("2026-11-30", today)}`,
      ),
    ).toBeTruthy();
    expect(
      text.getByText(
        `You sent the workout structure · ${formatMonthDay("2026-12-04", today)} · waiting`,
      ),
    ).toBeTruthy();
    expect(text.queryByText("Declined One")).toBeNull();
    expect(text.queryByText("Priya's Plan")).toBeNull();
    await fireEvent.press(
      text.getByRole("button", { name: "Open Hypertrophy Base" }),
    );
    expect(mockRouter.push).toHaveBeenLastCalledWith("/invitation/in-pending");
    await fireEvent.press(text.getByRole("button", { name: "All in Shared" }));
    expect(mockRouter.push).toHaveBeenLastCalledWith("/more/shared-with-me");
    expect(
      screen.getByText("Jordan Lee's training stays private.", {
        exact: false,
      }),
    ).toBeTruthy();
    await fireEvent.press(send);
    expect(mockRouter.push).toHaveBeenLastCalledWith(sendToHref("jordan_lee"));
    wordsClean();
  });

  it("their request: Accept and Decline replace both, the RD-B-14 note, no Send", async () => {
    await renderPerson(
      profile({
        username: "tess_squats",
        displayName: "Tess Ng",
        relationship: "incoming",
        bio: "Squats, mostly.",
      }),
      {
        "POST /friends/tess_squats/accept": {
          person: { ...TESS, relationship: "friends" },
        },
      },
    );
    expect(
      await screen.findByText("@tess_squats · Wants to be friends"),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "Tess Ng wants to be friends. Friends see only what you choose to show them.",
      ),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Send a workout" })).toBeNull();
    expect(screen.queryByText(/isn't in search/)).toBeNull();
    expect(await screen.findByTestId("between-you")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Accept" }));
    expect(calls()).toContain("POST /friends/tess_squats/accept");
    wordsClean();
  });

  it("your request: Requested ▾, Send secondary and enabled, no preference note", async () => {
    await renderPerson(
      profile({
        username: "nina_lifts",
        displayName: "Nina",
        relationship: "outgoing",
        bio: null,
        canSend: false,
      }),
      { "DELETE /friends/nina_lifts": { person: NINA } },
    );
    expect(await screen.findByText("@nina_lifts · Requested")).toBeTruthy();
    const send = screen.getByRole("button", { name: "Send a workout" });
    expect(send.props.accessibilityState?.disabled).toBe(false);
    expect(screen.queryByText(/accepts workouts/)).toBeNull();
    expect(screen.queryByText(/isn't accepting/)).toBeNull();
    expect(screen.getByTestId("privacy-note")).toBeTruthy();
    // Requested ▾: Cancel request (asks nothing) and Block.
    await fireEvent.press(screen.getByRole("button", { name: "Requested" }));
    expect(sheet?.options.options).toEqual([
      "Cancel request",
      "Block @nina_lifts",
      "Cancel",
    ]);
    await fireEvent(screen.getByTestId("relationship-control"), "layout");
    await act(async () => sheet?.pick(0));
    await screen.findByTestId("relationship-control");
    expect(calls()).toContain("DELETE /friends/nina_lifts");
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it("no relationship: Add friend, Send secondary and enabled", async () => {
    await renderPerson(
      profile({
        username: "jorge_lifts",
        displayName: null,
        relationship: "none",
        bio: null,
      }),
    );
    expect(await screen.findByTestId("person-name")).toHaveTextContent(
      "@jorge_lifts",
    );
    expect(screen.getByRole("button", { name: "Add friend" })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Send a workout" }).props
        .accessibilityState?.disabled,
    ).toBe(false);
    expect(
      await screen.findByText("Nothing shared between you yet."),
    ).toBeTruthy();
  });

  it("you blocked them: Unblock, the blocked note, no Send and no Between you", async () => {
    await renderPerson(
      profile({
        username: "ben_rows",
        displayName: "Ben",
        relationship: "blocked",
        bio: null,
      }),
    );
    expect(
      await screen.findByText("You blocked this account.", { exact: false }),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "Ben can't find you, see your profile or send you anything. Ben isn't told.",
        { exact: false },
      ),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Unblock" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Send a workout" })).toBeNull();
    expect(screen.queryByTestId("between-you")).toBeNull();
    expect(screen.queryByTestId("privacy-note")).toBeNull();
    expect(calls()).not.toContain("GET /invitations");
  });

  it("not found is one state for every reason: no Between you, no menu, Search again", async () => {
    await renderPerson(
      new ApiError("not_found", "We couldn't find that person.", 404),
    );
    expect(
      await screen.findByText("We couldn't find that person."),
    ).toBeTruthy();
    expect(screen.getByText("Check the username and try again.")).toBeTruthy();
    expect(screen.getByTestId("screen-title")).toHaveTextContent("Profile");
    expect(screen.queryByTestId("between-you")).toBeNull();
    expect(screen.queryByRole("button", { name: "More actions" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Send a workout" })).toBeNull();
    expect(calls()).not.toContain("GET /invitations");
    await fireEvent.press(screen.getByRole("button", { name: "Search again" }));
    expect(mockRouter.push).toHaveBeenLastCalledWith("/more/people");
    // A malformed username reads exactly the same and asks nothing.
    mockApi.request.mockClear();
    await render(
      <Providers>
        <PersonScreen username="" />
      </Providers>,
    );
    expect(screen.getByText("We couldn't find that person.")).toBeTruthy();
    expect(mockApi.request).not.toHaveBeenCalled();
    wordsClean();
  });

  it("canSend never changes what is drawn (RD-B-42)", async () => {
    await renderPerson(profile({ canSend: true }));
    await screen.findAllByTestId("between-you-row");
    const allowed = renderedText();
    await renderPerson(profile({ canSend: false }));
    await screen.findAllByTestId("between-you-row");
    expect(renderedText()).toBe(allowed);
  });

  it("Friends ▾ → Remove friend confirms in the shipped words; Cancel returns focus to the menu", async () => {
    const focus = jest
      .spyOn(AccessibilityInfo, "sendAccessibilityEvent")
      .mockImplementation(() => {});
    await renderPerson(profile(), {
      "DELETE /friends/jordan_lee": {
        person: { ...JORDAN, relationship: "none" },
      },
    });
    await fireEvent.press(
      await screen.findByRole("button", { name: "Friends" }),
    );
    expect(sheet?.options.options).toEqual([
      "Remove friend",
      "Block @jordan_lee",
      "Cancel",
    ]);
    expect(sheet?.options.destructiveButtonIndex).toBe(1);
    await act(async () => sheet?.pick(0));
    expect(alert?.title).toBe("Remove @jordan_lee as a friend?");
    expect(alert?.body).toBe(
      "You can still share by username if their settings allow it.",
    );
    // Cancel: nothing is sent, and VoiceOver goes back to Friends ▾.
    await act(async () =>
      alert?.buttons.find((b) => b.style === "cancel")?.onPress?.(),
    );
    expect(calls()).not.toContain("DELETE /friends/jordan_lee");
    expect(focus).toHaveBeenCalledWith(expect.anything(), "focus");
    // Confirm: the shipped write.
    await fireEvent.press(screen.getByRole("button", { name: "Friends" }));
    await act(async () => sheet?.pick(0));
    await act(async () =>
      alert?.buttons.find((b) => b.style === "destructive")?.onPress?.(),
    );
    await screen.findByTestId("relationship-control");
    expect(calls()).toContain("DELETE /friends/jordan_lee");
  });

  it("··· → Block confirms in the shipped words and blocks by username", async () => {
    await renderPerson(profile({ relationship: "none" }), {
      "POST /blocks": ({ body }: Call) => {
        expect(body).toEqual({ username: "jordan_lee" });
        return { person: { ...JORDAN, relationship: "blocked" } };
      },
    });
    await fireEvent.press(
      await screen.findByRole("button", { name: "More actions" }),
    );
    // Launch readiness (GAIN-377): Report follows Block.
    expect(sheet?.options.options).toEqual([
      "Block @jordan_lee",
      "Report @jordan_lee",
      "Cancel",
    ]);
    await act(async () => sheet?.pick(0));
    expect(alert?.title).toBe("Block @jordan_lee?");
    expect(alert?.body).toBe(
      "This ends your friendship and any requests, withdraws workouts waiting between you, and hides you from each other.",
    );
    await act(async () =>
      alert?.buttons.find((b) => b.style === "destructive")?.onPress?.(),
    );
    await screen.findByTestId("relationship-control");
    expect(calls()).toContain("POST /blocks");
  });

  it("a write the server refuses shows its words in the banner", async () => {
    await renderPerson(profile({ relationship: "none" }), {
      "POST /friends": new ApiError(
        "conflict",
        "You have 50 friend requests waiting. Cancel one to send another.",
        409,
      ),
    });
    await fireEvent.press(
      await screen.findByRole("button", { name: "Add friend" }),
    );
    expect(
      await screen.findByText(
        "You have 50 friend requests waiting. Cancel one to send another.",
      ),
    ).toBeTruthy();
  });

  it("yourself opens You", async () => {
    await renderPerson(
      profile({ username: "sam_lifts", relationship: "self" }),
    );
    await screen.findByTestId("person-loading");
    expect(mockRouter.dismissTo).toHaveBeenCalledWith("/more");
  });

  it("a failed read (not not-found) is its own line with Retry", async () => {
    serve({ "GET /people/jordan_lee": new ApiError("network", "offline") });
    await render(
      <Providers>
        <PersonScreen username="jordan_lee" />
      </Providers>,
    );
    expect(await screen.findByText("Couldn't load this profile.")).toBeTruthy();
    expect(screen.queryByText("We couldn't find that person.")).toBeNull();
  });
});

describe("S1 Send a workout (design §6.10)", () => {
  async function renderPicker(extra: Record<string, Answer> = {}) {
    serve({
      "GET /people/jordan_lee": profile({ canSend: false }),
      "GET /plan": PLAN,
      "GET /mesocycles": {
        ...LIBRARY,
        drafts: [
          {
            ...ARCHIVED,
            id: "m-3",
            name: "Peaking Block",
            status: "draft",
            startDate: null,
            endDate: null,
            lengthWeeks: 4,
          },
        ],
      },
      "GET /history/calendar": DECEMBER,
      "GET /history/calendar?month=2026-11": NOVEMBER,
      ...extra,
    });
    await render(
      <Providers>
        <SendPickerScreen username="jordan_lee" />
      </Providers>,
    );
  }

  it("lists your own sources in three sections, whatever canSend says", async () => {
    await renderPicker();
    expect(await screen.findByTestId("send-section-thisBlock")).toBeTruthy();
    expect(screen.getByTestId("screen-title")).toHaveTextContent(
      "Send to Jordan Lee",
    );
    const thisBlock = within(screen.getByTestId("send-section-thisBlock"));
    expect(thisBlock.getByText("Upper A")).toBeTruthy();
    expect(thisBlock.getByText("6 exercises")).toBeTruthy();
    expect(thisBlock.getByText("Lower A")).toBeTruthy();
    // A session with no exercises can't be sent (RD-B-60).
    expect(thisBlock.queryByText("Empty Day")).toBeNull();
    const recent = within(screen.getByTestId("send-section-recent"));
    // Finished only, newest first, across this and last month.
    const titles = recent
      .getAllByRole("button")
      .map((b) => b.props.accessibilityLabel as string);
    expect(titles).toEqual([
      "Lower A, Fri, Dec 4",
      "Upper A, Thu, Dec 3",
      "Wing-It, Sat, Nov 21",
    ]);
    const blocks = within(screen.getByTestId("send-section-blocks"));
    expect(blocks.getByText("Strength Block 2")).toBeTruthy();
    expect(blocks.getByText("Peaking Block")).toBeTruthy();
    expect(blocks.getByText("4 weeks · not started")).toBeTruthy();
    expect(blocks.getByText("Strength Block 1")).toBeTruthy();
    expect(screen.queryByText(/isn't accepting/)).toBeNull();
    // Only the lifter's own reads and the person's profile are asked for.
    expect(new Set(calls())).toEqual(
      new Set([
        "GET /people/jordan_lee",
        "GET /plan",
        "GET /mesocycles",
        "GET /history/calendar",
        "GET /history/calendar?month=2026-11",
      ]),
    );
    wordsClean();
  });

  it("choosing a source opens the shipped confirmation on this person; focus comes back to the row", async () => {
    const focus = jest
      .spyOn(AccessibilityInfo, "sendAccessibilityEvent")
      .mockImplementation(() => {});
    await renderPicker();
    await fireEvent.press(
      await screen.findByRole("button", {
        name: "Strength Block 2, Week 4 of 6 · Upper/lower · 4 sessions",
      }),
    );
    expect(mockRouter.push).toHaveBeenLastCalledWith(
      sendConfirmHref("block", "m-2", "Strength Block 2", "jordan_lee"),
    );
    expect(mockRouter.push).toHaveBeenLastCalledWith(
      "/share-send?kind=block&id=m-2&title=Strength%20Block%202&to=jordan_lee",
    );
    // Back on the sheet: VoiceOver lands on the row it left from.
    await act(async () => mockFocus.forEach((cb) => cb()));
    expect(focus).toHaveBeenCalledWith(expect.anything(), "focus");
  });

  it("with nothing to send, one line", async () => {
    await renderPicker({
      "GET /plan": { ...PLAN, block: null },
      "GET /mesocycles": {
        today: "2026-12-10",
        active: null,
        drafts: [],
        archived: [],
      },
      "GET /history/calendar": { ...DECEMBER, days: [], prevMonth: null },
    });
    expect(
      await screen.findByText("You have nothing to send yet."),
    ).toBeTruthy();
  });

  it("a failed read is its own line with Retry, never an empty list", async () => {
    await renderPicker({ "GET /plan": new ApiError("network", "offline") });
    expect(
      await screen.findByText("Couldn't load what you can send."),
    ).toBeTruthy();
    expect(screen.queryByText("You have nothing to send yet.")).toBeNull();
  });

  it("someone who can't be found gets the one not-found state", async () => {
    await renderPicker({
      "GET /people/jordan_lee": new ApiError(
        "not_found",
        "We couldn't find that person.",
        404,
      ),
    });
    expect(
      await screen.findByText("We couldn't find that person."),
    ).toBeTruthy();
    expect(screen.queryByTestId("send-section-thisBlock")).toBeNull();
  });
});

describe("share-send?to= (spec §11.1)", () => {
  it("opens straight on the confirmation, sends by username, and Done returns to the profile", async () => {
    mockParams = {
      kind: "block",
      id: "m-2",
      title: "Strength Block 2",
      to: "jordan_lee",
    };
    serve({
      "GET /people/jordan_lee": profile(),
      "POST /invitations": ({ body }: Call) => {
        expect(body).toEqual({
          username: "jordan_lee",
          kind: "block",
          sourceId: "m-2",
        });
        return { refreshed: false, invitation: { id: "i1" } };
      },
    });
    await render(
      <Providers>
        <ShareSendRoute />
      </Providers>,
    );
    expect(await screen.findByText("Jordan Lee (@jordan_lee)")).toBeTruthy();
    expect(
      screen.getByText(
        "Jordan Lee gets Strength Block 2 under Shared with me and decides whether to add it.",
      ),
    ).toBeTruthy();
    // No friend list or search: the person is already chosen.
    expect(calls()).not.toContain("GET /friends");
    expect(screen.queryByText("Choose someone else")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("Sent to @jordan_lee.")).toBeTruthy();
    await fireEvent.press(screen.getAllByRole("button", { name: "Done" })[0]);
    expect(mockRouter.dismissTo).toHaveBeenCalledWith(
      "/more/person/jordan_lee",
    );
    wordsClean();
  });

  it("the shipped refusal appears only after a confirmed send", async () => {
    serve({
      "GET /people/jordan_lee": profile({ canSend: false }),
      "POST /invitations": new ApiError(
        "conflict",
        "That person isn't accepting workouts from you.",
        409,
      ),
    });
    await render(
      <Providers>
        <SendInOverloadScreen
          kind="template"
          id="s-upper"
          title="Upper A"
          to="jordan_lee"
        />
      </Providers>,
    );
    await screen.findByText("Jordan Lee (@jordan_lee)");
    expect(screen.queryByText(/isn't accepting/)).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Send" }));
    expect(
      await screen.findByText("That person isn't accepting workouts from you."),
    ).toBeTruthy();
    // The confirmation stays, so the lifter can cancel.
    expect(screen.getByRole("button", { name: "Cancel" })).toBeTruthy();
  });

  it("without to, Send in Overload is unchanged: friends first, then pick someone", async () => {
    mockParams = { kind: "template", id: "s1", title: "Upper A" };
    serve({
      "GET /friends": { ...FRIENDS, incoming: [], outgoing: [] },
    });
    await render(
      <Providers>
        <ShareSendRoute />
      </Providers>,
    );
    await fireEvent.press(await screen.findByText("Jordan Lee"));
    expect(screen.getByText("Choose someone else")).toBeTruthy();
    expect(calls()).not.toContain("GET /people/jordan_lee");
  });
});

describe("review fixes (PR 6)", () => {
  /** Run every focus callback registered so far (the screen regains focus). */
  async function refocus() {
    await act(async () => mockFocus.forEach((cb) => cb()));
  }
  function focusSpy() {
    return jest
      .spyOn(AccessibilityInfo, "sendAccessibilityEvent")
      .mockImplementation(() => {});
  }

  it("Find people: Add, then cancel on the profile, then back — the row shows Add again", async () => {
    let jorge: "none" | "outgoing" = "none";
    const person = () => ({
      username: "jorge_lifts",
      displayName: "Jorge",
      relationship: jorge,
    });
    serve({
      "GET /me/social": { ...MY_SOCIAL, discoverable: true },
      "GET /people?q=jor": () => ({ results: [person()] }),
      "GET /people/jorge_lifts": () => ({
        ...person(),
        bio: null,
        canSend: true,
      }),
      "POST /friends": () => {
        jorge = "outgoing";
        return { person: person() };
      },
      "DELETE /friends/jorge_lifts": () => {
        jorge = "none";
        return { person: person() };
      },
    });
    await render(
      <Providers>
        <FindPeopleScreen />
        <PersonScreen username="jorge_lifts" />
      </Providers>,
    );
    await fireEvent.changeText(screen.getByLabelText("Find people"), "jor");
    await fireEvent.press(
      await screen.findByRole("button", { name: "Add Jorge as a friend" }),
    );
    // The row shows the answer, and the profile follows.
    const row = () => within(screen.getByTestId("result-jorge_lifts"));
    expect(await row().findByText("Requested")).toBeTruthy();
    await fireEvent.press(
      await screen.findByRole("button", { name: "Requested" }),
    );
    await act(async () => sheet?.pick(0));
    expect(calls()).toContain("DELETE /friends/jorge_lifts");
    // Back on Find people: the refetched results win over the earlier Add.
    expect(
      await screen.findByRole("button", { name: "Add Jorge as a friend" }),
    ).toBeTruthy();
    expect(row().queryByText("Requested")).toBeNull();
  });

  it("focus returns to Send a workout when the send sheet closes", async () => {
    const focus = focusSpy();
    await renderPerson(profile());
    const send = await screen.findByRole("button", { name: "Send a workout" });
    // Opening the profile focuses nothing.
    await refocus();
    expect(focus).not.toHaveBeenCalled();
    await fireEvent.press(send);
    expect(mockRouter.push).toHaveBeenLastCalledWith(sendToHref("jordan_lee"));
    await refocus();
    expect(focus).toHaveBeenCalledTimes(1);
    expect(focus).toHaveBeenCalledWith(expect.anything(), "focus");
    // Only once: a later return to the profile doesn't steal focus.
    await refocus();
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it("at accessibility text sizes, the menu button and Unblock take no flex share", async () => {
    mockFontScale = 1.5;
    const flexOf = (id: string) =>
      StyleSheet.flatten(screen.getByTestId(id).props.style).flex;
    await renderPerson(profile());
    await screen.findByTestId("relationship-menu");
    expect(
      StyleSheet.flatten(screen.getByTestId("relationship-control").props.style)
        .flexDirection,
    ).toBe("column");
    expect(flexOf("relationship-menu")).toBeUndefined();
    expect(flexOf("send-a-workout")).toBeUndefined();
    await renderPerson(
      profile({ relationship: "blocked", username: "ben_rows" }),
    );
    await screen.findByTestId("unblock");
    expect(flexOf("unblock")).toBeUndefined();
    // At default sizes they share the row.
    mockFontScale = 1;
    await renderPerson(profile());
    await screen.findByTestId("relationship-menu");
    expect(flexOf("relationship-menu")).toBe(1);
  });

  it("pull to refresh re-reads the profile and Between you", async () => {
    await renderPerson(profile());
    await screen.findAllByTestId("between-you-row");
    const before = calls().filter((c) => c === "GET /invitations").length;
    const scroll = screen.getByTestId("person-scroll");
    await act(async () => scroll.props.refreshControl.props.onRefresh());
    expect(calls().filter((c) => c === "GET /people/jordan_lee").length).toBe(
      2,
    );
    expect(calls().filter((c) => c === "GET /invitations").length).toBe(
      before + 1,
    );
  });

  it("a write shows its spinner, holds the ··· menu, then focuses the control that replaced it", async () => {
    const focus = focusSpy();
    let resolve: (v: unknown) => void = () => {};
    let tess: "incoming" | "friends" = "incoming";
    serve({
      "GET /people/tess_squats": () =>
        profile({
          username: "tess_squats",
          displayName: "Tess Ng",
          relationship: tess,
          bio: null,
        }),
      "GET /invitations": BETWEEN,
      "POST /friends/tess_squats/accept": () =>
        new Promise((r) => {
          resolve = r;
        }),
    });
    await render(
      <Providers>
        <PersonScreen username="tess_squats" />
      </Providers>,
    );
    await fireEvent.press(
      await screen.findByRole("button", { name: "Accept" }),
    );
    // Accept spins; Decline and ··· wait. TanStack Query notifies observers
    // on a setTimeout(0), so the pending state lands after the press
    // resolves: wait for it rather than reading it at once.
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Accept" }).props.accessibilityState,
      ).toEqual(expect.objectContaining({ busy: true })),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Decline" }).props.accessibilityState
          ?.disabled,
      ).toBe(true),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "More actions" }).props
          .accessibilityState?.disabled,
      ).toBe(true),
    );
    await fireEvent.press(screen.getByRole("button", { name: "More actions" }));
    expect(sheet).toBeNull();
    tess = "friends";
    await act(async () =>
      resolve({ person: { ...TESS, relationship: "friends" } }),
    );
    // Friends ▾ replaced Accept, and VoiceOver lands on it.
    expect(await screen.findByRole("button", { name: "Friends" })).toBeTruthy();
    expect(focus).toHaveBeenCalledWith(expect.anything(), "focus");
  });

  it("in the send sheet, not found's Search again closes the sheet", async () => {
    serve({
      "GET /people/jordan_lee": new ApiError(
        "not_found",
        "We couldn't find that person.",
        404,
      ),
      "GET /plan": PLAN,
      "GET /mesocycles": LIBRARY,
      "GET /history/calendar": DECEMBER,
      "GET /history/calendar?month=2026-11": NOVEMBER,
    });
    await render(
      <Providers>
        <SendPickerScreen username="jordan_lee" />
      </Providers>,
    );
    await fireEvent.press(
      await screen.findByRole("button", { name: "Search again" }),
    );
    expect(mockRouter.back).toHaveBeenCalled();
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it("the send sources follow the web's list item for item (Monday → Sunday, then unscheduled)", () => {
    const sources = sendSourcesOf({
      plan: {
        ...PLAN,
        block: {
          ...PLAN.block!,
          unscheduled: [
            {
              id: "s-extra",
              name: "Arms",
              dayOfWeek: null,
              exerciseCount: 3,
              archivedCount: 0,
            },
          ],
        },
      } as PlanOverviewDto,
      months: [DECEMBER, NOVEMBER],
      library: LIBRARY,
    });
    expect(sources.thisBlock.map((i) => i.title)).toEqual([
      "Upper A",
      "Lower A",
      "Arms",
    ]);
  });
});
