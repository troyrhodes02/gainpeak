/**
 * @jest-environment jsdom
 */
import fs from "node:fs";
import path from "node:path";
import { act, isValidElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import type {
  FriendsResponseDto,
  InvitationSummaryDto,
  InvitationsResponseDto,
  MySocialDto,
  PersonDto,
  ProfileDto,
} from "@overload/shared/contracts/social";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { SOCIAL_COPY } from "@overload/shared/social/copy";

/**
 * Overload 2.0 B PR 4 — the web Friends and a person's profile (spec §10.1,
 * §15 "Web"; design §6.6–§6.10, §8, §10). The list filters on the device;
 * every relationship state of design §6.9 renders its controls, notes and
 * Between you; Send a workout is enabled wherever it shows and no page
 * reads the person's sharing choice (RD-B-42); not found is one state for
 * every reason (27B RD-29); and the send page sends through the shipped
 * path, showing a refusal only after a confirmed send.
 */

let mockPathname = "/people";
let mockSearchParams = new URLSearchParams();
const mockPush = jest.fn();
const mockRefresh = jest.fn();
const mockReplace = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
    replace: mockReplace,
  }),
  usePathname: () => mockPathname,
  useSearchParams: () => mockSearchParams,
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  redirect: (to: string) => {
    throw new Error(`NEXT_REDIRECT ${to}`);
  },
  unstable_rethrow: () => {},
}));
jest.mock("next/link", () => {
  const { createElement } = jest.requireActual<typeof import("react")>("react");
  return {
    __esModule: true,
    default: ({
      href,
      children,
      ...props
    }: { href: string; children: React.ReactNode } & Record<
      string,
      unknown
    >) => {
      const rest = { ...props };
      delete rest.scroll;
      delete rest.prefetch;
      return createElement("a", { href, ...rest }, children);
    },
  };
});
const mockToast = jest.fn();
jest.mock("sonner", () => ({ toast: (...a: unknown[]) => mockToast(...a) }));
const mockRelationship = jest.fn();
const mockSendTo = jest.fn();
// Launch readiness (GAIN-377): the person menu's Report dialog.
jest.mock("@/app/(app)/report-actions", () => ({
  reportAction: jest.fn(async () => ({ ok: true })),
}));
jest.mock("@/app/(app)/people/actions", () => ({
  relationshipAction: (...a: unknown[]) => mockRelationship(...a),
  sendToPersonAction: (...a: unknown[]) => mockSendTo(...a),
}));
const mockSearch = jest.fn();
jest.mock("@/app/(app)/shared/actions", () => ({
  searchPeopleAction: (...a: unknown[]) => mockSearch(...a),
}));

// The pages' reads: the session's account and the shipped scoped functions.
const mockAccount = {
  userId: "00000000-0000-4000-8000-00000000000a",
  timeZone: "America/Chicago",
};
const mockGetProfile = jest.fn();
const mockGetMySocial = jest.fn();
const mockFriends = jest.fn();
const mockFriendsPage = jest.fn();
const mockBlockedPage = jest.fn();
const mockInvitations = jest.fn();
const mockSources = jest.fn();
const mockFriendShowcase = jest.fn();
jest.mock("@/lib/data/account", () => ({
  requireAccount: async () => mockAccount,
}));
jest.mock("@/lib/social/profiles", () => ({
  getProfile: (...a: unknown[]) => mockGetProfile(...a),
  getMySocial: (...a: unknown[]) => mockGetMySocial(...a),
  // Overload 2.0 C: a friend's showcase (friendShowcase, on the server).
  getFriendShowcase: (...a: unknown[]) => mockFriendShowcase(...a),
}));
jest.mock("@/lib/social/friends", () => ({
  listFriends: (...a: unknown[]) => mockFriends(...a),
  // GainPeak 2.0 E5b (RD-E-79): the paged reads.
  listFriendsPage: (...a: unknown[]) => mockFriendsPage(...a),
  listBlockedPage: (...a: unknown[]) => mockBlockedPage(...a),
}));
jest.mock("@/lib/social/invitations", () => ({
  listInvitations: (...a: unknown[]) => mockInvitations(...a),
}));
jest.mock("@/lib/profile/send-sources", () => ({
  listSendSources: (...a: unknown[]) => mockSources(...a),
}));

import { DomainError } from "@/lib/actions/result";
import PeopleLayout from "@/app/(app)/people/layout";
import FriendsListSlot from "@/app/(app)/people/@list/friends-list-slot";
import FriendsListPage from "@/app/(app)/people/@list/page";
import FriendsListRest from "@/app/(app)/people/@list/[...rest]/page";
import FriendsListDefault from "@/app/(app)/people/@list/default";
import PeoplePage from "@/app/(app)/people/page";
import BlockedPage from "@/app/(app)/people/blocked/page";
import FindPeoplePage from "@/app/(app)/people/find/page";
import PersonPage from "@/app/(app)/people/[username]/page";
import PersonNotFoundPage from "@/app/(app)/people/[username]/not-found";
import SendToPersonPage from "@/app/(app)/people/[username]/send/page";
import {
  FRIENDS_SEARCH_DEBOUNCE_MS,
  FriendsList,
  selectedUsername,
} from "@/components/social/friends-list";
import type { Paged } from "@overload/shared/pagination/pager";
import { FRIENDS_PAGES } from "@overload/shared/social/copy";

/** One page holding `items` (GainPeak 2.0 E5b's Paged shape). */
function paged<T>(items: T[], over: Partial<Paged<T>> = {}): Paged<T> {
  return {
    items,
    page: 1,
    pageSize: 20,
    total: items.length,
    totalPages: Math.max(1, Math.ceil(items.length / 20)),
    ...over,
  };
}
import { PeopleShell } from "@/components/social/people-shell";

// jsdom has no ResizeObserver; Radix menus measure with it.
class NoopResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??=
  NoopResizeObserver;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  jest.clearAllMocks();
  mockPathname = "/people";
  window.sessionStorage.clear();
  jest.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.restoreAllMocks();
});

function render(ui: ReactNode) {
  act(() => root.render(ui));
}
const $ = (sel: string) => container.querySelector<HTMLElement>(sel);
const $$ = (sel: string) => [...container.querySelectorAll<HTMLElement>(sel)];
const text = () => container.textContent ?? "";
const testId = (id: string) => $(`[data-testid="${id}"]`);
const linkTo = (href: string) => $$(`a[href="${href}"]`);
const buttonNamed = (name: string) =>
  [...document.querySelectorAll<HTMLButtonElement>("button")].find(
    (b) =>
      b.getAttribute("aria-label") === name || b.textContent?.trim() === name,
  );

async function click(el: HTMLElement | null | undefined) {
  if (!el) throw new Error("missing element");
  await act(async () => {
    el.click();
  });
  await act(async () => {});
}

async function openMenu(trigger: HTMLElement | undefined) {
  if (!trigger) throw new Error("missing menu trigger");
  await act(async () => {
    trigger.focus();
    trigger.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
    );
  });
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
}
const menuItems = () => [
  ...document.querySelectorAll<HTMLElement>('[role="menuitem"]'),
];

/** Every prop key anywhere in a server tree (props of props included). */
function propKeys(node: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(node)) node.forEach((n) => propKeys(n, out));
  else if (isValidElement(node)) {
    const props = node.props as Record<string, unknown>;
    Object.keys(props).forEach((k) => out.add(k));
    Object.values(props).forEach((v) => propKeys(v, out));
  } else if (
    node !== null &&
    typeof node === "object" &&
    Object.getPrototypeOf(node) === Object.prototype
  ) {
    Object.entries(node).forEach(([k, v]) => {
      out.add(k);
      propKeys(v, out);
    });
  }
  return out;
}

/**
 * Nothing in the rendered page names the person's sharing choice or a
 * refusal before a send (RD-B-42): no can-send marker, no refusal words.
 */
