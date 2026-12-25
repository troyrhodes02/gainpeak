import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  SOCIAL_PAGE_SIZE,
  clampPageSize,
  pageLabel,
  pageMeta,
  pageOffset,
  pageRangeLabel,
  pageShortLabel,
  pageSlots,
  parsePositiveInt,
  showsPager,
  slicePage,
  type PageSlot,
} from "@overload/shared/pagination/pager";
import {
  archiveRowMeta,
  archiveSetsLabel,
  filterLabel,
  filterRanges,
  isFiltered,
  nextMonthStartIso,
  parseFilterMonth,
  parseFilterYear,
  workoutArchiveQuery,
  WORKOUT_ARCHIVE_COPY,
} from "@overload/shared/history/workout-filter";

/**
 * GainPeak 2.0 E5a (PAG-01; RD-E-70, RD-E-71): the shared pager model and the
 * History → Workouts filter model, pure, as both clients and the server read
 * them.
 */

/** A slot row written as the eye reads it: "1 … 3 [4] 5 … 7". */
const shape = (slots: PageSlot[]) =>
  slots
    .map((s) =>
      s.kind === "gap" ? "…" : s.current ? `[${s.page}]` : String(s.page),
    )
    .join(" ");

describe("page sizes (RD-E-70)", () => {
  it("ten by default, twenty for social lists, never more than fifty", () => {
    expect(DEFAULT_PAGE_SIZE).toBe(10);
    expect(SOCIAL_PAGE_SIZE).toBe(20);
    expect(MAX_PAGE_SIZE).toBe(50);
    expect(clampPageSize(null)).toBe(10);
    expect(clampPageSize(undefined, 20)).toBe(20);
    expect(clampPageSize(500)).toBe(50);
    expect(clampPageSize(0)).toBe(1);
    expect(clampPageSize(-3)).toBe(1);
    expect(clampPageSize(7.9)).toBe(7);
    expect(clampPageSize(Number.NaN)).toBe(10);
  });
});

describe("parsePositiveInt", () => {
  it.each([
    ["1", 1],
    ["12", 12],
    [" 3 ", 3],
    ["0", null],
    ["-1", null],
    ["1.5", null],
    ["abc", null],
    ["", null],
    ["1e3", null],
    ["9999999999", null],
    [undefined, null],
    [["2", "3"], null],
    [2, null],
  ])("%p → %p", (raw, want) => {
    expect(parsePositiveInt(raw)).toBe(want);
  });
});

describe("pageMeta", () => {
  it("empty: one empty page", () => {
    expect(pageMeta(0, 1)).toEqual({
      page: 1,
      pageSize: 10,
      total: 0,
      totalPages: 1,
    });
    expect(pageMeta(0, 5).page).toBe(1);
  });

  it("a single page", () => {
    expect(pageMeta(10, 1)).toEqual({
      page: 1,
      pageSize: 10,
      total: 10,
      totalPages: 1,
    });
  });

  it("many pages", () => {
    expect(pageMeta(64, 2)).toEqual({
      page: 2,
      pageSize: 10,
      total: 64,
      totalPages: 7,
    });
    expect(pageMeta(11, 2).totalPages).toBe(2);
  });

  it("clamps out-of-range pages: past the end is the last, junk is the first", () => {
    expect(pageMeta(64, 99).page).toBe(7);
    expect(pageMeta(64, 0).page).toBe(1);
    expect(pageMeta(64, -4).page).toBe(1);
    expect(pageMeta(64, null).page).toBe(1);
    expect(pageMeta(64, Number.NaN).page).toBe(1);
    expect(pageMeta(64, 2.7).page).toBe(2);
  });

  it("clamps the size it is given", () => {
    expect(pageMeta(120, 1, 500)).toMatchObject({
      pageSize: 50,
      totalPages: 3,
    });
  });

  it("offsets", () => {
    expect(pageOffset(pageMeta(64, 1))).toBe(0);
    expect(pageOffset(pageMeta(64, 3))).toBe(20);
    expect(pageOffset(pageMeta(64, 99))).toBe(60);
  });
});

