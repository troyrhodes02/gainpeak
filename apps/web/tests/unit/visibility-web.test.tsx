/**
 * @jest-environment jsdom
 */
import fs from "node:fs";
import path from "node:path";
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { VisibilitySettingsDto } from "@overload/shared/contracts/visibility";
import { VISIBILITY_COPY } from "@overload/shared/profile/visibility-copy";
import { SETTINGS_COPY } from "@overload/shared/settings/rows";

/**
 * Overload 2.0 C PR 2 — the web's Shown to friends (spec §8.7, §10.1,
 * §10.2, §15 "Web"; design §6.1, §8, §10; RD-C-25, RD-C-26, RD-C-54). One
 * radiogroup per category in design order with the words of design §6.1;
 * each choice saves that one category through the settings action at once;
 * a row is busy while its own save is in flight, so its writes can't
 * overtake each other; a failure puts the segment back and shows the
 * banner; a failed read draws no control. The page places the section
 * between the form's search switch and who can send you workouts, with the
 * rewritten intro. The gallery draws the view only, never the action.
 */

const mockRefresh = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: mockRefresh,
    push: jest.fn(),
    replace: jest.fn(),
  }),
  usePathname: () => "/settings/privacy",
  useSearchParams: () => new URLSearchParams(),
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
      delete rest.prefetch;
      return createElement("a", { href, ...rest }, children);
    },
  };
});
const mockSetVisibility = jest.fn();
jest.mock("@/app/(app)/settings/privacy/actions", () => ({
  setVisibilityAction: (...a: unknown[]) => mockSetVisibility(...a),
}));
jest.mock("@/app/(app)/people/actions", () => ({
  updateSocialAction: jest.fn(),
}));
const mockAccount = {
  userId: "00000000-0000-4000-8000-00000000000a",
  timeZone: "America/Chicago",
};
const mockGetMySocial = jest.fn();
const mockGetMyVisibility = jest.fn();
jest.mock("@/lib/data/account", () => ({
  requireAccount: async () => mockAccount,
}));
jest.mock("@/lib/social/profiles", () => ({
  getMySocial: (...a: unknown[]) => mockGetMySocial(...a),
}));
jest.mock("@/lib/profile/showcase", () => ({
  getMyVisibility: (...a: unknown[]) => mockGetMyVisibility(...a),
}));

import ProfilePrivacyPage from "@/app/(app)/settings/privacy/page";
import {
  SAVED_MS,
  VisibilitySection,
} from "@/components/social/visibility-section";
import { VisibilityRows } from "@/components/social/visibility-rows";

// jsdom has no ResizeObserver; Radix's Switch and RadioGroup measure with it.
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
  jest.useFakeTimers({
    doNotFake: [
      "nextTick",
      "setImmediate",
      "queueMicrotask",
      "requestAnimationFrame",
      "cancelAnimationFrame",
    ],
  });
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  jest.clearAllMocks();
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
});

const $ = (sel: string) => container.querySelector<HTMLElement>(sel);
const $$ = (sel: string) => [...container.querySelectorAll<HTMLElement>(sel)];
const testId = (id: string) => $(`[data-testid="${id}"]`);
const text = () => container.textContent ?? "";

async function render(ui: ReactNode) {
  await act(async () => root.render(ui));
}
async function flush() {
  await act(async () => {});
  await act(async () => {});
}

const OFF: VisibilitySettingsDto = {
  recentBests: "only_me",
  workoutCount: "only_me",
  currentBlock: "only_me",
};

const group = (title: string) =>
  $(`[role="radiogroup"][aria-label="${title}, shown to"]`)!;
const radio = (title: string, label: "Only me" | "Friends") =>
  [...group(title).querySelectorAll<HTMLButtonElement>('[role="radio"]')].find(
    (b) => b.textContent === label,
  )!;
const checked = (title: string) =>
  group(title).querySelector('[aria-checked="true"]')!.textContent;
const status = (category: string) => testId(`visibility-status-${category}`)!;