function expectNoPreferenceHint() {
  const html = container.innerHTML;
  expect(html).not.toMatch(/can-?send/i);
  for (const words of [
    SOCIAL_COPY.notAccepting,
    SOCIAL_COPY.sendLimited,
    "accepts workouts",
    "isn't accepting",
  ]) {
    expect(text()).not.toContain(words);
  }
}

// Fixtures ------------------------------------------------------------------

const p = (
  username: string,
  displayName: string | null,
  relationship: PersonDto["relationship"],
): PersonDto => ({ username, displayName, relationship });

const LISTS: FriendsResponseDto = {
  incoming: [
    p("tess_squats", "Tess Ng", "incoming"),
    p("ben_rows", null, "incoming"),
  ],
  outgoing: [p("nina_lifts", "Nina", "outgoing")],
  friends: [
    p("jordan_lee", "Jordan Lee", "friends"),
    p("priya_lifts", "Priya", "friends"),
    p("marcus_b", "Marcus B.", "friends"),
  ],
  blocked: [p("ben_blocked", null, "blocked")],
};

const ME: MySocialDto = {
  username: "sam_lifts",
  displayName: "Sam Rivera",
  bio: null,
  discoverable: false,
  incomingShares: "friends",
};

function profile(
  relationship: ProfileDto["relationship"],
  over: Partial<ProfileDto> = {},
): ProfileDto {
  return {
    username: "jordan_lee",
    displayName: "Jordan Lee",
    relationship,
    bio: "Powerlifting, three days a week.",
    // The person's sharing choice: the pages must never use it (RD-B-42).
    canSend: false,
    ...over,
  };
}

function invitation(
  over: Partial<InvitationSummaryDto> & { id: string },
): InvitationSummaryDto {
  return {
    kind: "block",
    title: "Hypertrophy Base",
    summary: "4 workouts · 6 weeks",
    status: "pending",
    person: p("jordan_lee", "Jordan Lee", "friends"),
    createdAt: "2026-12-08T15:00:00.000Z",
    respondedAt: null,
    ...over,
  };
}

const INVITATIONS: InvitationsResponseDto = {
  incoming: [
    invitation({ id: "i-jordan" }),
    invitation({
      id: "i-other",
      title: "Someone Else's Block",
      person: p("tess_squats", "Tess Ng", "incoming"),
    }),
  ],
  outgoing: [
    invitation({
      id: "o-jordan",
      kind: "structure",
      title: "Upper B",
      createdAt: "2026-12-04T15:00:00.000Z",
    }),
  ],
};

const SOURCES = {
  thisBlock: [
    {
      kind: "template" as const,
      sourceId: "sess-1",
      title: "Upper A",
      subtitle: "6 exercises",
    },
  ],
  recent: [
    {
      kind: "structure" as const,
      sourceId: "ls-1",
      title: "Lower A",
      subtitle: "Fri, Dec 4",
    },
  ],
  blocks: [
    {
      kind: "block" as const,
      sourceId: "meso-1",
      title: "Strength Block 2",
      subtitle: "Week 2 of 6 · Upper/lower · 4 sessions",
    },
  ],
};

const params = (username: string) => ({
  params: Promise.resolve({ username }),
});

async function renderPerson(username = "jordan_lee") {
  mockPathname = `/people/${username}`;
  const ui = await PersonPage(params(username));
  render(ui);
  return ui;
}

// The list --------------------------------------------------------------------

