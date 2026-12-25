/**
 * Pitch 27B on the iPhone (design §4; run prompt §16 cases 21, 22, 26): Copy
 * link copies the URL only and says so; Send in Overload picks a person,
 * confirms who, and sends; a profile offers exactly its relationship's
 * actions and a hidden person reads as not found; an invitation for a whole
 * block is added as a draft with one Idempotency-Key; More shows counts; and
 * every new screen's buttons are the shared Button (no raw colors).
 */
import fs from "node:fs";
import path from "node:path";
import { AccessibilityInfo } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { HELP_CONTEXTS } from "@overload/shared/help/contextual";
import { ApiError } from "../src/api/errors";
import { ShareWorkoutScreen } from "../src/sharing/ShareWorkoutScreen";
import { SendInOverloadScreen } from "../src/social/SendInOverloadScreen";
import { PersonScreen } from "../src/social/PersonScreen";
import { InvitationScreen } from "../src/social/InvitationScreen";
import { InvitationsScreen } from "../src/social/InvitationsScreen";
import { MyProfileScreen } from "../src/social/MyProfileScreen";
import { Providers } from "./harness";

const mockApi = { request: jest.fn() };
jest.mock("../src/api/ApiProvider", () => ({ useApi: () => mockApi }));
const mockCopy = jest.fn((_: string) => true);
jest.mock("../src/sharing/clipboard", () => ({
  copyText: (s: string) => mockCopy(s),
}));
const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
jest.mock("expo-router", () => ({
  Stack: {
    Screen: ({
      options,
    }: {
      options?: {
        unstable_headerLeftItems?: (
          p: object,
        ) => { element?: React.ReactNode }[];
        unstable_headerRightItems?: (
          p: object,
        ) => { element?: React.ReactNode }[];
      };
    }) => (
      <>
        {options?.unstable_headerLeftItems?.({})[0]?.element}
        {options?.unstable_headerRightItems?.({})[0]?.element}
      </>
    ),
  },
  get router() {
    return mockRouter;
  },
  useLocalSearchParams: () => ({}),
  useFocusEffect: () => {},
}));

type Call = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
};
function serve(routes: Record<string, unknown>) {
  mockApi.request.mockImplementation(async (p: string, opts: Call = {}) => {
    const key = `${opts.method ?? "GET"} ${p}`;
    const r = routes[key];
    if (r === undefined)
      throw new ApiError("not_found", "We couldn't find that person.", 404);
    if (r instanceof Error) throw r;
    return typeof r === "function" ? (r as (o: Call) => unknown)(opts) : r;
  });
}
beforeEach(() => {
  jest.clearAllMocks();
  mockCopy.mockReturnValue(true);
});

const CODE = "7K3QMZ8DXW2P4RTB9HJC";
const share = {
  id: "s1",
  kind: "template" as const,
  title: "Upper A",
  code: CODE,
  url: `https://staging.example.app/share/${CODE}`,
  exerciseCount: 2,
  expiresAt: "2026-12-28T00:00:00.000Z",
  createdAt: "2026-11-28T00:00:00.000Z",
};
const sam = {
  username: "sam_lifts",
  displayName: "Sam",
  relationship: "friends" as const,
};

describe("N9 share screen: three actions", () => {
  it("Copy link copies only the URL and announces it (case 21)", async () => {
    const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
    serve({ "POST /shares": { share } });
    await render(
      <Providers>
        <ShareWorkoutScreen kind="template" id="sess1" />
      </Providers>,
    );
    await fireEvent.press(await screen.findByText("Copy link"));
    expect(mockCopy).toHaveBeenCalledWith(share.url);
    expect(announce).toHaveBeenCalledWith("Link copied");
    expect(screen.getByText("Link copied")).toBeTruthy();
  });

  it("Send in Overload opens the recipient picker for this workout", async () => {
    serve({ "POST /shares": { share } });
    await render(
      <Providers>
        <ShareWorkoutScreen kind="template" id="sess1" />
      </Providers>,
    );
    await fireEvent.press(await screen.findByText("Send in GainPeak"));
    expect(mockRouter.push).toHaveBeenCalledWith(
      "/share-send?kind=template&id=sess1&title=Upper%20A",
    );
    expect(
      screen.getByText(
        "Stops this link from working. Copies people already added stay theirs.",
      ),
    ).toBeTruthy();
  });

  it("a block shares the block", async () => {
    serve({
      "POST /shares": ({ body }: Call) => {
        expect(body).toEqual({ kind: "block", mesocycleId: "m1" });
        return {
          share: { ...share, kind: "block", title: "Hypertrophy Block 3" },
        };
      },
    });
    await render(
      <Providers>
        <ShareWorkoutScreen kind="block" id="m1" />
      </Providers>,
    );
    expect(await screen.findByText("Hypertrophy Block 3")).toBeTruthy();
  });
});

