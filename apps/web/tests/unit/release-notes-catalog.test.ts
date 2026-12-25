import {
  formatReleaseDate,
  isReleaseDate,
  orderedReleaseNotes,
  ReleaseNotesError,
  toReleaseNoteView,
  validateReleaseNotes,
  type ReleaseNoteEntry,
} from "@overload/shared/release-notes/catalog";
import { RELEASE_NOTES } from "@overload/shared/release-notes/entries";
import {
  assertIphoneWords,
  iphoneWordProblems,
} from "@overload/shared/billing/iphone-words";
import { OVERLOAD_2_NOTE_ID } from "@overload/shared/help/invitation";

/**
 * What's New — the release-note content contract (spec §8, §12; R5–R7, R25).
 * The first test is the CI gate for every future entry: the repository's own
 * RELEASE_NOTES must satisfy the contract, or the build fails.
 */

const entry = (over: Partial<ReleaseNoteEntry> = {}): ReleaseNoteEntry => ({
  id: "2026-11-03-faster-logging",
  date: "2026-11-03",
  title: "Logging is faster",
  body: "Your last weight is filled in, and you can repeat it across sets with one tap.",
  significant: true,
  audience: "internal",
  ...over,
});

function problems(entries: ReleaseNoteEntry[]): string[] {
  try {
    validateReleaseNotes(entries);
    return [];
  } catch (error) {
    expect(error).toBeInstanceOf(ReleaseNotesError);
    return [...(error as ReleaseNotesError).problems];
  }
}

it("the repository's RELEASE_NOTES satisfies the content contract", () => {
  expect(() => validateReleaseNotes(RELEASE_NOTES)).not.toThrow();
  expect(orderedReleaseNotes()).toBe(orderedReleaseNotes());
  expect(orderedReleaseNotes()).toEqual(RELEASE_NOTES);
});

// GainPeak 2.0 release A (GAIN-375; O2-D runbook §4 step 3, RD-D-61): the
// web, the API and the migrations reach Production before the new TestFlight
// build, so the iPhone-facing 2.0 notes are held for release B and only the
// Help & guides note ships, re-dated to the release day. Release B restores
// the held notes (re-dated) and, with the sync back to staging, the tests
// that pin their words (staging's versions of the A4, A6, B and C cases).
const HELD_FOR_RELEASE_B = [
  "2026-12-17-find-any-workout",
  "2026-12-17-weight-units",
  "2026-12-16-gainpeak-2-0",
  "2026-12-15-choose-what-friends-see",
  "2026-12-14-your-profile-and-friends",
  "2026-12-10-clearer-free-and-pro",
  "2026-12-09-every-lift-in-history",
  "2026-12-09-iphone-plan-builder-spotlight",
  "2026-12-08-add-exercise-any-workout",
  // #460's notes for build 1.0.0 (5) (spec RD-D-60): #460 is still open.
  "2026-12-06-card-video-trim",
  "2026-12-06-workout-corrections",
] as const;

it("release A holds the iPhone-facing 2.0 notes and ships only the re-dated Help & guides note (GAIN-375, RD-D-61)", () => {
  const ids = RELEASE_NOTES.map((e) => e.id);
  for (const id of HELD_FOR_RELEASE_B) {
    expect({ id, present: ids.includes(id) }).toEqual({ id, present: false });
  }
  expect(RELEASE_NOTES[0]).toEqual({
    id: OVERLOAD_2_NOTE_ID,
    date: OVERLOAD_2_NOTE_ID.slice(0, 10),
    title: "Help & guides",
    body: "Help & guides is on the web: open ? on You to search in your own words, follow short guides with links into the app, or replay a short tour. It comes to iPhone with the next TestFlight build.",
    significant: false,
    audience: "internal",
  });
  // The next entry is the last one Production already published.
  expect(RELEASE_NOTES[1].id).toBe("2026-12-06-progress-cards");
});

it("no release note says friends never see your training (O2-C, RD-C-56)", () => {
  for (const e of RELEASE_NOTES) {
    expect([
      e.id,
      /never see your training|shares nothing about your training/i.test(
        e.body,
      ),
    ]).toEqual([e.id, false]);
  }
});

it("every release note passes the iPhone purchase-word guard", () => {
  // Every entry reaches the iPhone's What's New through GET /release-notes
  // (A6 PR 7, RD-A6-125). 2026-11-04-public-changelog was corrected in place.
  const failing = RELEASE_NOTES.filter(
    (e) => iphoneWordProblems(`${e.title}\n${e.body}`).length > 0,
  ).map((e) => e.id);
  expect(failing).toEqual([]);
});

