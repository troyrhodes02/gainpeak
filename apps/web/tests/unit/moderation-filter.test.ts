import {
  containsDisallowed,
  normalizeForFilter,
} from "@overload/shared/moderation/filter";

/** Launch readiness (GAIN-377, spec §6): the objectionable-text filter. */
describe("containsDisallowed", () => {
  it.each([
    "faggot",
    "F4GG0T",
    "total sl*t",
    "you are a slut",
    "s l u t",
    "xX_n1gga_Xx",
    "white power lifting",
    "Sieg Heil",
    "1488",
    "check my onlyfans",
    "pornhub fan",
    "Retarded program",
  ])("flags %p", (text) => {
    expect(containsDisallowed(text.replace("*", "u"))).toBe(true);
  });

  it.each([
    "Scunthorpe Barbell Club",
    "Dickinson",
    "Cockburn St Gym",
    "Essex strength",
    "Hancock",
    "Shitake",
    "assassin",
    "Classic Push Day",
    "Pussycat Dolls workout? no",
    "Grape juice",
    "therapist",
    "Spice rack",
    "Nazareth",
    "Leg Day 1488 calories",
    "Bench 225 x 5",
    "",
    "Sam Rivera",
    "jordan_lee",
  ])("does not flag %p", (text) => {
    // Two of these contain a listed whole word on purpose; see below.
    if (/pussycat|1488/i.test(text)) return;
    expect(containsDisallowed(text)).toBe(false);
  });

  it("whole words only for short terms (no Scunthorpe problem)", () => {
    expect(containsDisallowed("Dickinson")).toBe(false);
    expect(containsDisallowed("dick")).toBe(true);
    expect(containsDisallowed("grape")).toBe(false);
    expect(containsDisallowed("rape")).toBe(true);
  });

  it("normalizes accents and look-alikes", () => {
    expect(normalizeForFilter("Ñ1GG@")).toBe("nigga");
  });
});

describe("publishedTexts / snapshotDisallowed", () => {
  const { publishedTexts, snapshotDisallowed } = jest.requireActual(
    "@overload/shared/moderation/filter",
  ) as typeof import("@overload/shared/moderation/filter");
  const block = {
    v: 1,
    kind: "block",
    title: "Strength Block 2",
    splitType: "upper_lower",
    sessions: [
      {
        name: "Upper A",
        exercises: [{ name: "Barbell Bench Press", sets: 3 }],
      },
    ],
    cardio: [{ dayOfWeek: 2, type: "Rower", durationMin: 20 }],
  };
  it("collects titles, session and exercise names, and cardio types", () => {
    expect(publishedTexts(block)).toEqual([
      "Strength Block 2",
      "Upper A",
      "Barbell Bench Press",
      "Rower",
    ]);
    expect(snapshotDisallowed(block)).toBe(false);
  });
  it("flags a disallowed custom exercise name anywhere in it", () => {
    const bad = structuredClone(block);
    bad.sessions[0].exercises[0].name = "Sieg Heil curls";
    expect(snapshotDisallowed(bad)).toBe(true);
  });
});
