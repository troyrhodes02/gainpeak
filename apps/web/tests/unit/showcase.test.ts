/**
 * Overload 2.0 C — the showcase's pure rules (spec §6.3, §7.2, §15 shared
 * unit; RD-C-7 to RD-C-10, RD-C-51, RD-C-65): the three categories and their
 * path segments, the bests' order, ties, cap and dedupe, the window's edges,
 * the block's week, the omission rule, the key-allowlist projection, the
 * visibility parser (no Public), and the start of the owner's day.
 */
import {
  addDays,
  isoDateInZone,
  startOfDayInZone,
} from "@overload/shared/plan/calendar";
import {
  bestsWindow,
  blockWeek,
  categoriesShown,
  categoryFromPath,
  isShowcaseCategory,
  isShowcaseEmpty,
  parseVisibility,
  pathOfCategory,
  pickRecentBests,
  projectShowcase,
  SHOWCASE_BESTS_MAX,
  SHOWCASE_BESTS_WINDOW_DAYS,
  SHOWCASE_CATEGORIES,
  type ShowcaseCategory,
} from "@overload/shared/profile/showcase";
import { PROFILE_VISIBILITIES } from "@overload/shared/enums";
import type { ShowcaseDto } from "@overload/shared/contracts/visibility";

describe("the categories (README OD-16)", () => {
  it("are exactly the three the owner approved", () => {
    expect(SHOWCASE_CATEGORIES).toEqual([
      "recent_bests",
      "workout_count",
      "current_block",
    ]);
    expect(SHOWCASE_BESTS_MAX).toBe(4);
    expect(SHOWCASE_BESTS_WINDOW_DAYS).toBe(30);
  });

  it("round-trip through their path segments, and nothing else does", () => {
    for (const c of SHOWCASE_CATEGORIES) {
      expect(categoryFromPath(pathOfCategory(c))).toBe(c);
    }
    expect(SHOWCASE_CATEGORIES.map(pathOfCategory)).toEqual([
      "recent-bests",
      "workout-count",
      "current-block",
    ]);
    for (const bad of [
      "recent_bests",
      "Recent-Bests",
      "block-name",
      "current-block-name",
      "public",
      "",
      "constructor",
      "__proto__",
      "toString",
    ]) {
      expect([bad, categoryFromPath(bad)]).toEqual([bad, null]);
    }
  });

  it("isShowcaseCategory accepts only the three", () => {
    for (const c of SHOWCASE_CATEGORIES)
      expect(isShowcaseCategory(c)).toBe(true);
    for (const bad of ["block_name", "public", 1, null, undefined, {}])
      expect(isShowcaseCategory(bad)).toBe(false);
  });
});

describe("parseVisibility (RD-C-11: no Public)", () => {
  it("accepts only only_me and friends", () => {
    expect(PROFILE_VISIBILITIES).toEqual(["only_me", "friends"]);
    expect(parseVisibility("only_me")).toBe("only_me");
    expect(parseVisibility("friends")).toBe("friends");
    for (const bad of [
      "public",
      "",
      "Friends",
      " friends",
      1,
      ["friends"],
      null,
      undefined,
      { visibility: "friends" },
    ])
      expect([bad, parseVisibility(bad)]).toEqual([bad, null]);
  });

  it("categoriesShown lists only the categories set to friends", () => {
    expect([
      ...categoriesShown({
        recentBests: "friends",
        workoutCount: "only_me",
        currentBlock: "friends",
      }),
    ]).toEqual(["recent_bests", "current_block"]);
    expect(
      categoriesShown({
        recentBests: "only_me",
        workoutCount: "only_me",
        currentBlock: "only_me",
      }).size,
    ).toBe(0);
  });
});