describe("FriendsList (design §6.6; p3s-friends-*, p3w-dFriends-*; RD-B-31)", () => {
  const lists = {
    incoming: paged(LISTS.incoming),
    outgoing: paged(LISTS.outgoing),
    friends: paged(LISTS.friends),
  };

  it("REQUESTS, SENT and FRIENDS with counts, then Blocked accounts", () => {
    render(<FriendsList lists={lists} blockedCount={1} hidden={false} />);
    expect(text()).toContain("Requests · 2");
    expect(text()).toContain("Sent");
    expect(text()).toContain("Friends · 3");
    // Names as typed, or @username (RD-B-21).
    expect(text()).toContain("Tess Ng@tess_squats");
    expect(text()).toContain("@ben_rows@ben_rows");
    expect(text()).toContain("Nina@nina_lifts · Requested");
    // Accept and × (Decline {name}); Cancel named for the person.
    expect(buttonNamed(PROFILE_COPY.declineLabel("Tess Ng"))).toBeDefined();
    expect(buttonNamed(PROFILE_COPY.cancelLabel("Nina"))).toBeDefined();
    // Friends open their profile; the last row opens Blocked accounts.
    expect(linkTo("/people/jordan_lee")).toHaveLength(1);
    const blocked = linkTo("/people/blocked")[0];
    expect(blocked.getAttribute("aria-label")).toBe("Blocked accounts, 1");
    // The search field is labelled.
    const input = $("input[type=search]")!;
    expect(
      container.querySelector(`label[for="${input.id}"]`)?.textContent,
    ).toBe(PROFILE_COPY.searchFriends);
  });

  it("search runs on the server: typing rests 300 ms, then ?q= replaces the lists (E5b, RD-E-79)", () => {
    jest.useFakeTimers();
    try {
      mockPathname = "/people";
      render(
        <FriendsList
          lists={lists}
          blockedCount={0}
          hidden={false}
          listQuery="friendsPage=2"
        />,
      );
      const input = $("input[type=search]") as HTMLInputElement;
      const type = (v: string) =>
        act(() => {
          const set = Object.getOwnPropertyDescriptor(
            HTMLInputElement.prototype,
            "value",
          )!.set!;
          set.call(input, v);
          input.dispatchEvent(new Event("input", { bubbles: true }));
        });
      type("pr");
      type("pri");
      // Nothing is filtered on the device, and nothing asked yet.
      expect(text()).toContain("Jordan Lee");
      expect(mockReplace).not.toHaveBeenCalled();
      act(() => {
        jest.advanceTimersByTime(FRIENDS_SEARCH_DEBOUNCE_MS);
      });
      // One request, back to page 1 of every list (no page params).
      expect(mockReplace).toHaveBeenCalledTimes(1);
      expect(mockReplace).toHaveBeenCalledWith("/people?q=pri", {
        scroll: false,
      });
      expect(mockSearch).not.toHaveBeenCalled();
      expect(mockRelationship).not.toHaveBeenCalled();
      // A person's row keeps the lists' state.
      expect(linkTo("/people/jordan_lee?friendsPage=2")).toHaveLength(1);
    } finally {
      jest.useRealTimers();
    }
  });

  it("a search keeps the page's own params and drops only the lists' pages (E5b review)", () => {
    jest.useFakeTimers();
    try {
      mockPathname = "/people/blocked";
      mockSearchParams = new URLSearchParams(
        "page=2&friendsPage=3&sentPage=2&q=old",
      );
      render(
        <FriendsList lists={lists} blockedCount={0} hidden={false} q="old" />,
      );
      const input = $("input[type=search]") as HTMLInputElement;
      const type = (v: string) =>
        act(() => {
          const set = Object.getOwnPropertyDescriptor(
            HTMLInputElement.prototype,
            "value",
          )!.set!;
          set.call(input, v);
          input.dispatchEvent(new Event("input", { bubbles: true }));
        });
      type("pri");
      act(() => {
        jest.advanceTimersByTime(FRIENDS_SEARCH_DEBOUNCE_MS);
      });
      expect(mockReplace).toHaveBeenLastCalledWith(
        "/people/blocked?page=2&q=pri",
        { scroll: false },
      );
      // Clearing the search drops `q` and keeps the page's own param.
      type("");
      act(() => {
        jest.advanceTimersByTime(FRIENDS_SEARCH_DEBOUNCE_MS);
      });
      expect(mockReplace).toHaveBeenLastCalledWith("/people/blocked?page=2", {
        scroll: false,
      });
    } finally {
      mockSearchParams = new URLSearchParams();
      jest.useRealTimers();
    }
  });

  it("the server's answer for a search with no match: the no-match line", () => {
    const none = {
      incoming: paged([]),
      outgoing: paged([]),
      friends: paged([]),
    };
    render(
      <FriendsList lists={none} blockedCount={0} hidden={false} q="zzz" />,
    );
    expect(($("input[type=search]") as HTMLInputElement).value).toBe("zzz");
    expect($('[role="status"]')!.textContent).toBe(
      PROFILE_COPY.noFriendsMatch("zzz"),
    );
    // Not the empty state: the lifter has friends, just none that match.
    expect(testId("friends-empty")).toBeNull();
  });

  it("counts are the lists' totals, and each list's pager renders under it", () => {
    render(
      <FriendsList
        lists={{
          incoming: paged(LISTS.incoming, { total: 23, totalPages: 2 }),
          outgoing: paged(LISTS.outgoing),
          friends: paged(LISTS.friends, { total: 41, totalPages: 3 }),
        }}
        blockedCount={0}
        hidden={false}
        pagers={{
          incoming: <nav data-testid="requests-pager" />,
          friends: <nav data-testid="friends-pager" />,
        }}
      />,
    );
    expect(text()).toContain("Requests · 23");
    expect(text()).toContain("Friends · 41");
    expect(testId("requests-pager")).not.toBeNull();
    expect(testId("friends-pager")).not.toBeNull();
  });

  it("selectedUsername", () => {
    expect(selectedUsername("/people")).toBeNull();
    expect(selectedUsername("/people/find")).toBeNull();
    expect(selectedUsername("/people/blocked")).toBeNull();
    expect(selectedUsername("/people/jordan_lee")).toBe("jordan_lee");
    expect(selectedUsername("/people/jordan_lee/send")).toBe("jordan_lee");
    // A malformed segment selects nobody; case never matters.
    expect(selectedUsername("/people/%E0%A4%A")).toBeNull();
    expect(selectedUsername("/people/Jordan_Lee")).toBe("jordan_lee");
  });

  it("marks the person the pane shows (from 1024 px)", () => {
    mockPathname = "/people/jordan_lee/send";
    render(<FriendsList lists={lists} blockedCount={0} hidden={false} />);
    const selected = $$("[data-selected]");
    expect(selected).toHaveLength(1);
    expect(selected[0].textContent).toContain("Jordan Lee");
    expect(selected[0].className).toMatch(/lg:ring-accent-edge/);
    expect(selected[0].className).toMatch(/lg:bg-surface-raised/);
    expect(selected[0].className).toMatch(/lg:rounded-panel/);
    // The send picker is a page within the profile; the profile is the page.
    expect(selected[0].querySelector("a")!.getAttribute("aria-current")).toBe(
      "true",
    );
    mockPathname = "/people/jordan_lee";
    render(<FriendsList lists={lists} blockedCount={0} hidden={false} />);
    expect($("[data-selected] a")!.getAttribute("aria-current")).toBe("page");
  });

  it("Cancel on a sent request runs the shipped action for that username", async () => {
    mockRelationship.mockResolvedValue({
      ok: true,
      data: { person: p("nina_lifts", "Nina", "none") },
    });
    render(<FriendsList lists={lists} blockedCount={0} hidden={false} />);
    await click(buttonNamed(PROFILE_COPY.cancelLabel("Nina")));
    expect(mockRelationship).toHaveBeenCalledWith({
      op: "end",
      username: "nina_lifts",
    });
  });

  it("Accept and Decline run the shipped actions; a refusal shows inline", async () => {
    mockRelationship.mockResolvedValue({
      ok: false,
      error: { code: "not_found", message: "We couldn't find that person." },
    });
    render(<FriendsList lists={lists} blockedCount={0} hidden={false} />);
    await click(buttonNamed(PROFILE_COPY.declineLabel("Tess Ng")));
    expect(mockRelationship).toHaveBeenCalledWith({
      op: "decline",
      username: "tess_squats",
    });
    expect($('[role="alert"]')!.textContent).toBe(
      "We couldn't find that person.",
    );
  });

  it("nobody yet: the empty state, Find people, and the hidden note when hidden", () => {
    const none = {
      incoming: paged([]),
      outgoing: paged([]),
      friends: paged([]),
    };
    render(<FriendsList lists={none} blockedCount={0} hidden />);
    expect(testId("friends-empty")).not.toBeNull();
    expect(text()).toContain(PROFILE_COPY.noFriendsTitle);
    expect(linkTo("/people/find")[0].textContent).toBe(SOCIAL_COPY.findPeople);
    const note = testId("hidden-notice")!;
    expect(note.getAttribute("role")).toBe("note");
    expect(note.textContent).toContain(PROFILE_COPY.hiddenNotice);
    expect(note.querySelector('a[href="/settings/privacy"]')!.textContent).toBe(
      PROFILE_COPY.hiddenLink,
    );
    // No search field and no Blocked accounts row with nothing to show.
    expect($("input")).toBeNull();
    expect(linkTo("/people/blocked")).toHaveLength(0);

    render(<FriendsList lists={none} blockedCount={2} hidden={false} />);
    expect(testId("hidden-notice")).toBeNull();
    expect(linkTo("/people/blocked")).toHaveLength(1);
  });
});