it("a valid newest-first list passes unchanged, file order kept on a shared date", () => {
  const list = [
    entry({ id: "2026-12-01-history", date: "2026-12-01" }),
    entry({ id: "2026-11-03-b", date: "2026-11-03", significant: false }),
    entry({ id: "2026-11-03-a", date: "2026-11-03" }),
  ];
  expect(orderedReleaseNotes(list)).toBe(list);
  expect(orderedReleaseNotes(list).map((e) => e.id)).toEqual([
    "2026-12-01-history",
    "2026-11-03-b",
    "2026-11-03-a",
  ]);
});

it.each([
  ["Upper-Case"],
  ["has space"],
  ["trailing-"],
  ["-leading"],
  ["double--dash"],
  [`a${"-b".repeat(40)}`],
  [""],
])("rejects the id %p", (id) => {
  expect(problems([entry({ id })]).join()).toContain("kebab-case slug");
});

it("rejects a duplicate id", () => {
  expect(problems([entry(), entry()]).join()).toContain("more than once");
});

it.each([
  "2026-13-01",
  "2026-02-30",
  "2025-02-29",
  "26-11-03",
  "2026-1-3",
  "",
  "2026-11-03T00:00",
])("rejects the date %p", (date) => {
  expect(problems([entry({ date })]).join()).toContain("real date");
});

it("accepts a leap day, and only a real one", () => {
  expect(isReleaseDate("2028-02-29")).toBe(true);
  expect(isReleaseDate("2000-02-29")).toBe(true);
  expect(isReleaseDate("2100-02-29")).toBe(false);
});

it("rejects a list that is not newest first", () => {
  const list = [
    entry({ id: "older", date: "2026-11-03" }),
    entry({ id: "newer", date: "2026-12-01" }),
  ];
  expect(problems(list).join()).toContain("newest first");
});

it.each([
  [{ title: "" }, "title"],
  [{ title: "   " }, "title"],
  [{ title: "x".repeat(81) }, "title"],
  [{ title: "Two\nlines" }, "title"],
  [{ body: "" }, "body"],
  [{ body: "x".repeat(401) }, "body"],
  [{ body: "Now <b>bold</b>." }, "plain text"],
  [{ body: "See [the page](https://example.com)." }, "plain text"],
  [{ significant: "yes" as unknown as boolean }, "significant"],
  [
    { audience: "beta" as unknown as ReleaseNoteEntry["audience"] },
    'audience must be "internal" or "public"',
  ],
  [
    { audience: undefined as unknown as ReleaseNoteEntry["audience"] },
    'audience must be "internal" or "public"',
  ],
])("rejects %p", (over, message) => {
  expect(problems([entry(over)]).join()).toContain(message);
});

it("accepts both audiences", () => {
  expect(problems([entry({ audience: "internal" })])).toEqual([]);
  expect(
    problems([entry({ id: "2026-11-03-launch", audience: "public" })]),
  ).toEqual([]);
});

it("names every problem at once", () => {
  // id format, id date prefix, title, body
  expect(problems([entry({ id: "Bad", title: "", body: "<x>" })])).toHaveLength(
    4,
  );
});

it("requires the id to start with the entry's own date", () => {
  expect(problems([entry({ id: "routine-swap" })]).join()).toContain(
    "must start with its date (2026-11-03-short-name)",
  );
  expect(
    problems([entry({ id: "2026-11-04-faster-logging" })]).join(),
  ).toContain("must start with its date");
  expect(problems([entry()])).toEqual([]);
});

it("reports a missing or non-object entry instead of crashing", () => {
  const list = [
    entry(),
    null as unknown as ReleaseNoteEntry,
    "x" as unknown as ReleaseNoteEntry,
  ];
  expect(problems(list)).toEqual([
    "entry 1: must be an entry object",
    "entry 2: must be an entry object",
  ]);
});

it("formats dates with no Date, locale, or timezone involved", () => {
  expect(formatReleaseDate("2026-11-03")).toBe("Nov 3, 2026");
  expect(formatReleaseDate("2027-01-01")).toBe("Jan 1, 2027");
  expect(formatReleaseDate("2026-12-31")).toBe("Dec 31, 2026");
  expect(formatReleaseDate("2026-05-09")).toBe("May 9, 2026");
  const tz = process.env.TZ;
  process.env.TZ = "Pacific/Kiritimati";
  try {
    expect(formatReleaseDate("2026-12-31")).toBe("Dec 31, 2026");
  } finally {
    process.env.TZ = tz;
  }
});

it("the public view carries exactly id, date, title, and body", () => {
  expect(Object.keys(toReleaseNoteView(entry())).sort()).toEqual([
    "body",
    "date",
    "id",
    "title",
  ]);
});