describe("N6 Send in Overload", () => {
  it("pick a friend, confirm who, send — then says it's sent", async () => {
    serve({
      "GET /friends": {
        friends: [sam],
        incoming: [],
        outgoing: [],
        blocked: [],
      },
      "POST /invitations": ({ body }: Call) => {
        expect(body).toEqual({
          username: "sam_lifts",
          kind: "template",
          sourceId: "sess1",
        });
        return { refreshed: false, invitation: { id: "i1" } };
      },
    });
    await render(
      <Providers>
        <SendInOverloadScreen kind="template" id="sess1" title="Upper A" />
      </Providers>,
    );
    await fireEvent.press(await screen.findByText("Sam"));
    expect(screen.getByText("Sam (@sam_lifts)")).toBeTruthy();
    expect(
      screen.getByText(
        "Sam gets Upper A under Shared with me and decides whether to add it.",
      ),
    ).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("Sent to @sam_lifts.")).toBeTruthy();
  });

  it("shows the server's refusal in its own words and keeps the choice", async () => {
    serve({
      "GET /friends": {
        friends: [sam],
        incoming: [],
        outgoing: [],
        blocked: [],
      },
      "POST /invitations": new ApiError(
        "conflict",
        "That person isn't accepting workouts from you.",
        409,
      ),
    });
    await render(
      <Providers>
        <SendInOverloadScreen kind="template" id="sess1" title="Upper A" />
      </Providers>,
    );
    await fireEvent.press(await screen.findByText("Sam"));
    await fireEvent.press(screen.getByRole("button", { name: "Send" }));
    expect(
      await screen.findByText("That person isn't accepting workouts from you."),
    ).toBeTruthy();
    expect(screen.getByText("Sam (@sam_lifts)")).toBeTruthy();
  });
});