describe("PeopleShell and the layout (design §6.6, §9; RD-B-22, RD-B-38)", () => {
  it("on /people the list is the screen, with its header; the pane shows from 1024 px", () => {
    mockPathname = "/people";
    render(
      <PeopleShell list={<p>LIST</p>}>
        <p>PANE</p>
      </PeopleShell>,
    );
    expect($("h1")!.textContent).toBe(SOCIAL_COPY.friends);
    expect(testId("friends-header")!.className).not.toMatch(/(^| )hidden/);
    expect(testId("friends-pane")!.className).toBe("block");
    expect(testId("person-pane")!.className).toMatch(/hidden lg:block/);
    // Back to You; the add button opens Find people (44 px capsules).
    expect(linkTo("/you")[0].getAttribute("aria-label")).toBe("Back");
    const add = linkTo("/people/find");
    expect(add.map((a) => a.getAttribute("aria-label"))).toContain(
      SOCIAL_COPY.findPeople,
    );
    expect(add.some((a) => /size-11/.test(a.className))).toBe(true);
  });

  it("under /people a page is its own screen below 1024 px, beside the list above it", () => {
    mockPathname = "/people/jordan_lee";
    render(
      <PeopleShell list={<p>LIST</p>}>
        <p>PANE</p>
      </PeopleShell>,
    );
    // The page's own heading is the h1; the list's title is not.
    expect($("h1")).toBeNull();
    expect(testId("friends-header")!.className).toMatch(/(^| )hidden/);
    expect(testId("friends-header")!.className).toMatch(/lg:flex/);
    expect(testId("friends-pane")!.className).toBe("hidden lg:block");
    expect(testId("person-pane")!.className).toMatch(/(^| )block/);
  });

  it("the layout frames the @list slot beside the page and reads nothing itself (E5b)", async () => {
    mockPathname = "/people";
    render(await PeopleLayout({ children: <p>PANE</p>, list: <p>LIST</p> }));
    expect(text()).toContain("LIST");
    expect(text()).toContain("PANE");
    expect(mockFriendsPage).not.toHaveBeenCalled();
    expect(mockFriends).not.toHaveBeenCalled();
    // A path the slot has no page for renders nothing, never an error.
    expect(FriendsListDefault()).toBeNull();
  });

  it("the slot's page (for /people) and its catch-all (below it) both render the list (E5b)", async () => {
    // Next.js refuses an optional catch-all beside /people's own page, so
    // the slot has a page and a required catch-all over one component.
    expect(FriendsListRest).toBe(FriendsListSlot);
    const searchParams = Promise.resolve({ friendsPage: "2" });
    const el = FriendsListPage({ searchParams });
    expect(el.type).toBe(FriendsListSlot);
    expect(el.props.searchParams).toBe(searchParams);
    expect(await el.props.params).toEqual({});
  });

  it("the @list slot reads the account's own lists and setting, each failing on its own", async () => {
    mockPathname = "/people";
    mockFriendsPage.mockResolvedValue({
      incoming: paged(LISTS.incoming),
      outgoing: paged(LISTS.outgoing),
      friends: paged(LISTS.friends),
      blockedCount: 1,
      q: "",
    });
    mockGetMySocial.mockResolvedValue(ME);
    const slot = (sp: Record<string, string>, rest?: string[]) =>
      FriendsListSlot({
        params: Promise.resolve({ rest }),
        searchParams: Promise.resolve(sp),
      });
    const tree = await slot({});
    // Only the lists and whether you are hidden reach the island; no sharing
    // choice, yours or anyone's (RD-B-42).
    for (const key of ["canSend", "incomingShares", "discoverable"]) {
      expect({ key, found: propKeys(tree).has(key) }).toEqual({
        key,
        found: false,
      });
    }
    render(tree);
    expectNoPreferenceHint();
    expect(mockFriendsPage).toHaveBeenCalledWith(mockAccount, {
      q: "",
      requestsPage: null,
      sentPage: null,
      friendsPage: null,
    });
    expect(mockGetMySocial).toHaveBeenCalledWith(mockAccount);
    expect(testId("friends-list")).not.toBeNull();

    mockFriendsPage.mockRejectedValue(new Error("db"));
    render(await slot({}));
    expect(testId("friends-failed")!.textContent).toContain(
      PROFILE_COPY.friendsFailed,
    );
  });

  it("the @list slot passes the URL's pages and search, and pages keep the path and the others (E5b)", async () => {
    mockPathname = "/people/jordan_lee";
    mockFriendsPage.mockResolvedValue({
      incoming: paged(LISTS.incoming),
      outgoing: paged(LISTS.outgoing),
      friends: paged(LISTS.friends, {
        page: 2,
        total: 45,
        totalPages: 3,
      }),
      blockedCount: 0,
      q: "jo",
    });
    mockGetMySocial.mockResolvedValue(ME);
    render(
      await FriendsListSlot({
        params: Promise.resolve({ rest: ["jordan_lee"] }),
        searchParams: Promise.resolve({
          friendsPage: "2",
          q: "jo",
          sentPage: "x",
        }),
      }),
    );
    expect(mockFriendsPage).toHaveBeenCalledWith(mockAccount, {
      q: "jo",
      requestsPage: null,
      sentPage: null,
      friendsPage: 2,
    });
    const nav = $(`nav[aria-label="${FRIENDS_PAGES.friends}"]`)!;
    expect(nav).not.toBeNull();
    const hrefs = [...nav.querySelectorAll("a")].map((a) =>
      a.getAttribute("href"),
    );
    // Page 1 drops its param; every page keeps the search and the path.
    expect(hrefs).toContain("/people/jordan_lee?q=jo");
    expect(hrefs).toContain("/people/jordan_lee?q=jo&friendsPage=3");
    // A one-page list has no pager.
    expect($(`nav[aria-label="${FRIENDS_PAGES.requests}"]`)).toBeNull();
    // Rows carry the lists' state (the row, and the pager's current page).
    const keep = linkTo("/people/jordan_lee?q=jo&friendsPage=2");
    expect(keep).toHaveLength(2);
    expect(keep.filter((a) => nav.contains(a))).toHaveLength(1);
  });

  it("/people itself: nobody opens unless chosen (RD-B-38)", async () => {
    render(await PeoplePage());
    expect(testId("choose-person")!.textContent).toBe(
      PROFILE_COPY.choosePerson,
    );
  });
});

// A person's profile ------------------------------------------------------------