describe("slicePage: every item exactly once across the pages", () => {
  it("no duplicates and none missing, the last page short", () => {
    const items = Array.from({ length: 23 }, (_, i) => i);
    const seen: number[] = [];
    for (let p = 1; p <= 3; p++) {
      const page = slicePage(items, p);
      expect(page.page).toBe(p);
      expect(page.totalPages).toBe(3);
      seen.push(...page.items);
    }
    expect(seen).toEqual(items);
    expect(slicePage(items, 3).items).toEqual([20, 21, 22]);
  });

  it("an out-of-range page returns the last page's items, not nothing", () => {
    expect(slicePage([1, 2, 3], 9, 2)).toEqual({
      page: 2,
      pageSize: 2,
      total: 3,
      totalPages: 2,
      items: [3],
    });
  });

  it("empty", () => {
    expect(slicePage([], 1)).toEqual({
      page: 1,
      pageSize: 10,
      total: 0,
      totalPages: 1,
      items: [],
    });
  });
});

describe("pageSlots: first, current ± 1, last, with ellipses (preview.tsx §1)", () => {
  it.each([
    [1, 1, ""],
    [1, 0, ""],
    [1, 2, "[1] 2"],
    [2, 2, "1 [2]"],
    [1, 3, "[1] 2 3"],
    [2, 3, "1 [2] 3"],
    [1, 7, "[1] 2 … 7"],
    [2, 7, "1 [2] 3 … 7"],
    [3, 7, "1 2 [3] 4 … 7"],
    [4, 7, "1 … 3 [4] 5 … 7"],
    [5, 7, "1 … 4 [5] 6 7"],
    [6, 7, "1 … 5 [6] 7"],
    [7, 7, "1 … 6 [7]"],
    [50, 120, "1 … 49 [50] 51 … 120"],
    [99, 7, "1 … 6 [7]"],
  ])("page %i of %i → %s", (current, total, want) => {
    expect(shape(pageSlots(current, total))).toBe(want);
  });

  it("never more than five numbers and two gaps (fits 358 px at 44 px targets)", () => {
    for (let total = 1; total <= 40; total++) {
      for (let p = 1; p <= total; p++) {
        const slots = pageSlots(p, total);
        const nums = slots.filter((s) => s.kind === "page");
        const gaps = slots.filter((s) => s.kind === "gap");
        expect(nums.length).toBeLessThanOrEqual(5);
        expect(gaps.length).toBeLessThanOrEqual(2);
        // Worst case: 7 targets (two chevrons, five numbers) and two 14 px gaps.
        expect((nums.length + 2) * 44 + gaps.length * 14).toBeLessThanOrEqual(
          358,
        );
        expect(nums.filter((s) => s.kind === "page" && s.current)).toHaveLength(
          total > 1 ? 1 : 0,
        );
        // Gap keys are unique (React keys).
        expect(new Set(gaps.map((g) => g.kind === "gap" && g.key)).size).toBe(
          gaps.length,
        );
      }
    }
  });

  it("the pager shows only with more than one page", () => {
    expect(showsPager({ totalPages: 1 })).toBe(false);
    expect(showsPager({ totalPages: 2 })).toBe(true);
  });
});

describe("words", () => {
  it("says the page, short and long, and the desktop range", () => {
    expect(pageLabel(2, 7)).toBe("Page 2 of 7");
    expect(pageShortLabel(2, 7)).toBe("2 of 7");
    expect(pageRangeLabel(pageMeta(64, 2))).toBe("Showing 11–20 of 64");
    expect(pageRangeLabel(pageMeta(64, 7))).toBe("Showing 61–64 of 64");
    expect(pageRangeLabel(pageMeta(0, 1))).toBe("Showing 0 of 0");
    // A page of one item: no "11–11".
    expect(pageRangeLabel(pageMeta(11, 2))).toBe("Showing 11 of 11");
    expect(pageRangeLabel(pageMeta(1, 1))).toBe("Showing 1 of 1");
  });
});