/** A promise the test settles by hand. */
function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("the rows (design §6.1, §10; p3s-states-* frame 8's layout)", () => {
  it("one Only me | Friends radiogroup per category, in design order, with design §6.1's words", async () => {
    await render(<VisibilitySection initial={OFF} />);
    const section = testId("shown-to-friends")!;
    expect(section.id).toBe("shown-to-friends");
    expect(section.querySelector("h2")!.textContent).toBe("Shown to friends");
    const rows = $$('[data-testid^="visibility-row-"]');
    expect(rows.map((r) => r.querySelector("h3")!.textContent)).toEqual([
      "New best sets",
      "Current block week",
      "Workout count",
    ]);
    expect(rows.map((r) => r.querySelector("p")!.textContent)).toEqual([
      "Lifts where you set a new best set in the 30 days before today. Lift names only, never weights or reps.",
      "Which week of your active block you're in, like “Week 3 of 6”. Never its name, sessions or exercises.",
      "How many workouts you've finished, as one number. A workout you finish today counts from tomorrow.",
    ]);
    for (const title of [
      "New best sets",
      "Current block week",
      "Workout count",
    ]) {
      const g = group(title);
      // Each control is described by its row's words.
      const help = document.getElementById(g.getAttribute("aria-describedby")!);
      expect(help!.closest("li")).toBe(g.closest("li"));
      expect(
        [...g.querySelectorAll('[role="radio"]')].map((b) => b.textContent),
      ).toEqual(["Only me", "Friends"]);
      // Only me by default; one Tab stop per row.
      expect(checked(title)).toBe("Only me");
      expect(radio(title, "Only me").tabIndex).toBe(0);
      expect(radio(title, "Friends").tabIndex).toBe(-1);
      expect(g.getAttribute("aria-disabled")).toBeNull();
    }
    // No Public, ever (RD-C-11), and never an accent fill (RD-C-26).
    expect(text()).not.toMatch(/Public|Everyone|Anyone/);
    expect(section.innerHTML).not.toMatch(/bg-primary/);
    // The footer note and the way to What friends see.
    const footer = testId("visibility-footer")!;
    expect(footer.querySelector("p")!.firstChild!.textContent).toBe(
      "Only me until you change it. ",
    );
    expect(footer.textContent).toContain(
      "Only your friends see what you turn on, never anyone else, and nothing beyond what each row says.",
    );
    // One link per width, each to the copy of What friends see shown there
    // (RD-C-89); only one is ever displayed. The "›" is hidden from
    // assistive technology, so each link is named "See what friends see".
    const links = [...footer.querySelectorAll("a")];
    const shown = (a: HTMLElement) => {
      const c = a.className.split(" ");
      return c.includes("lg:hidden")
        ? "below 1024"
        : c.includes("hidden") && c.includes("lg:inline")
          ? "from 1024"
          : "always";
    };
    expect(links.map((a) => [a.getAttribute("href"), shown(a)])).toEqual([
      ["/you#what-friends-see", "below 1024"],
      ["/you#what-friends-see-side", "from 1024"],
    ]);
    for (const a of links) {
      expect(a.textContent).toBe("See what friends see ›");
      const chevron = a.querySelector('[aria-hidden="true"]')!;
      expect(chevron.textContent).toBe(" ›");
      expect(a.firstChild!.textContent).toBe("See what friends see");
    }
  });

  it("draws the server's values, and nothing else", async () => {
    await render(
      <VisibilitySection
        initial={{
          recentBests: "friends",
          workoutCount: "only_me",
          currentBlock: "friends",
        }}
      />,
    );
    expect(checked("New best sets")).toBe("Friends");
    expect(checked("Current block week")).toBe("Friends");
    expect(checked("Workout count")).toBe("Only me");
  });
});