describe("a person's profile (design §6.8, §6.9; RD-B-2, RD-B-13, RD-B-14, RD-B-42)", () => {
  beforeEach(() => {
    mockInvitations.mockResolvedValue(INVITATIONS);
    // Overload 2.0 C: a friend who shows nothing (the default).
    mockFriendShowcase.mockResolvedValue({});
  });

  const send = () => testId("send-a-workout") as HTMLAnchorElement | null;
  const isPrimary = (el: HTMLElement) => /bg-primary/.test(el.className);

  it("reads only through the session's account and the shipped functions", async () => {
    mockGetProfile.mockResolvedValue(profile("friends"));
    await renderPerson();
    expect(mockGetProfile).toHaveBeenCalledWith(mockAccount, "jordan_lee");
    expect(mockInvitations).toHaveBeenCalledWith(mockAccount);
  });

  it("friends: Friends ▾ and Send a workout (primary), Between you, the privacy line", async () => {
    mockGetProfile.mockResolvedValue(profile("friends"));
    const ui = await renderPerson();
    expect($$("h1").map((h) => h.textContent)).toEqual(["Jordan Lee"]);
    expect(testId("person-handle")!.textContent).toBe("@jordan_lee · Friends");
    expect(text()).toContain("Powerlifting, three days a week.");
    const control = testId("relationship-control")!;
    expect(control.textContent).toContain(PROFILE_COPY.friendsMenu);
    expect(send()!.getAttribute("href")).toBe("/people/jordan_lee/send");
    expect(isPrimary(send()!)).toBe(true);
    // Between you: only this person's invitations, both directions.
    const between = testId("between-you")!;
    expect(between.textContent).toContain("Hypertrophy Base");
    expect(between.textContent).toContain("Upper B");
    expect(between.textContent).not.toContain("Someone Else's Block");
    expect(
      between
        .querySelector('a[href="/shared/i-jordan"]')!
        .getAttribute("aria-label"),
    ).toBe(PROFILE_COPY.openLabel("Hypertrophy Base"));
    expect(between.querySelector('a[href="/shared"]')!.textContent).toBe(
      `${PROFILE_COPY.allInShared} ›`,
    );
    expect(text()).toContain(PROFILE_COPY.privacyLine("Jordan Lee").strong);
    // The sharing choice never reaches a component (RD-B-42).
    expect(propKeys(ui).has("canSend")).toBe(false);
    expectNoPreferenceHint();
  });

  it.each([
    // relationship, send shown, primary, the note, Between you, wide "···"
    ["friends", true, true, "privacy", true, true],
    ["outgoing", true, false, "privacy", true, true],
    ["none", true, false, "privacy", true, true],
    ["incoming", false, false, "incoming", true, true],
    ["blocked", false, false, "blocked", false, true],
  ] as const)(
    "%s: Send shown %s (primary %s), %s note, Between you %s",
    async (rel, shown, primary, note, between, wideMenu) => {
      mockGetProfile.mockResolvedValue(profile(rel));
      await renderPerson();
      if (shown) {
        const s = send()!;
        // Always enabled where shown, whatever canSend says (RD-B-42).
        expect(s.tagName).toBe("A");
        expect(s.hasAttribute("disabled")).toBe(false);
        expect(s.getAttribute("aria-disabled")).toBeNull();
        expect(isPrimary(s)).toBe(primary);
      } else {
        expect(send()).toBeNull();
      }
      const privacy = PROFILE_COPY.privacyLine("Jordan Lee").strong;
      const incoming = PROFILE_COPY.incomingNote("Jordan Lee");
      const blocked = PROFILE_COPY.blockedNote("Jordan Lee").strong;
      expect(text().includes(privacy)).toBe(note === "privacy");
      expect(text().includes(incoming)).toBe(note === "incoming");
      expect(text().includes(blocked)).toBe(note === "blocked");
      expect(testId("between-you") !== null).toBe(between);
      // Nothing hints at the person's sharing choice before a send.
      expectNoPreferenceHint();
      // The phone header's "···" in every state (hidden from 1024 px with
      // its header); the pane's from 1024 px, also in every state, so Report
      // is reachable at every width (GAIN-377, superseding RD-B-85).
      const menus = $$(`button[aria-label="${PROFILE_COPY.moreActions}"]`);
      expect(menus).toHaveLength(wideMenu ? 2 : 1);
      const phone = testId("people-sub-header")!;
      expect(phone.className).toMatch(/(^| )lg:hidden/);
      expect(phone.contains(menus[0])).toBe(true);
      if (wideMenu) {
        const wide = menus[1].closest("span")!;
        expect(phone.contains(menus[1])).toBe(false);
        expect(wide.className).toMatch(/(^| )hidden lg:inline-flex/);
      }
    },
  );

  it("incoming: Accept (primary) and Decline replace both buttons", async () => {
    mockGetProfile.mockResolvedValue(
      profile("incoming", { username: "tess_squats", displayName: "Tess Ng" }),
    );
    mockRelationship.mockResolvedValue({
      ok: true,
      data: { person: p("tess_squats", "Tess Ng", "friends") },
    });
    await renderPerson("tess_squats");
    const control = testId("relationship-control")!;
    const [accept, decline] = [...control.querySelectorAll("button")];
    expect(accept.textContent).toBe(SOCIAL_COPY.accept);
    expect(isPrimary(accept)).toBe(true);
    expect(decline.textContent).toBe(SOCIAL_COPY.decline);
    expect(testId("person-handle")!.textContent).toBe(
      "@tess_squats · Wants to be friends",
    );
    await click(accept);
    expect(mockRelationship).toHaveBeenCalledWith({
      op: "accept",
      username: "tess_squats",
    });
  });

  it("none: Add friend sends the shipped request", async () => {
    mockGetProfile.mockResolvedValue(profile("none"));
    mockRelationship.mockResolvedValue({
      ok: true,
      data: { person: p("jordan_lee", "Jordan Lee", "outgoing") },
    });
    await renderPerson();
    await click(buttonNamed(SOCIAL_COPY.addFriend));
    expect(mockRelationship).toHaveBeenCalledWith({
      op: "request",
      username: "jordan_lee",
    });
  });

  it("blocked: Unblock, full width; no Send and no Between you", async () => {
    mockGetProfile.mockResolvedValue(profile("blocked"));
    mockRelationship.mockResolvedValue({
      ok: true,
      data: { person: p("jordan_lee", "Jordan Lee", "none") },
    });
    await renderPerson();
    const control = testId("relationship-control")!;
    const buttons = [...control.querySelectorAll("button")];
    expect(buttons.map((b) => b.textContent)).toEqual([SOCIAL_COPY.unblock]);
    expect(buttons[0].className).toMatch(/w-full/);
    expect(testId("between-you")).toBeNull();
    await click(buttons[0]);
    expect(mockRelationship).toHaveBeenCalledWith({
      op: "unblock",
      username: "jordan_lee",
    });
  });

  it("Friends ▾: Remove friend and Block, each confirmed with the shipped words", async () => {
    mockGetProfile.mockResolvedValue(profile("friends"));
    mockRelationship.mockResolvedValue({
      ok: true,
      data: { person: p("jordan_lee", "Jordan Lee", "blocked") },
    });
    await renderPerson();
    const trigger = [
      ...testId("relationship-control")!.querySelectorAll("button"),
    ].find((b) => b.textContent?.includes(PROFILE_COPY.friendsMenu));
    expect(trigger!.getAttribute("aria-haspopup")).toBe("menu");
    await openMenu(trigger);
    expect(menuItems().map((m) => m.textContent)).toEqual([
      SOCIAL_COPY.removeFriend,
      SOCIAL_COPY.block("jordan_lee"),
    ]);
    // 44 px items.
    for (const m of menuItems()) expect(m.className).toMatch(/min-h-11/);
    await click(menuItems()[1]);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    const dialog = document.querySelector('[role="alertdialog"]')!;
    expect(dialog.textContent).toContain(SOCIAL_COPY.blockTitle("jordan_lee"));
    expect(dialog.textContent).toContain(SOCIAL_COPY.blockBody);
    // Nothing runs before the confirmation.
    expect(mockRelationship).not.toHaveBeenCalled();
    const confirm = [...dialog.querySelectorAll("button")].find(
      (b) => b.textContent === "Block",
    );
    await click(confirm);
    expect(mockRelationship).toHaveBeenCalledWith({
      op: "block",
      username: "jordan_lee",
    });
  });

  it("Remove friend asks first, with the shipped title and body", async () => {
    mockGetProfile.mockResolvedValue(profile("friends"));
    await renderPerson();
    const trigger = [
      ...testId("relationship-control")!.querySelectorAll("button"),
    ].find((b) => b.textContent?.includes(PROFILE_COPY.friendsMenu));
    await openMenu(trigger);
    await click(menuItems()[0]);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    const dialog = document.querySelector('[role="alertdialog"]')!;
    expect(dialog.textContent).toContain(
      SOCIAL_COPY.removeFriendTitle("jordan_lee"),
    );
    expect(dialog.textContent).toContain(SOCIAL_COPY.removeFriendBody);
    expect(mockRelationship).not.toHaveBeenCalled();
  });

  it("closing a confirmation returns focus to the menu it came from (RD-B-94)", async () => {
    mockGetProfile.mockResolvedValue(profile("friends"));
    await renderPerson();
    const trigger = [
      ...testId("relationship-control")!.querySelectorAll("button"),
    ].find((b) => b.textContent?.includes(PROFILE_COPY.friendsMenu))!;
    await openMenu(trigger);
    await click(menuItems()[1]);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    const dialog = document.querySelector('[role="alertdialog"]')!;
    const cancel = [...dialog.querySelectorAll("button")].find(
      (b) => b.textContent === PROFILE_COPY.cancel,
    );
    await click(cancel);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10));
    });
    expect(document.querySelector('[role="alertdialog"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(mockRelationship).not.toHaveBeenCalled();
  });

  it("the header's ··· gets focus back after its Block confirmation closes", async () => {
    mockGetProfile.mockResolvedValue(profile("none"));
    await renderPerson();
    const more = $$(`button[aria-label="${PROFILE_COPY.moreActions}"]`)[0];
    await openMenu(more);
    await click(menuItems()[0]);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    const dialog = document.querySelector('[role="alertdialog"]')!;
    expect(dialog.textContent).toContain(SOCIAL_COPY.blockTitle("jordan_lee"));
    await act(async () => {
      dialog.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10));
    });
    expect(document.activeElement).toBe(more);
  });

  it("Requested ▾: Cancel request runs at once; Block asks first", async () => {
    mockGetProfile.mockResolvedValue(profile("outgoing"));
    mockRelationship.mockResolvedValue({
      ok: true,
      data: { person: p("jordan_lee", "Jordan Lee", "none") },
    });
    await renderPerson();
    expect(testId("person-handle")!.textContent).toBe(
      "@jordan_lee · Requested",
    );
    const trigger = [
      ...testId("relationship-control")!.querySelectorAll("button"),
    ].find((b) => b.textContent?.includes(PROFILE_COPY.requestedMenu));
    await openMenu(trigger);
    expect(menuItems().map((m) => m.textContent)).toEqual([
      SOCIAL_COPY.cancelRequest,
      SOCIAL_COPY.block("jordan_lee"),
    ]);
    await click(menuItems()[0]);
    expect(mockRelationship).toHaveBeenCalledWith({
      op: "end",
      username: "jordan_lee",
    });
  });

  it("every not_found answer renders the one argument-free not-found page", async () => {
    // resolvePerson answers a missing, hidden, suspended or blocking account
    // with the same neutral not_found; that sameness is proven against the
    // database by PR 2's sweep (tests/integration/isolation/
    // friend-canary.int.test.ts). Here: the page turns every not_found (and
    // an undecodable username) into notFound(), whose page takes no input,
    // so its markup cannot differ by reason.
    mockGetProfile.mockRejectedValue(
      new DomainError("not_found", "We couldn't find that person."),
    );
    await expect(PersonPage(params("ghost"))).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(PersonPage(params("%E0%A4%A"))).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
    // The not-found page takes nothing about the person: identical markup.
    render(<PersonNotFoundPage />);
    const first = container.innerHTML;
    expect(testId("between-you")).toBeNull();
    expect(text()).toContain(SOCIAL_COPY.notFound);
    expect(text()).toContain(PROFILE_COPY.notFoundHelp);
    expect(linkTo("/people/find")[0].textContent).toBe(
      PROFILE_COPY.searchAgain,
    );
    expect($("h1")!.textContent).toBe(SOCIAL_COPY.notFound);
    act(() => root.render(<p />));
    render(<PersonNotFoundPage />);
    expect(container.innerHTML).toBe(first);
  });

  it("yourself opens You", async () => {
    mockGetProfile.mockResolvedValue(profile("self"));
    await expect(PersonPage(params("sam_lifts"))).rejects.toThrow(
      "NEXT_REDIRECT /you",
    );
  });

  it("a username in another form (case, @) redirects to the stored one", async () => {
    mockGetProfile.mockResolvedValue(profile("friends"));
    await expect(PersonPage(params("Jordan_Lee"))).rejects.toThrow(
      "NEXT_REDIRECT /people/jordan_lee",
    );
    await expect(PersonPage(params("%40jordan_lee"))).rejects.toThrow(
      "NEXT_REDIRECT /people/jordan_lee",
    );
  });

  it("any other failure: Couldn't load this profile. with Retry, no Between you", async () => {
    mockGetProfile.mockRejectedValue(new Error("db down"));
    await renderPerson();
    expect($$("h1").map((h) => h.textContent)).toEqual([
      PROFILE_COPY.profileTitle,
    ]);
    expect(testId("person-failed")!.textContent).toContain(
      PROFILE_COPY.personFailed,
    );
    expect(testId("between-you")).toBeNull();
    // The log line names the read only (no username, account or message).
    const logged = jest.mocked(console.error).mock.calls.flat().join(" ");
    expect(logged).toBe("[o2b] read person Error");
  });

  it("Between you failing is its own line inside the section", async () => {
    mockGetProfile.mockResolvedValue(profile("friends"));
    mockInvitations.mockRejectedValue(new Error("db"));
    await renderPerson();
    expect(testId("between-you-failed")!.textContent).toContain(
      PROFILE_COPY.betweenYouFailed,
    );
    expect(send()).not.toBeNull();
  });

  it("nothing exchanged: one line, no All in Shared", async () => {
    mockGetProfile.mockResolvedValue(profile("none", { username: "kim" }));
    await renderPerson("kim");
    expect(testId("between-you")!.textContent).toContain(
      PROFILE_COPY.nothingBetween,
    );
    expect(linkTo("/shared")).toHaveLength(0);
  });

  it("Cancel on the send page returns focus to Send a workout", async () => {
    mockGetProfile.mockResolvedValue(profile("friends"));
    window.sessionStorage.setItem("overload:people:focus-send", "jordan_lee");
    await renderPerson();
    expect(document.activeElement).toBe(send());
    expect(window.sessionStorage.getItem("overload:people:focus-send")).toBe(
      null,
    );
  });
});