describe("pickRecentBests (§6.3 steps 5–7)", () => {
  it("returns the lifts in name order, never by how recent their best is (RD-C-121)", () => {
    expect(
      pickRecentBests([
        { exerciseName: "Squat", dateIso: "2026-12-10" },
        { exerciseName: "Bench Press", dateIso: "2026-12-01" },
        { exerciseName: "Deadlift", dateIso: "2026-12-05" },
      ]),
    ).toEqual([
      { exerciseName: "Bench Press" },
      { exerciseName: "Deadlift" },
      { exerciseName: "Squat" },
    ]);
    // Any order of the same dates gives the same answer.
    const dates = ["2026-12-01", "2026-12-05", "2026-12-10"];
    const names = ["Squat", "Bench Press", "Deadlift"];
    for (let shift = 0; shift < 3; shift++) {
      expect(
        pickRecentBests(
          names.map((exerciseName, i) => ({
            exerciseName,
            dateIso: dates[(i + shift) % 3],
          })),
        ).map((r) => r.exerciseName),
      ).toEqual(["Bench Press", "Deadlift", "Squat"]);
    }
  });

  it("orders names with a locale-independent comparison", () => {
    expect(
      pickRecentBests([
        { exerciseName: "row", dateIso: "2026-12-10" },
        { exerciseName: "Row", dateIso: "2026-12-10" },
        { exerciseName: "Barbell Row", dateIso: "2026-12-10" },
      ]).map((r) => r.exerciseName),
    ).toEqual(["Barbell Row", "Row", "row"]);
  });

  it("keeps one entry per lift, dated by its latest new best", () => {
    expect(
      pickRecentBests([
        { exerciseName: "Squat", dateIso: "2026-11-20" },
        { exerciseName: "Bench Press", dateIso: "2026-12-01" },
        { exerciseName: "Squat", dateIso: "2026-12-12" },
      ]),
    ).toEqual([{ exerciseName: "Bench Press" }, { exerciseName: "Squat" }]);
  });

  it("keeps the four newest, in name order, and returns names only", () => {
    const rows = ["A", "B", "C", "D", "E"].map((n, i) => ({
      exerciseName: n,
      dateIso: `2026-12-0${i + 1}`,
    }));
    const out = pickRecentBests(rows);
    // A is the oldest best, so it is the one left out.
    expect(out.map((r) => r.exerciseName)).toEqual(["B", "C", "D", "E"]);
    // A date tie at the cut is broken by name: the earlier name stays.
    expect(
      pickRecentBests(
        ["Z", "Y", "X", "W", "V"].map((exerciseName) => ({
          exerciseName,
          dateIso: "2026-12-01",
        })),
      ).map((r) => r.exerciseName),
    ).toEqual(["V", "W", "X", "Y"]);
    for (const r of out) expect(Object.keys(r)).toEqual(["exerciseName"]);
    expect(pickRecentBests([])).toEqual([]);
  });
});

describe("bestsWindow: 30 whole days, ending yesterday", () => {
  it("is [today − 30, today − 1]", () => {
    expect(bestsWindow("2026-12-14")).toEqual({
      fromIso: "2026-11-14",
      toIso: "2026-12-13",
    });
    expect(bestsWindow("2026-03-01")).toEqual({
      fromIso: "2026-01-30",
      toIso: "2026-02-28",
    });
  });
});

describe("blockWeek (B's clamp)", () => {
  it("is null before the start date", () => {
    expect(blockWeek("2026-12-15", 6, "2026-12-14")).toBeNull();
  });
  it("is week 1 on the start date and through day 7", () => {
    expect(blockWeek("2026-12-01", 6, "2026-12-01")).toBe(1);
    expect(blockWeek("2026-12-01", 6, "2026-12-07")).toBe(1);
    expect(blockWeek("2026-12-01", 6, "2026-12-08")).toBe(2);
  });
  it("counts the middle weeks and clamps past the planned end", () => {
    expect(blockWeek("2026-11-01", 6, "2026-11-17")).toBe(3);
    expect(blockWeek("2026-11-01", 6, "2026-12-12")).toBe(6);
    expect(blockWeek("2026-09-01", 6, "2026-12-14")).toBe(6);
  });
  it("refuses a block with no weeks", () => {
    expect(blockWeek("2026-12-01", 0, "2026-12-03")).toBeNull();
  });
});