describe("N4 Person", () => {
  it("offers Add friend to a stranger and sends the request by username", async () => {
    let requested = false;
    serve({
      "GET /people/jordan_r": () => ({
        username: "jordan_r",
        displayName: null,
        bio: "Push / Pull / Legs.",
        relationship: requested ? "outgoing" : "none",
        canSend: true,
      }),
      "POST /friends": ({ body }: Call) => {
        expect(body).toEqual({ username: "jordan_r" });
        requested = true;
        return {
          person: {
            username: "jordan_r",
            displayName: null,
            relationship: "outgoing",
          },
        };
      },
    });
    await render(
      <Providers>
        <PersonScreen username="jordan_r" />
      </Providers>,
    );
    expect(await screen.findByText("Push / Pull / Legs.")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Add friend" }));
    // Overload 2.0 B (design §6.9): an outgoing request is "Requested ▾",
    // whose menu holds Cancel request and Block.
    expect(
      await screen.findByRole("button", { name: "Requested" }),
    ).toBeTruthy();
  });

  it("someone hidden reads as the neutral not found", async () => {
    serve({});
    await render(
      <Providers>
        <PersonScreen username="quiet_one" />
      </Providers>,
    );
    expect(
      await screen.findByText("We couldn't find that person."),
    ).toBeTruthy();
  });
});

describe("N8 Invitation: a whole block", () => {
  const blockPreview = {
    status: "live",
    kind: "block",
    title: "Hypertrophy Block 3",
    version: "0123456789abcdef",
    isOwn: false,
    exercises: [],
    block: {
      lengthWeeks: 5,
      deloadEveryWeeks: 5,
      sessions: [
        {
          name: "Upper A",
          dayOfWeek: 1,
          exercises: [
            {
              position: 1,
              name: "Barbell Bench Press",
              primaryMuscle: "chest",
              equipmentType: "barbell",
              custom: false,
              sets: 3,
              repRange: { min: 6, max: 8 },
              available: true,
            },
          ],
        },
      ],
      cardio: [{ dayOfWeek: 3, type: "Incline Walk", durationMin: 20 }],
    },
    options: {
      blocks: [],
      gyms: [],
      today: "2026-11-28",
      earliestDate: "2026-11-14",
    },
  };

  it("shows each day and adds the block as a draft with one key", async () => {
    const accepted: Call[] = [];
    serve({
      "GET /invitations/i1": {
        invitationId: "i1",
        status: "pending",
        from: sam,
        preview: blockPreview,
      },
      "POST /invitations/i1/accept": (o: Call) => {
        accepted.push(o);
        return { mesocycleId: "m9", name: "Hypertrophy Block 3" };
      },
    });
    await render(
      <Providers>
        <InvitationScreen id="i1" />
      </Providers>,
    );
    expect(await screen.findByText("Monday · Upper A")).toBeTruthy();
    expect(screen.getByText("From Sam (@sam_lifts)")).toBeTruthy();
    expect(screen.getByText("Incline Walk · 20 min")).toBeTruthy();
    await fireEvent.press(
      screen.getByRole("button", { name: "Add block to my plan" }),
    );
    // Pitch 27C RD-20: added as a draft; activating is a separate step.
    expect(await screen.findByText("Added to your Plan Library")).toBeTruthy();
    expect(
      screen.getByText(
        "The imported block was saved as a draft. Your current training plan hasn't changed.",
      ),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "View in Plan Library" }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Activate now" })).toBeTruthy();
    expect(accepted).toHaveLength(1);
    expect(accepted[0].body).toEqual({ version: "0123456789abcdef" });
    expect(accepted[0].headers?.["Idempotency-Key"]).toEqual(
      expect.any(String),
    );
  });

  it("a withdrawn invitation says so", async () => {
    serve({
      "GET /invitations/i2": {
        invitationId: "i2",
        status: "withdrawn",
        from: sam,
        preview: { status: "unavailable" },
      },
    });
    await render(
      <Providers>
        <InvitationScreen id="i2" />
      </Providers>,
    );
    expect(await screen.findByText("This was withdrawn.")).toBeTruthy();
  });
});

describe("N7 Shared with me / by me", () => {
  it("lists pending invitations and opens one; a pending send can be withdrawn", async () => {
    const item = {
      id: "i1",
      kind: "template",
      title: "Upper A",
      summary: "2 exercises · sets and rep ranges",
      status: "pending",
      person: sam,
      createdAt: "2026-11-28T00:00:00.000Z",
      respondedAt: null,
    };
    // GainPeak 2.0 E5b (RD-E-81): each direction one page of 20.
    const page = <T,>(items: T[]) => ({
      items,
      page: 1,
      pageSize: 20,
      total: items.length,
      totalPages: 1,
    });
    serve({
      "GET /invitations?incomingPage=1&outgoingPage=1": {
        incoming: page([item]),
        outgoing: page([{ ...item, id: "o1" }]),
        pendingIncoming: 1,
      },
    });
    await render(
      <Providers>
        <InvitationsScreen />
      </Providers>,
    );
    await fireEvent.press(await screen.findByText("Upper A"));
    expect(mockRouter.push).toHaveBeenCalledWith("/invitation/i1");
    await fireEvent.press(screen.getByRole("button", { name: "Shared by me" }));
    expect(
      await screen.findByRole("button", { name: "Withdraw" }),
    ).toBeTruthy();
    // One page each: no pager.
    expect(screen.queryByTestId("shared-by-pager")).toBeNull();
  });

  it("a long inbox pages: the next page is read with the other list's page kept (E5b)", async () => {
    const item = (n: number, status = "pending") => ({
      id: `i${n}`,
      kind: "template",
      title: `Workout ${n}`,
      summary: "2 exercises · sets and rep ranges",
      status,
      person: sam,
      createdAt: "2026-11-28T00:00:00.000Z",
      respondedAt: null,
    });
    const incoming = (p: number) => ({
      items:
        p === 1
          ? Array.from({ length: 20 }, (_, i) => item(i + 1))
          : [item(21, "accepted")],
      page: p,
      pageSize: 20,
      total: 21,
      totalPages: 2,
    });
    const outgoing = {
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
      totalPages: 1,
    };
    serve({
      "GET /invitations?incomingPage=1&outgoingPage=1": {
        incoming: incoming(1),
        outgoing,
        pendingIncoming: 20,
      },
      "GET /invitations?incomingPage=2&outgoingPage=1": {
        incoming: incoming(2),
        outgoing,
        pendingIncoming: 20,
      },
    });
    await render(
      <Providers>
        <InvitationsScreen />
      </Providers>,
    );
    expect(await screen.findByText("Workout 20")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("shared-with-pager-next"));
    expect(await screen.findByText("Workout 21")).toBeTruthy();
    expect(screen.queryByText("Workout 20")).toBeNull();
    // Page 2 holds only an earlier one: Earlier, no Pending section.
    expect(screen.getByText("Earlier")).toBeTruthy();
    expect(screen.queryByText("Pending")).toBeNull();
  });
});

describe("button system (case 26)", () => {
  it("new 27B screens set no colors of their own and use the shared Button", () => {
    const dir = path.resolve(__dirname, "..", "src", "social");
    for (const f of fs.readdirSync(dir)) {
      const code = fs.readFileSync(path.join(dir, f), "utf8");
      expect([
        f,
        /backgroundColor:\s*colors\.(primary|secondary)\b/.test(code),
      ]).toEqual([f, false]);
      expect([
        f,
        /from "react-native";[\s\S]*\bButton\b/.test(
          code
            .split("\n")
            .filter((l) => l.includes('from "react-native"'))
            .join("\n"),
        ),
      ]).toEqual([f, false]);
    }
  });
});

describe("My profile saves only what changed (post-TestFlight cleanup)", () => {
  function serveProfile() {
    const patches: unknown[] = [];
    serve({
      "GET /me/social": {
        username: "sam_lifts",
        displayName: null,
        bio: null,
        discoverable: false,
        incomingShares: "friends",
      },
      "PATCH /me/social": (o: Call) => {
        patches.push(o.body);
        return {
          username: "sam_lifts",
          displayName: null,
          bio: "Lifting since 2019.",
          // A choice made on the web since this screen opened.
          discoverable: true,
          incomingShares: "anyone",
        };
      },
    });
    return patches;
  }

  it("a bio edit sends only the bio, never the privacy choices the screen opened with", async () => {
    const patches = serveProfile();
    await render(
      <Providers>
        <MyProfileScreen />
      </Providers>,
    );
    await fireEvent.changeText(
      await screen.findByLabelText("Bio"),
      "Lifting since 2019.",
    );
    await fireEvent.press(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Saved.")).toBeTruthy();
    expect(patches).toEqual([{ bio: "Lifting since 2019." }]);
    // The screen now shows what is stored, including the web's choice.
    expect(screen.getByRole("switch").props.value).toBe(true);

    // Saving again with nothing changed sends nothing to overwrite.
    await fireEvent.press(screen.getByRole("button", { name: "Save" }));
    expect(patches).toEqual([{ bio: "Lifting since 2019." }, {}]);
  });

  it("Overload 2.0 A5 CX3: the footer's ? opens Profile & privacy help and sends nothing", async () => {
    const patches = serveProfile();
    await render(
      <Providers>
        <MyProfileScreen />
      </Providers>,
    );
    await screen.findByLabelText("Bio");
    const b = screen.getByTestId("help-button-settings.privacy");
    expect(b.props.accessibilityLabel).toBe(
      HELP_CONTEXTS["settings.privacy"].label,
    );
    await fireEvent.press(b);
    expect(screen.getByTestId("help-sheet")).toBeTruthy();
    expect(patches).toEqual([]);
  });

  it("a privacy change on this screen is sent, and only it", async () => {
    const patches = serveProfile();
    await render(
      <Providers>
        <MyProfileScreen />
      </Providers>,
    );
    await fireEvent(await screen.findByRole("switch"), "valueChange", true);
    await fireEvent.press(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Saved.")).toBeTruthy();
    expect(patches).toEqual([{ discoverable: true }]);
  });
});