// Overload 2.0 C: Shown by {name} ---------------------------------------------------

describe("a friend's showcase (Overload 2.0 C, spec §10.1, §14.4; design §6.2, §6.4; RD-C-10, RD-C-27)", () => {
  beforeEach(() => {
    mockInvitations.mockResolvedValue(INVITATIONS);
    mockFriendShowcase.mockResolvedValue({});
  });

  const SHOWN = {
    recentBests: [
      { exerciseName: "Barbell Back Squat" },
      { exerciseName: "Barbell Bench Press" },
    ],
    currentBlock: { week: 3, weeks: 8 },
    workoutCount: 142,
  };

  it("an accepted friend who shows something: Shown by {name} above Between you, the shown-because note instead of the privacy line", async () => {
    mockGetProfile.mockResolvedValue(profile("friends"));
    mockFriendShowcase.mockResolvedValue(SHOWN);
    await renderPerson();
    // Read on the server, by the stored username, for the session's account.
    expect(mockFriendShowcase).toHaveBeenCalledTimes(1);
    expect(mockFriendShowcase).toHaveBeenCalledWith(mockAccount, "jordan_lee");
    const section = testId("friend-showcase")!;
    expect(section.querySelector("h2")!.textContent).toBe(
      "Shown by Jordan Lee",
    );
    // Above Between you.
    expect(
      section.compareDocumentPosition(testId("between-you")!) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    const tiles = [
      ...section.querySelectorAll<HTMLElement>('[data-testid="showcase-best"]'),
    ];
    expect(tiles.map((t) => t.querySelector(".sr-only")!.textContent)).toEqual([
      "New best set: Barbell Back Squat, in the 30 days before today",
      "New best set: Barbell Bench Press, in the 30 days before today",
    ]);
    // Two across on a phone; four across only when the pane itself has room
    // (a container query, RD-C-91): the pane beside the list is ~324 px at
    // 1024, so a viewport breakpoint would squeeze four tiles into it.
    expect(testId("showcase")!.className).toMatch(/(^| )@container( |$)/);
    const tileClasses = testId("showcase-bests")!.className.split(" ");
    expect(tileClasses).toEqual(
      expect.arrayContaining(["min-[340px]:grid-cols-2", "@2xl:grid-cols-4"]),
    );
    expect(
      tileClasses.filter((c) => /^(sm|md|lg|xl|2xl):grid-cols-/.test(c)),
    ).toEqual([]);
    expect(testId("showcase-block")!.textContent).toContain("Week 3 of 8");
    expect(testId("showcase-block")!.textContent).toContain("Current block");
    expect(testId("showcase-count")!.textContent).toContain("142 workouts");
    expect(testId("showcase-count")!.textContent).toContain(
      "Finished before today",
    );
    // Rows and tiles open nothing (the friend's pages are theirs alone).
    expect(section.querySelectorAll("a")).toHaveLength(0);
    expect(testId("shown-because")!.textContent).toBe(
      "Shown because Jordan Lee chose to show it to friends. Nothing else about their training is shown.",
    );
    expect(testId("privacy-note")).toBeNull();
    expectNoPreferenceHint();
  });

  it("a category that is off and one with nothing to show draw the same page (RD-C-10)", async () => {
    mockGetProfile.mockResolvedValue(profile("friends"));
    const pages: string[] = [];
    // The server answers {} for both; a category present but empty, and a
    // person who stopped being visible between the two reads (null), draw
    // exactly the same.
    for (const answer of [{}, { recentBests: [] }, null]) {
      mockFriendShowcase.mockResolvedValue(answer);
      await renderPerson();
      pages.push(container.innerHTML);
    }
    expect(new Set(pages).size).toBe(1);
    expect(testId("friend-showcase")).toBeNull();
    expect(text()).not.toContain("Shown by");
    expect(testId("privacy-note")!.textContent).toBe(
      "Jordan Lee's training stays private. Friends see a name, username and bio, and only what each person chooses to show them.",
    );
  });

  it("each category alone draws only itself", async () => {
    mockGetProfile.mockResolvedValue(profile("friends"));
    for (const [answer, shown] of [
      [{ recentBests: [{ exerciseName: "Overhead Press" }] }, "showcase-bests"],
      [{ currentBlock: { week: 1, weeks: 6 } }, "showcase-block"],
      [{ workoutCount: 1 }, "showcase-count"],
    ] as const) {
      mockFriendShowcase.mockResolvedValue(answer);
      await renderPerson();
      for (const id of ["showcase-bests", "showcase-block", "showcase-count"])
        expect({ id, drawn: testId(id) !== null }).toEqual({
          id,
          drawn: id === shown,
        });
    }
    expect(text()).toContain("1 workout");
    expect(text()).not.toContain("1 workouts");
  });

  it("draws nothing beyond the three categories' fields, whatever the answer holds (spec §14.4)", async () => {
    mockGetProfile.mockResolvedValue(profile("friends"));
    mockFriendShowcase.mockResolvedValue({
      recentBests: [
        {
          exerciseName: "Barbell Bench Press",
          weightLbs: 7731.25,
          reps: 13,
          dateIso: "2026-11-30",
          exerciseId: "00000000-0000-4000-8000-0000000000ee",
        },
      ],
      currentBlock: {
        week: 2,
        weeks: 6,
        name: "Canary Block",
        startDate: "2026-12-01",
      },
      workoutCount: 587,
      gymName: "Canary Gym",
      sessionName: "Canary Session",
      firstName: "Jordan",
      email: "jordan@example.com",
    });
    const ui = await renderPerson();
    const html = container.innerHTML;
    for (const leak of [
      "7731",
      "× 13",
      "2026-11-30",
      "0000000000ee",
      "Canary Block",
      "2026-12-01",
      "Canary Gym",
      "Canary Session",
      "jordan@example.com",
    ]) {
      expect({ leak, found: html.includes(leak) }).toEqual({
        leak,
        found: false,
      });
    }
    // Only the projected keys reach any component.
    const keys = propKeys(ui);
    for (const k of [
      "weightLbs",
      "reps",
      "dateIso",
      "exerciseId",
      "startDate",
      "gymName",
      "sessionName",
      "firstName",
      "email",
      "canSend",
    ])
      expect({ k, has: keys.has(k) }).toEqual({ k, has: false });
    expect(text()).toContain("Barbell Bench Press");
    expect(text()).toContain("Week 2 of 6");
    expect(text()).toContain("587 workouts");
  });

  it("a failed read: its own line with Retry in the section's place; Between you and the controls stay", async () => {
    mockGetProfile.mockResolvedValue(profile("friends"));
    mockFriendShowcase.mockRejectedValue(new Error("x"));
    await renderPerson();
    const failed = testId("friend-showcase-failed")!;
    expect(failed.textContent).toContain(
      "Couldn't load what Jordan Lee shows friends.",
    );
    expect(failed.textContent).toContain(PROFILE_COPY.retry);
    expect(testId("friend-showcase")!.querySelector("h2")!.textContent).toBe(
      "Shown by Jordan Lee",
    );
    // Never empty-looking: no privacy line claiming nothing is shown.
    expect(testId("privacy-note")).toBeNull();
    expect(testId("between-you")).not.toBeNull();
    expect(testId("relationship-control")).not.toBeNull();
    // The log names the read only (CLAUDE.md personal data).
    expect(console.error).toHaveBeenCalledWith(
      "[o2b] read personShowcase Error",
    );
  });

  it.each(["incoming", "outgoing", "none", "blocked"] as const)(
    "%s: the showcase is never asked for or drawn",
    async (rel) => {
      mockGetProfile.mockResolvedValue(profile(rel));
      mockFriendShowcase.mockResolvedValue(SHOWN);
      await renderPerson();
      expect(mockFriendShowcase).not.toHaveBeenCalled();
      expect(testId("friend-showcase")).toBeNull();
      expect(text()).not.toContain("Shown by");
      expect(testId("shown-because")).toBeNull();
    },
  );

  it("blocked shows no bio, and not found is unchanged: the showcase is never read", async () => {
    mockGetProfile.mockResolvedValue(profile("blocked", { bio: null }));
    await renderPerson();
    expect(text()).not.toContain("Powerlifting");
    mockGetProfile.mockRejectedValue(
      new DomainError("not_found", SOCIAL_COPY.notFound),
    );
    await expect(PersonPage(params("ghost"))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mockFriendShowcase).not.toHaveBeenCalled();
  });

  it("the incoming-request note no longer says accepting shares nothing (design §6.4)", async () => {
    mockGetProfile.mockResolvedValue(
      profile("incoming", { username: "tess_squats", displayName: "Tess Ng" }),
    );
    await renderPerson("tess_squats");
    expect(text()).toContain(
      "Tess Ng wants to be friends. Friends see only what you choose to show them.",
    );
    expect(text()).not.toMatch(/shares nothing|never shown, even to friends/);
  });
});

// Send a workout ----------------------------------------------------------------

describe("the send page (design §6.10; RD-B-16, RD-B-42, RD-B-60)", () => {
  async function renderSend(username = "jordan_lee") {
    mockPathname = `/people/${username}/send`;
    render(await SendToPersonPage(params(username)));
  }
  const row = (title: string) =>
    [...container.querySelectorAll<HTMLButtonElement>("li > button")].find(
      (b) => b.textContent?.includes(title),
    );
  const dialog = () => document.querySelector('[role="alertdialog"]');

  beforeEach(() => {
    mockSources.mockResolvedValue(SOURCES);
  });

  it("Send to {name}, the three sections, and Cancel back to the profile", async () => {
    // canSend is false here: the picker shows anyway (RD-B-42).
    mockGetProfile.mockResolvedValue(profile("friends"));
    mockPathname = "/people/jordan_lee/send";
    const tree = await SendToPersonPage(params("jordan_lee"));
    expect(propKeys(tree).has("canSend")).toBe(false);
    render(tree);
    expectNoPreferenceHint();
    expect(mockSources).toHaveBeenCalledWith(mockAccount);
    expect($("h1")!.textContent).toBe(PROFILE_COPY.sendToTitle("Jordan Lee"));
    expect(testId("send-section-thisBlock")!.textContent).toContain(
      "Upper A6 exercises",
    );
    expect(testId("send-section-recent")!.textContent).toContain(
      "Lower AFri, Dec 4",
    );
    expect(testId("send-section-blocks")!.textContent).toContain(
      "Strength Block 2",
    );
    const cancel = linkTo("/people/jordan_lee")[0];
    expect(cancel.getAttribute("aria-label")).toBe(PROFILE_COPY.cancel);
    expect(text()).not.toContain(SOCIAL_COPY.notAccepting);
  });

  it("choosing a source confirms with the shipped words, then sends through the one path", async () => {
    mockGetProfile.mockResolvedValue(profile("friends"));
    mockSendTo.mockResolvedValue({
      ok: true,
      data: { invitation: {}, refreshed: false },
    });
    await renderSend();
    await click(row("Lower A"));
    expect(dialog()!.textContent).toContain(SOCIAL_COPY.sendTo("Lower A"));
    expect(dialog()!.textContent).toContain(
      SOCIAL_COPY.confirmBody("Jordan Lee", "Lower A"),
    );
    expect(mockSendTo).not.toHaveBeenCalled();
    const sendButton = [...dialog()!.querySelectorAll("button")].find(
      (b) => b.textContent === SOCIAL_COPY.send,
    );
    await click(sendButton);
    expect(mockSendTo).toHaveBeenCalledWith("jordan_lee", "structure", "ls-1");
    expect(mockToast).toHaveBeenCalledWith(SOCIAL_COPY.sent("jordan_lee"));
    expect(mockPush).toHaveBeenCalledWith("/people/jordan_lee");
  });

  it("a refusal shows only after a confirmed send, and the picker stays", async () => {
    mockGetProfile.mockResolvedValue(profile("none"));
    mockSendTo.mockResolvedValue({
      ok: false,
      error: { code: "forbidden", message: SOCIAL_COPY.notAccepting },
    });
    await renderSend();
    expect($('[role="alert"]')).toBeNull();
    await click(row("Strength Block 2"));
    const sendButton = [...dialog()!.querySelectorAll("button")].find(
      (b) => b.textContent === SOCIAL_COPY.send,
    );
    await click(sendButton);
    expect(mockSendTo).toHaveBeenCalledWith("jordan_lee", "block", "meso-1");
    expect(testId("send-refused")!.textContent).toBe(SOCIAL_COPY.notAccepting);
    expect(testId("send-refused")!.getAttribute("role")).toBe("alert");
    expect(mockPush).not.toHaveBeenCalled();
    expect(row("Upper A")).toBeDefined();
  });

  it("closing the confirmation returns focus to the chosen row (RD-B-94)", async () => {
    mockGetProfile.mockResolvedValue(profile("friends"));
    mockSendTo.mockResolvedValue({
      ok: false,
      error: { code: "forbidden", message: SOCIAL_COPY.notAccepting },
    });
    await renderSend();
    const lower = row("Lower A")!;
    await click(lower);
    const cancel = [...dialog()!.querySelectorAll("button")].find(
      (b) => b.textContent === PROFILE_COPY.cancel,
    );
    await click(cancel);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10));
    });
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(lower);
    // And after a refused send, back on the same row with the refusal shown.
    await click(lower);
    const sendButton = [...dialog()!.querySelectorAll("button")].find(
      (b) => b.textContent === SOCIAL_COPY.send,
    );
    await click(sendButton);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10));
    });
    expect(testId("send-refused")!.textContent).toBe(SOCIAL_COPY.notAccepting);
    expect(document.activeElement).toBe(lower);
  });

  it("a username in another form redirects to the stored one's send page", async () => {
    mockGetProfile.mockResolvedValue(profile("friends"));
    await expect(SendToPersonPage(params("JORDAN_LEE"))).rejects.toThrow(
      "NEXT_REDIRECT /people/jordan_lee/send",
    );
  });

  it("the person failing to load: an h1 and the line with Retry", async () => {
    mockGetProfile.mockRejectedValue(new Error("db"));
    await renderSend();
    expect($$("h1").map((h) => h.textContent)).toEqual([
      PROFILE_COPY.profileTitle,
    ]);
    expect(testId("person-failed")!.textContent).toContain(
      PROFILE_COPY.personFailed,
    );
  });

  it("nothing to send: one line", async () => {
    mockGetProfile.mockResolvedValue(profile("friends"));
    mockSources.mockResolvedValue({ thisBlock: [], recent: [], blocks: [] });
    await renderSend();
    expect(testId("nothing-to-send")!.textContent).toBe(
      PROFILE_COPY.nothingToSend,
    );
  });

  it("an empty section is omitted", async () => {
    mockGetProfile.mockResolvedValue(profile("friends"));
    mockSources.mockResolvedValue({ ...SOURCES, recent: [] });
    await renderSend();
    expect(testId("send-section-recent")).toBeNull();
    expect(testId("send-section-thisBlock")).not.toBeNull();
  });

  it("the sources failing is its own line", async () => {
    mockGetProfile.mockResolvedValue(profile("friends"));
    mockSources.mockRejectedValue(new Error("db"));
    await renderSend();
    expect(testId("sources-failed")!.textContent).toContain(
      PROFILE_COPY.sourcesFailed,
    );
  });

  it("not found, blocked and yourself never reach the picker", async () => {
    mockGetProfile.mockRejectedValue(
      new DomainError("not_found", "We couldn't find that person."),
    );
    await expect(SendToPersonPage(params("ghost"))).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
    mockGetProfile.mockResolvedValue(profile("blocked"));
    await expect(SendToPersonPage(params("jordan_lee"))).rejects.toThrow(
      "NEXT_REDIRECT /people/jordan_lee",
    );
    mockGetProfile.mockResolvedValue(profile("self"));
    await expect(SendToPersonPage(params("sam_lifts"))).rejects.toThrow(
      "NEXT_REDIRECT /you",
    );
  });
});

