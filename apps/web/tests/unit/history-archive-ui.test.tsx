/**
 * @jest-environment jsdom
 */
import { renderToStaticMarkup } from "react-dom/server";
import type {
  WorkoutArchiveDto,
  WorkoutArchiveRowDto,
} from "@overload/shared/contracts/history";
import { pageMeta } from "@overload/shared/pagination/pager";

/**
 * GainPeak 2.0 E5a (design.md §10.1–10.2; RD-E-70, RD-E-71, RD-E-73): the
 * web pager is plain links (works without JavaScript, bookmarkable), hidden
 * with one page, with aria-current and disabled ends; History → Workouts
 * keeps its page and filters in the URL, in every row's link (so Back
 * restores them) and in the week view's links.
 */

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }),
}));
jest.mock("@/lib/tour/steps", () => ({
  tourAnchor: (id: string) => ({ "data-tour-anchor": id }),
}));
jest.mock("next/link", () => {
  const { createElement } = jest.requireActual<typeof import("react")>("react");
  return {
    __esModule: true,
    default: ({
      href,
      children,
      ...rest
    }: { href: string; children: React.ReactNode } & Record<string, unknown>) =>
      createElement("a", { href, ...rest }, children),
  };
});

import { Pagination } from "@/components/layered/pagination";
import { gymHref } from "@/components/progression/gym-selector";
import { WorkoutArchive } from "@/components/history/workout-archive";
import {
  historyHref,
  readArchiveState,
  workoutFromListHref,
} from "@/components/history/workout-archive-state";
import { historyBackHref } from "@/components/history/calendar-links";

const TODAY = "2026-12-09";

describe("readArchiveState (lenient URLs)", () => {
  it("reads year, month and page; junk is ignored", () => {
    expect(readArchiveState({ year: "2026", month: "11", page: "2" })).toEqual({
      year: 2026,
      month: 11,
      page: 2,
    });
    expect(readArchiveState({ year: "x", month: "13", page: "-1" })).toEqual({
      year: null,
      month: null,
      page: 1,
    });
    expect(readArchiveState({})).toEqual({ year: null, month: null, page: 1 });
    expect(readArchiveState({ page: ["3", "4"] }).page).toBe(3);
  });

  it("also understands month=YYYY-MM (RD-E-70's form)", () => {
    expect(readArchiveState({ month: "2025-03" })).toEqual({
      year: 2025,
      month: 3,
      page: 1,
    });
    expect(readArchiveState({ month: "2025-13" })).toEqual({
      year: null,
      month: null,
      page: 1,
    });
  });

  it("builds the History URLs, keeping the week and the list apart", () => {
    expect(historyHref({ year: null, month: null }, null)).toBe("/history");
    expect(
      historyHref({ year: 2026, month: 11, page: 2 }, "2026-11-02", {
        anchor: true,
      }),
    ).toBe("/history?week=2026-11-02&year=2026&month=11&page=2#all-workouts");
    expect(
      workoutFromListHref("ls-1", { year: 2025, month: null, page: 3 }),
    ).toBe("/history/ls-1?from=list&year=2025&page=3");
    expect(
      workoutFromListHref("ls-1", { year: null, month: null, page: 1 }),
    ).toBe("/history/ls-1?from=list");
  });

  it("a workout opened from the list goes back to the same page and filters", () => {
    expect(
      historyBackHref("2026-11-27", {
        from: "list",
        year: "2025",
        month: "3",
        page: "2",
      }),
    ).toBe("/history?year=2025&month=3&page=2#all-workouts");
    expect(historyBackHref("2026-11-27", { from: "list" })).toBe(
      "/history#all-workouts",
    );
    // Not from the list: unchanged (its week).
    expect(historyBackHref("2026-11-27", {})).toBe("/history?week=2026-11-27");
  });
});

describe("Pagination (web)", () => {
  const href = (p: number) => `/x?page=${p}`;

  it("is hidden with one page", () => {
    expect(
      renderToStaticMarkup(
        <Pagination meta={pageMeta(10, 1)} hrefFor={href} />,
      ),
    ).toBe("");
  });

  it("page 4 of 7: links, aria-current, ellipses, both ends enabled", () => {
    const html = renderToStaticMarkup(
      <Pagination meta={pageMeta(64, 4)} hrefFor={href} />,
    );
    expect(html).toMatch(/^<nav aria-label="Pagination"/);
    const pages = [...html.matchAll(/aria-label="Page (\d+)"/g)].map(
      (m) => m[1],
    );
    expect(pages).toEqual(["1", "3", "4", "5", "7"]);
    expect(html.match(/…/g)).toHaveLength(2);
    expect(html).toMatch(
      /href="\/x\?page=4" aria-label="Page 4" aria-current="page"/,
    );
    expect(html).toMatch(
      /href="\/x\?page=3" aria-label="Previous page" rel="prev"/,
    );
    expect(html).toMatch(
      /href="\/x\?page=5" aria-label="Next page" rel="next"/,
    );
    expect(html).toContain("Page 4 of 7");
    expect(html).toContain("Showing 31–40 of 64");
    expect(html).toContain('aria-live="polite"');
    // 44 px targets everywhere.
    expect(html.match(/size-11/g)!.length).toBeGreaterThanOrEqual(7);
  });

  it("the ends are disabled in edgeStrong, not by opacity", () => {
    const first = renderToStaticMarkup(
      <Pagination meta={pageMeta(64, 1)} hrefFor={href} />,
    );
    expect(first).toMatch(
      /<span role="link" aria-disabled="true" aria-label="Previous page"[^>]*text-edge-strong/,
    );
    expect(first).not.toMatch(/opacity/);
    const last = renderToStaticMarkup(
      <Pagination meta={pageMeta(64, 7)} hrefFor={href} />,
    );
    expect(last).toMatch(
      /<span role="link" aria-disabled="true" aria-label="Next page"/,
    );
  });
});