describe("History → Workouts filters (RD-E-71)", () => {
  it("parses a year and a month strictly", () => {
    expect(parseFilterYear("2026")).toBe(2026);
    expect(parseFilterYear("26")).toBeNull();
    expect(parseFilterYear("1969")).toBeNull();
    expect(parseFilterYear("10000")).toBeNull();
    expect(parseFilterYear(["2026"])).toBeNull();
    expect(parseFilterMonth("3")).toBe(3);
    expect(parseFilterMonth("03")).toBe(3);
    expect(parseFilterMonth("12")).toBe(12);
    expect(parseFilterMonth("0")).toBeNull();
    expect(parseFilterMonth("13")).toBeNull();
    expect(parseFilterMonth("2026-03")).toBeNull();
    expect(parseFilterMonth(undefined)).toBeNull();
  });

  it("a filter's ranges are half-open calendar-date ranges", () => {
    expect(filterRanges({ year: null, month: null }, null)).toBeNull();
    expect(filterRanges({ year: 2025, month: 3 }, null)).toEqual([
      { from: "2025-03-01", to: "2025-04-01" },
    ]);
    expect(filterRanges({ year: 2025, month: 12 }, null)).toEqual([
      { from: "2025-12-01", to: "2026-01-01" },
    ]);
    expect(filterRanges({ year: 2024, month: null }, null)).toEqual([
      { from: "2024-01-01", to: "2025-01-01" },
    ]);
    // A month alone: that month in every year trained, newest first.
    expect(
      filterRanges({ year: null, month: 2 }, { minYear: 2024, maxYear: 2026 }),
    ).toEqual([
      { from: "2026-02-01", to: "2026-03-01" },
      { from: "2025-02-01", to: "2025-03-01" },
      { from: "2024-02-01", to: "2024-03-01" },
    ]);
    expect(filterRanges({ year: null, month: 2 }, null)).toEqual([]);
    expect(nextMonthStartIso(2024, 2)).toBe("2024-03-01");
  });

  it("names the filter in the empty state", () => {
    expect(filterLabel({ year: 2025, month: 3 })).toBe("March 2025");
    expect(WORKOUT_ARCHIVE_COPY.emptyFiltered({ year: 2025, month: 3 })).toBe(
      "No workouts in March 2025.",
    );
    expect(
      WORKOUT_ARCHIVE_COPY.emptyFiltered({ year: 2025, month: null }),
    ).toBe("No workouts in 2025.");
    expect(WORKOUT_ARCHIVE_COPY.emptyFiltered({ year: null, month: 11 })).toBe(
      "No workouts in November.",
    );
    expect(isFiltered({ year: null, month: null })).toBe(false);
    expect(isFiltered({ year: null, month: 1 })).toBe(true);
  });

  it("builds the state query: only what is set, page 1 omitted", () => {
    expect(workoutArchiveQuery({ year: null, month: null })).toBe("");
    expect(workoutArchiveQuery({ year: 2026, month: 11, page: 2 })).toBe(
      "year=2026&month=11&page=2",
    );
    expect(workoutArchiveQuery({ year: null, month: 3, page: 1 })).toBe(
      "month=3",
    );
  });

  it("a row's meta line", () => {
    expect(archiveRowMeta({ gymName: "Northside", workingSetCount: 12 })).toBe(
      "Northside · 12 sets",
    );
    expect(archiveRowMeta({ gymName: null, workingSetCount: 1 })).toBe("1 set");
    expect(archiveRowMeta({ gymName: "", workingSetCount: 0 })).toBeNull();
  });
});

describe("archiveSetsLabel", () => {
  const today = "2026-12-16";
  it("sets for a finished workout; In progress today and Unfinished before, in the account's day", () => {
    expect(
      archiveSetsLabel(
        { state: "complete", dateIso: "2026-12-01", workingSetCount: 1 },
        today,
      ),
    ).toBe("1 set");
    expect(
      archiveSetsLabel(
        { state: "in_progress", dateIso: today, workingSetCount: 4 },
        today,
      ),
    ).toBe("In progress");
    expect(
      archiveSetsLabel(
        { state: "in_progress", dateIso: "2026-12-15", workingSetCount: 4 },
        today,
      ),
    ).toBe("Unfinished");
  });
});