// Find people and Blocked accounts ---------------------------------------------

describe("Find people (design §6.7; p3s-states-* frame 6; RD-B-31, RD-B-59)", () => {
  async function typeQuery(v: string) {
    const input = $("input[type=search]") as HTMLInputElement;
    await act(async () => {
      const set = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )!.set!;
      set.call(input, v);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 350));
    });
  }

  it("its own screen: the field, and the shipped hint after one new sentence", async () => {
    mockGetMySocial.mockResolvedValue({ ...ME, discoverable: true });
    render(await FindPeoplePage());
    expect($("h1")!.textContent).toBe(SOCIAL_COPY.findPeople);
    const input = $("input[type=search]")!;
    expect(input.getAttribute("placeholder")).toBe(
      SOCIAL_COPY.searchPlaceholder,
    );
    const hint = testId("find-hint")!;
    expect(hint.textContent).toBe(
      `${PROFILE_COPY.findOnlyDiscoverable} ${SOCIAL_COPY.searchHint}`,
    );
    expect(input.getAttribute("aria-describedby")).toContain(hint.id);
    expect(testId("choose-username")).toBeNull();
  });

  it("results show the relationship: a Friends tag, or Add, which sends the shipped request", async () => {
    mockGetMySocial.mockResolvedValue(ME);
    mockSearch.mockResolvedValue({
      ok: true,
      data: {
        results: [
          p("jordan_lee", "Jordan Lee", "friends"),
          p("jorge_lifts", "Jorge", "none"),
        ],
      },
    });
    mockRelationship.mockResolvedValue({
      ok: true,
      data: { person: p("jorge_lifts", "Jorge", "outgoing") },
    });
    render(await FindPeoplePage());
    await typeQuery("jor");
    expect(mockSearch).toHaveBeenCalledWith("jor");
    expect(text()).toContain(PROFILE_COPY.results);
    expect(text()).toContain("Jordan Lee@jordan_leeFriends");
    const add = buttonNamed(PROFILE_COPY.addLabel("Jorge"))!;
    expect(add.textContent).toBe(PROFILE_COPY.add);
    await click(add);
    expect(mockRelationship).toHaveBeenCalledWith({
      op: "request",
      username: "jorge_lifts",
    });
    expect(text()).toContain(`Jorge@jorge_lifts${PROFILE_COPY.requested}`);
  });

  it("with no username, a link to choose one first (design §6.11)", async () => {
    mockGetMySocial.mockResolvedValue({ ...ME, username: null });
    render(await FindPeoplePage());
    expect(testId("choose-username")!.getAttribute("href")).toBe(
      "/settings/account",
    );
  });
});