function row(over: Partial<WorkoutArchiveRowDto> = {}): WorkoutArchiveRowDto {
  return {
    loggedSessionId: "ls-1",
    kind: "planned",
    sessionName: "Upper B",
    gymName: "Northside Strength",
    dateIso: "2026-12-07",
    state: "complete",
    workingSetCount: 12,
    exerciseCount: 4,
    ...over,
  };
}

function archive(over: Partial<WorkoutArchiveDto> = {}): WorkoutArchiveDto {
  return {
    items: [
      row(),
      row({
        loggedSessionId: "ls-2",
        sessionName: "Lower A",
        dateIso: "2025-03-31",
        state: "in_progress",
        gymName: null,
      }),
    ],
    page: 2,
    pageSize: 10,
    total: 64,
    totalPages: 7,
    filter: { year: null, month: null },
    years: [2026, 2025],
    monthsWithWorkouts: null,
    hasAnyWorkout: true,
    ...over,
  };
}

describe("WorkoutArchive (History → Workouts)", () => {
  it("rows open the workout with the way back; dates carry the year when not this year", () => {
    const html = renderToStaticMarkup(
      <WorkoutArchive archive={archive()} todayIso={TODAY} week={null} />,
    );
    expect(html).toContain('id="all-workouts"');
    expect(html).toContain("All workouts");
    expect(html).toContain('href="/history/ls-1?from=list&amp;page=2"');
    expect(html).toContain("Dec 7");
    expect(html).toContain("12 sets");
    expect(html).toContain("Mar 31, 2025");
    expect(html).toContain("Unfinished");
    // The spoken date carries the year when it isn't this year's.
    expect(html).toContain(
      'aria-label="Lower A, Monday, March 31, 2025, Unfinished"',
    );
    // The pager keeps the filter and lands on the list.
    expect(html).toContain('href="/history?page=3#all-workouts"');
    expect(html).toContain('href="/history#all-workouts"'); // page 1
  });

  it("a started workout dated the account's today is In progress, never Unfinished", () => {
    const html = renderToStaticMarkup(
      <WorkoutArchive
        archive={archive({
          items: [
            row({
              loggedSessionId: "ls-today",
              sessionName: "Upper A",
              dateIso: TODAY,
              state: "in_progress",
            }),
          ],
        })}
        todayIso={TODAY}
        week={null}
      />,
    );
    expect(html).toContain("In progress");
    expect(html).not.toContain("Unfinished");
  });

  it("filters: Year and Month pills, Clear only while a filter is on", () => {
    const plain = renderToStaticMarkup(
      <WorkoutArchive archive={archive()} todayIso={TODAY} week={null} />,
    );
    expect(plain).toMatch(/<select name="year" aria-label="Year"/);
    expect(plain).toMatch(/<select name="month" aria-label="Month"/);
    expect(plain).toContain("All years");
    expect(plain).toContain("All months");
    expect(plain).not.toContain(">Clear<");

    const filtered = renderToStaticMarkup(
      <WorkoutArchive
        archive={archive({
          filter: { year: 2025, month: 3 },
          monthsWithWorkouts: [3, 4],
          page: 1,
          total: 2,
          totalPages: 1,
        })}
        todayIso={TODAY}
        week="2026-11-30"
      />,
    );
    expect(filtered).toContain(">Clear<");
    expect(filtered).toContain('href="/history?week=2026-11-30#all-workouts"');
    // Months of 2025 with no workout are disabled, not hidden.
    expect(filtered).toMatch(/<option value="1" disabled="">January<\/option>/);
    expect(filtered).toMatch(/<option value="3" selected="">March<\/option>/);
    expect(filtered).toMatch(/<option value="4">April<\/option>/);
    // One page: no pager.
    expect(filtered).not.toContain('aria-label="Pagination"');
    // The week rides along on rows' back links? No: rows carry the list only.
    expect(filtered).toContain(
      'href="/history/ls-1?from=list&amp;year=2025&amp;month=3"',
    );
  });

  it("empty under a filter: names it and offers Clear filters", () => {
    const html = renderToStaticMarkup(
      <WorkoutArchive
        archive={archive({
          items: [],
          total: 0,
          totalPages: 1,
          page: 1,
          filter: { year: 2025, month: 3 },
          monthsWithWorkouts: [],
        })}
        todayIso={TODAY}
        week={null}
      />,
    );
    expect(html).toContain("No workouts in March 2025.");
    expect(html).toContain("Clear filters");
    expect(html).not.toContain('aria-label="Pagination"');
  });

  it("selection and the tour anchor", () => {
    const html = renderToStaticMarkup(
      <WorkoutArchive
        archive={archive()}
        todayIso={TODAY}
        week={null}
        selectedId="ls-1"
        tourRowId="ls-1"
      />,
    );
    expect(html).toMatch(
      /aria-current="page"[^>]*data-tour-anchor="history-first-row"|data-tour-anchor="history-first-row"[^>]*aria-current="page"/,
    );
  });
});

describe("the gym selector (GainPeak 2.0 E5a)", () => {
  it("another gym opens on its first page: the session and rep-record pages are dropped", () => {
    expect(
      gymHref(
        "/history/exercises/ex-1",
        "gym=g-a&sessionsPage=3&recordsPage=2&from=list",
        "g-b",
      ),
    ).toBe("/history/exercises/ex-1?gym=g-b&from=list");
    // The pre-E5a "all sessions" param goes too.
    expect(gymHref("/exercises/ex-1", "sessions=all", "none")).toBe(
      "/exercises/ex-1?gym=none",
    );
  });
});