describe("the omission rule and the projection (RD-C-10, §8.4 step 7)", () => {
  const all = new Set<ShowcaseCategory>(SHOWCASE_CATEGORIES);
  const full: ShowcaseDto = {
    recentBests: [{ exerciseName: "Bench Press" }],
    workoutCount: 12,
    currentBlock: { week: 3, weeks: 6 },
  };

  it("isShowcaseEmpty is true only with nothing to show", () => {
    expect(isShowcaseEmpty({})).toBe(true);
    expect(isShowcaseEmpty({ recentBests: [] })).toBe(true);
    expect(isShowcaseEmpty({ workoutCount: 1 })).toBe(false);
    expect(isShowcaseEmpty({ currentBlock: { week: 1, weeks: 4 } })).toBe(
      false,
    );
    expect(isShowcaseEmpty(full)).toBe(false);
  });

  it("keeps only the given categories", () => {
    expect(projectShowcase(full, all)).toEqual(full);
    expect(projectShowcase(full, new Set(["workout_count"]))).toEqual({
      workoutCount: 12,
    });
    expect(projectShowcase(full, new Set())).toEqual({});
  });

  it("drops every key outside the allowlist, at every level", () => {
    const leaky = {
      recentBests: [
        {
          exerciseName: "Bench Press",
          weightLbs: 315,
          reps: 5,
          dateIso: "2026-12-01",
          exerciseId: "x",
        },
      ],
      workoutCount: 12,
      currentBlock: { week: 3, weeks: 6, name: "Canary Block", startDate: "x" },
      gym: "Canary Gym",
      userId: "secret",
    } as unknown as ShowcaseDto;
    const out = projectShowcase(leaky, all);
    expect(JSON.parse(JSON.stringify(out))).toEqual(full);
    expect(Object.keys(out.currentBlock ?? {}).sort()).toEqual([
      "week",
      "weeks",
    ]);
    expect(JSON.stringify(out)).not.toMatch(/Canary|315|secret|name"/);
  });

  it("omits an empty or invalid category instead of answering zero", () => {
    expect(
      projectShowcase(
        {
          recentBests: [],
          workoutCount: 0,
          currentBlock: { week: 0, weeks: 6 },
        },
        all,
      ),
    ).toEqual({});
    expect(
      projectShowcase({ currentBlock: { week: 7, weeks: 6 } }, all),
    ).toEqual({});
    expect(projectShowcase({ workoutCount: 1.5 }, all)).toEqual({});
  });

  it("caps the lift names at four", () => {
    const five = ["A", "B", "C", "D", "E"].map((exerciseName) => ({
      exerciseName,
    }));
    expect(projectShowcase({ recentBests: five }, all).recentBests).toEqual(
      five.slice(0, 4),
    );
  });
});

describe("startOfDayInZone: the owner's startOfToday (RD-C-51)", () => {
  it("is the zone's midnight as an instant", () => {
    expect(startOfDayInZone("2026-12-14", "UTC").toISOString()).toBe(
      "2026-12-14T00:00:00.000Z",
    );
    expect(
      startOfDayInZone("2026-12-14", "America/Chicago").toISOString(),
    ).toBe("2026-12-14T06:00:00.000Z");
    expect(startOfDayInZone("2026-12-14", "Asia/Tokyo").toISOString()).toBe(
      "2026-12-13T15:00:00.000Z",
    );
    expect(
      startOfDayInZone("2026-12-14", "Pacific/Kiritimati").toISOString(),
    ).toBe("2026-12-13T10:00:00.000Z");
    expect(
      startOfDayInZone("2026-12-14", "Pacific/Pago_Pago").toISOString(),
    ).toBe("2026-12-14T11:00:00.000Z");
  });

  it("is the first instant of the date in every zone, daylight-saving days included", () => {
    const zones = [
      "UTC",
      "America/New_York",
      "America/Chicago",
      "America/Santiago",
      "America/Havana",
      "Europe/London",
      "Australia/Lord_Howe",
      "Asia/Kolkata",
      "Asia/Kathmandu",
      "Pacific/Chatham",
    ];
    const dates = [
      "2026-03-08",
      "2026-03-09",
      "2026-03-29",
      "2026-04-05",
      "2026-09-06",
      "2026-10-04",
      "2026-10-25",
      "2026-11-01",
      "2026-12-14",
    ];
    for (const zone of zones)
      for (const iso of dates) {
        const start = startOfDayInZone(iso, zone);
        expect([zone, iso, isoDateInZone(start, zone)]).toEqual([
          zone,
          iso,
          iso,
        ]);
        expect([
          zone,
          iso,
          isoDateInZone(new Date(start.getTime() - 1), zone),
        ]).toEqual([zone, iso, addDays(iso, -1)]);
      }
  });

  it("refuses a value that is not a date", () => {
    expect(() => startOfDayInZone("2026-02-30", "UTC")).toThrow();
  });
});