describe("Blocked accounts (27B W1, restyled; E5b pages)", () => {
  const page = (sp: Record<string, string> = {}) =>
    BlockedPage({ searchParams: Promise.resolve(sp) });

  it("the account's own blocks, each with Unblock", async () => {
    mockBlockedPage.mockResolvedValue(paged(LISTS.blocked));
    mockRelationship.mockResolvedValue({
      ok: true,
      data: { person: p("ben_blocked", null, "none") },
    });
    render(await page());
    expect(mockBlockedPage).toHaveBeenCalledWith(mockAccount, { page: null });
    expect($("h1")!.textContent).toBe(PROFILE_COPY.blockedAccounts);
    expect(text()).toContain("@ben_blocked");
    await click(buttonNamed(SOCIAL_COPY.unblock));
    expect(mockRelationship).toHaveBeenCalledWith({
      op: "unblock",
      username: "ben_blocked",
    });
  });

  it("pages: ?page= reaches the read, and the pager links to the others", async () => {
    mockBlockedPage.mockResolvedValue(
      paged(LISTS.blocked, { page: 2, total: 45, totalPages: 3 }),
    );
    render(await page({ page: "2" }));
    expect(mockBlockedPage).toHaveBeenCalledWith(mockAccount, { page: 2 });
    const nav = $(`nav[aria-label="${FRIENDS_PAGES.blocked}"]`)!;
    const hrefs = [...nav.querySelectorAll("a")].map((a) =>
      a.getAttribute("href"),
    );
    expect(hrefs).toContain("/people/blocked");
    expect(hrefs).toContain("/people/blocked?page=3");
  });

  it("no blocks: the shipped line", async () => {
    mockBlockedPage.mockResolvedValue(paged([]));
    render(await page());
    expect(text()).toContain(SOCIAL_COPY.noBlocked);
  });
});

describe("the Friends gallery (A1; RD-B-77)", () => {
  it("imports no data, auth or action module, directly or through its parts", () => {
    const src = path.resolve(__dirname, "..", "..", "src");
    const gallery = path.join(
      src,
      "app",
      "design-system",
      "friends-gallery.tsx",
    );
    const importsOf = (file: string) =>
      [...fs.readFileSync(file, "utf8").matchAll(/from "([^"]+)"/g)].map(
        (m) => m[1],
      );
    const parts = importsOf(gallery)
      .filter((i) => i.startsWith("@/components/"))
      .map((i) => path.join(src, `${i.slice(2)}.tsx`));
    expect(parts.length).toBeGreaterThan(3);
    for (const file of [gallery, ...parts]) {
      for (const i of importsOf(file)) {
        expect({ file: path.basename(file), i }).not.toEqual({
          file: path.basename(file),
          i: expect.stringMatching(
            /@\/lib\/(data|db|supabase|auth|social|profile)|\/actions$|prisma|server-only/,
          ),
        });
      }
    }
  });
});