describe("saving a row (design §6.1, §8; RD-C-25, RD-C-54)", () => {
  it("saves that one category at once: the segment moves, Saving…, then Saved for 2 s", async () => {
    const save = deferred<unknown>();
    mockSetVisibility.mockReturnValue(save.promise);
    await render(<VisibilitySection initial={OFF} />);
    await act(async () => radio("New best sets", "Friends").click());
    expect(mockSetVisibility).toHaveBeenCalledTimes(1);
    expect(mockSetVisibility).toHaveBeenCalledWith("recent_bests", "friends");
    // Optimistic, and the row is busy until its save settles.
    expect(checked("New best sets")).toBe("Friends");
    expect(status("recent_bests").textContent).toBe("Saving…");
    expect(status("recent_bests").getAttribute("role")).toBe("status");
    expect(group("New best sets").getAttribute("aria-disabled")).toBe("true");
    expect(
      radio("New best sets", "Only me").getAttribute("aria-disabled"),
    ).toBe("true");
    // The in-flight choice is dimmed to textSecondary (design §6.1).
    const inFlight = radio("New best sets", "Friends").className.split(" ");
    expect(inFlight).toContain("text-text-secondary");
    expect(inFlight).not.toContain("text-accent-text");
    // Other rows are free, their selected segment in the selected text
    // (Balanced since GainPeak E3: accentText on accentSoft, design.md §7).
    expect(group("Workout count").getAttribute("aria-disabled")).toBeNull();
    expect(radio("Workout count", "Only me").className.split(" ")).toContain(
      "text-accent-text",
    );
    await act(async () =>
      save.resolve({
        ok: true,
        data: { ...OFF, recentBests: "friends" },
      }),
    );
    await flush();
    expect(group("New best sets").getAttribute("aria-disabled")).toBeNull();
    expect(checked("New best sets")).toBe("Friends");
    expect(radio("New best sets", "Friends").className.split(" ")).toContain(
      "text-accent-text",
    );
    const done = status("recent_bests");
    expect(done.querySelector('[aria-hidden="true"]')!.textContent).toBe(
      "Saved",
    );
    expect(done.querySelector(".sr-only")!.textContent).toBe(
      "New best sets: shown to friends. Saved.",
    );
    await act(async () => jest.advanceTimersByTime(SAVED_MS));
    expect(status("recent_bests").textContent).toBe("");
  });

  it("a row's writes can't overtake each other: it ignores every choice while its save is in flight", async () => {
    const first = deferred<unknown>();
    mockSetVisibility.mockReturnValueOnce(first.promise);
    await render(<VisibilitySection initial={OFF} />);
    await act(async () => radio("Workout count", "Friends").click());
    // A second click, and an arrow key, on the same row while it saves.
    await act(async () => radio("Workout count", "Only me").click());
    await act(async () => {
      radio("Workout count", "Friends").dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }),
      );
    });
    expect(mockSetVisibility).toHaveBeenCalledTimes(1);
    expect(checked("Workout count")).toBe("Friends");
    await act(async () =>
      first.resolve({ ok: true, data: { ...OFF, workoutCount: "friends" } }),
    );
    await flush();
    // Settled: the row takes choices again.
    mockSetVisibility.mockResolvedValueOnce({ ok: true, data: OFF });
    await act(async () => radio("Workout count", "Only me").click());
    await flush();
    expect(mockSetVisibility).toHaveBeenCalledTimes(2);
    expect(mockSetVisibility).toHaveBeenLastCalledWith(
      "workout_count",
      "only_me",
    );
    expect(checked("Workout count")).toBe("Only me");
  });

  it("choosing the selected segment sends nothing", async () => {
    await render(<VisibilitySection initial={OFF} />);
    await act(async () => radio("New best sets", "Only me").click());
    expect(mockSetVisibility).not.toHaveBeenCalled();
  });

  it("the arrow keys move and select, which saves (design §8)", async () => {
    mockSetVisibility.mockResolvedValue({
      ok: true,
      data: { ...OFF, currentBlock: "friends" },
    });
    await render(<VisibilitySection initial={OFF} />);
    const onlyMe = radio("Current block week", "Only me");
    onlyMe.focus();
    await act(async () => {
      onlyMe.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
      );
    });
    await flush();
    expect(mockSetVisibility).toHaveBeenCalledWith("current_block", "friends");
    expect(document.activeElement).toBe(radio("Current block week", "Friends"));
    expect(checked("Current block week")).toBe("Friends");
  });

  it("two rows save on their own; one row's answer never undoes another's choice", async () => {
    const bests = deferred<unknown>();
    const count = deferred<unknown>();
    mockSetVisibility
      .mockReturnValueOnce(bests.promise)
      .mockReturnValueOnce(count.promise);
    await render(<VisibilitySection initial={OFF} />);
    await act(async () => radio("New best sets", "Friends").click());
    await act(async () => radio("Workout count", "Friends").click());
    expect(mockSetVisibility).toHaveBeenCalledTimes(2);
    // The count's answer was read before the bests' write landed.
    await act(async () =>
      count.resolve({ ok: true, data: { ...OFF, workoutCount: "friends" } }),
    );
    await flush();
    expect(checked("New best sets")).toBe("Friends");
    expect(checked("Workout count")).toBe("Friends");
    await act(async () =>
      bests.resolve({
        ok: true,
        data: { ...OFF, recentBests: "friends", workoutCount: "friends" },
      }),
    );
    await flush();
    expect(checked("New best sets")).toBe("Friends");
  });

  it.each([
    [
      "refused",
      () =>
        Promise.resolve({
          ok: false,
          error: { code: "internal_error", message: "x" },
        }),
    ],
    ["the request failing", () => Promise.reject(new Error("offline"))],
  ])(
    "a failed save (%s) moves the segment back and shows the banner",
    async (_name, answer) => {
      mockSetVisibility.mockImplementationOnce(answer);
      await render(
        <VisibilitySection initial={{ ...OFF, currentBlock: "friends" }} />,
      );
      await act(async () => radio("Current block week", "Only me").click());
      await flush();
      expect(checked("Current block week")).toBe("Friends");
      expect(group("Current block week").getAttribute("aria-disabled")).toBe(
        null,
      );
      expect(status("current_block").textContent).toBe("");
      const banner = testId("visibility-save-failed")!;
      expect(banner.getAttribute("role")).toBe("alert");
      expect(banner.textContent).toBe("Couldn't save. Try again.");
      // The next choice clears it.
      mockSetVisibility.mockResolvedValueOnce({ ok: true, data: OFF });
      await act(async () => radio("Current block week", "Only me").click());
      await flush();
      expect(testId("visibility-save-failed")).toBeNull();
      expect(checked("Current block week")).toBe("Only me");
    },
  );
});

