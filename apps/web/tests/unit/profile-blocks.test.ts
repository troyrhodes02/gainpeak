/**
 * Overload 2.0 B (spec §7.5, §15; RD-B-48): the Blocks tab's lines and
 * order. (GainPeak 2.0 E5b, RD-E-78, retired the Workouts month grid and
 * its tile helpers; You's Workouts are History's archive rows.)
 */
import type {
  MesocycleSummaryDto,
  PlanLibraryDto,
} from "@overload/shared/contracts/plan";
import { blockMetaLine, orderBlocks } from "@overload/shared/profile/blocks";

function block(over: Partial<MesocycleSummaryDto>): MesocycleSummaryDto {
  return {
    id: "m",
    name: "Block",
    status: "active",
    splitType: "upper_lower",
    splitLabel: "Upper/lower",
    startDate: "2026-11-16",
    endDate: "2026-12-27",
    lengthWeeks: 6,
    deloadEveryWeeks: 5,
    sessionCount: 4,
    issueCount: 0,
    ...over,
  } as MesocycleSummaryDto;
}

describe("blockMetaLine (design §6.4)", () => {
  const today = "2026-12-10";

  it("active: week of length, split and sessions (RD-B-48)", () => {
    expect(blockMetaLine(block({}), today, 9)).toBe(
      "Week 4 of 6 · Upper/lower · 4 sessions",
    );
    expect(blockMetaLine(block({ sessionCount: 1 }), today, undefined)).toBe(
      "Week 4 of 6 · Upper/lower · 1 session",
    );
  });

  it("active: the week is clamped to 1…L", () => {
    expect(blockMetaLine(block({ startDate: "2026-12-20" }), today, 0)).toMatch(
      /^Week 1 of 6 /,
    );
    expect(blockMetaLine(block({ startDate: "2026-01-05" }), today, 0)).toMatch(
      /^Week 6 of 6 /,
    );
    expect(blockMetaLine(block({ startDate: "2026-12-10" }), today, 0)).toMatch(
      /^Week 1 of 6 /,
    );
  });

  it("draft: length and not started", () => {
    expect(
      blockMetaLine(
        block({
          status: "draft",
          startDate: null,
          endDate: null,
          lengthWeeks: 4,
        }),
        today,
        undefined,
      ),
    ).toBe("4 weeks · not started");
    expect(
      blockMetaLine(
        block({ status: "draft", lengthWeeks: 1 }),
        today,
        undefined,
      ),
    ).toBe("1 week · not started");
  });

  it("archived: range, length and finished workouts; the count omitted when unknown", () => {
    const archived = block({
      status: "archived",
      startDate: "2026-10-05",
      endDate: "2026-11-15",
    });
    expect(blockMetaLine(archived, today, 22)).toBe(
      "Oct 5 – Nov 15 · 6 weeks · 22 workouts",
    );
    expect(blockMetaLine(archived, today, 1)).toBe(
      "Oct 5 – Nov 15 · 6 weeks · 1 workout",
    );
    expect(blockMetaLine(archived, today, undefined)).toBe(
      "Oct 5 – Nov 15 · 6 weeks",
    );
    expect(
      blockMetaLine(
        block({
          status: "archived",
          startDate: "2025-08-24",
          endDate: "2025-10-04",
        }),
        today,
        21,
      ),
    ).toBe("Aug 24, 2025 – Oct 4, 2025 · 6 weeks · 21 workouts");
  });

  it("archived without a start date (an archived draft): no range", () => {
    expect(
      blockMetaLine(
        block({
          status: "archived",
          startDate: null,
          endDate: null,
          lengthWeeks: 4,
        }),
        today,
        undefined,
      ),
    ).toBe("4 weeks");
  });
});

describe("orderBlocks (design §6.4)", () => {
  it("active, drafts in the library's order (newest first), archived newest first", () => {
    const lib: PlanLibraryDto = {
      today: "2026-12-10",
      active: block({ id: "active" }),
      drafts: [
        block({ id: "d-new", status: "draft" }),
        block({ id: "d-old", status: "draft" }),
      ],
      archived: [
        block({ id: "a-2025", status: "archived", startDate: "2025-08-24" }),
        block({ id: "a-none", status: "archived", startDate: null }),
        block({ id: "a-2026", status: "archived", startDate: "2026-10-05" }),
      ],
    };
    expect(orderBlocks(lib).map((b) => b.id)).toEqual([
      "active",
      "d-new",
      "d-old",
      "a-2026",
      "a-2025",
      "a-none",
    ]);
  });

  it("no active block", () => {
    const lib: PlanLibraryDto = {
      today: "2026-12-10",
      active: null,
      drafts: [],
      archived: [],
    };
    expect(orderBlocks(lib)).toEqual([]);
  });
});