describe("states (design §6.1, §8)", () => {
  it("the gallery's view: saving, saved and failed, with no action behind it", async () => {
    await render(
      <VisibilityRows
        anchor={false}
        values={{
          recent_bests: "friends",
          current_block: "only_me",
          workout_count: "friends",
        }}
        rows={{ recent_bests: "saved", workout_count: "saving" }}
        failed
      />,
    );
    expect(testId("shown-to-friends")!.id).toBe("");
    expect(group("Workout count").getAttribute("aria-disabled")).toBe("true");
    expect(status("workout_count").textContent).toBe("Saving…");
    expect(testId("visibility-save-failed")).not.toBeNull();
    await act(async () => radio("Current block week", "Friends").click());
    expect(mockSetVisibility).not.toHaveBeenCalled();
  });
});

describe("the page (spec §10.1; design §6.1)", () => {
  const ME = {
    username: "sam_lifts",
    displayName: "Sam Rivera",
    bio: null,
    discoverable: false,
    incomingShares: "friends" as const,
  };

  async function renderPage() {
    const ui = await ProfilePrivacyPage();
    await render(ui);
  }

  it("reads the account's own settings and places the section between the search switch and the sharing choice", async () => {
    mockGetMySocial.mockResolvedValue(ME);
    mockGetMyVisibility.mockResolvedValue({ ...OFF, workoutCount: "friends" });
    await renderPage();
    expect(mockGetMyVisibility).toHaveBeenCalledWith(mockAccount);
    expect(mockGetMySocial).toHaveBeenCalledWith(mockAccount);
    // The rewritten intro (spec §7.1): no "Never your training".
    expect(text()).toContain(SETTINGS_COPY.privacyIntro);
    expect(SETTINGS_COPY.privacyIntro).toBe(
      "What other GainPeak users see: your username, and the name and bio you add here. Friends also see anything you choose to show them below.",
    );
    expect(text()).not.toMatch(/never your training/i);
    const section = testId("shown-to-friends")!;
    const search = $("#social-discoverable")!;
    const sharing = $("fieldset")!;
    const follows = (a: Node, b: Node) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect([follows(search, section), follows(section, sharing)]).toEqual([
      true,
      true,
    ]);
    // Outside the form, so nothing reads as waiting for Save (RD-C-25).
    expect(section.closest("form")).toBeNull();
    const form = $("form")!;
    const saveButton = [...container.querySelectorAll("button")].find(
      (b) => b.textContent === "Save",
    )!;
    expect(saveButton.getAttribute("type")).toBe("submit");
    expect(saveButton.getAttribute("form")).toBe(form.id);
    expect(checked("Workout count")).toBe("Friends");
  });

  it("a failed read shows its line with Retry and no control; the form is unaffected", async () => {
    mockGetMySocial.mockResolvedValue(ME);
    mockGetMyVisibility.mockRejectedValue(new Error("x"));
    const log = jest.spyOn(console, "error").mockImplementation(() => {});
    await renderPage();
    const section = testId("shown-to-friends")!;
    expect(section.querySelectorAll('[role="radiogroup"]')).toHaveLength(0);
    expect(testId("visibility-failed")!.textContent).toContain(
      VISIBILITY_COPY.loadFailed,
    );
    expect(testId("visibility-failed")!.textContent).toContain("Retry");
    expect($("#social-display-name")).not.toBeNull();
    expect(log).toHaveBeenCalledWith("[o2b] read visibility Error");
    log.mockRestore();
  });
});

describe("the gallery (A1; RD-B-77; spec §10.3)", () => {
  it("draws Shown to friends from its view, importing no data, auth or action module", () => {
    const src = path.resolve(__dirname, "..", "..", "src");
    const gallery = path.join(
      src,
      "app",
      "design-system",
      "privacy-gallery.tsx",
    );
    const importsOf = (file: string) =>
      [...fs.readFileSync(file, "utf8").matchAll(/from "([^"]+)"/g)].map(
        (m) => m[1],
      );
    const parts = importsOf(gallery)
      .filter((i) => i.startsWith("@/components/"))
      .map((i) => path.join(src, `${i.slice(2)}.tsx`));
    expect(parts.map((p) => path.basename(p))).toEqual(
      expect.arrayContaining([
        "visibility-rows.tsx",
        "showcase-section.tsx",
        "what-friends-see.tsx",
        "friend-showcase.tsx",
        "notes.tsx",
      ]),
    );
    expect(parts.map((p) => path.basename(p))).not.toContain(
      "visibility-section.tsx",
    );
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
    const page = fs.readFileSync(
      path.join(src, "app", "design-system", "page.tsx"),
      "utf8",
    );
    expect(page).toMatch(/<PrivacyGallery \/>/);
  });
});
