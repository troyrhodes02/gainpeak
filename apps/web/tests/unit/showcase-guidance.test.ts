import {
  HELP_ARTICLES,
  helpArticle,
  visibleTexts,
} from "@overload/shared/help/catalog";
import { HELP_PLATFORMS } from "@overload/shared/help/types";
import { assertIphoneWords } from "@overload/shared/billing/iphone-words";
import {
  SHOWCASE_BESTS_MAX,
  SHOWCASE_BESTS_WINDOW_DAYS,
} from "@overload/shared/profile/showcase";
import { RELEASE_NOTES } from "@overload/shared/release-notes/entries";
import {
  TOUR_CONTENT,
  TOUR_NATIVE_BODIES,
} from "@overload/shared/tour/content";

/**
 * Overload 2.0 C PR 4 (spec §7.1, §16; design §17; RD-C-31 to RD-C-33,
 * RD-C-56, RD-C-111 to RD-C-115): the guidance says exactly what shipped.
 * Friends see a person's username, display name and bio, and only the
 * categories that person set to Friends: up to four library lift names with
 * a new best set in the days before today, the count of workouts finished
 * before today, and the active block's week. Only me by default, friends
 * only, no Public, no numbers, no block name. Nothing in Help, the tour or
 * What's New may say friends see nothing, or more than that.
 */

/** Every guidance string a lifter can read, labelled by where it lives. */
function guidanceTexts(): [string, string][] {
  const out: [string, string][] = [];
  for (const a of HELP_ARTICLES) {
    for (const pl of HELP_PLATFORMS) {
      for (const t of visibleTexts(a, pl)) out.push([`help ${a.id} ${pl}`, t]);
    }
  }
  for (const s of TOUR_CONTENT) out.push([`tour ${s.id}`, s.body]);
  for (const [id, body] of Object.entries(TOUR_NATIVE_BODIES)) {
    out.push([`tour native ${id}`, body!]);
  }
  for (const e of RELEASE_NOTES) {
    out.push([`release ${e.id}`, `${e.title}\n${e.body}`]);
  }
  return out;
}

/** Claims that friends see nothing of your training, which C made untrue. */
const SEES_NOTHING = [
  /shares nothing about your training/i,
  /being friends (never|shares nothing)/i,
  /friends (still )?never see/i,
  /never shows anyone your training/i,
  /never shown to anyone else/i,
  /shows your training to no one/i,
  /no other (overload )?account can see/i,
  /training always stays private/i,
];

/**
 * Security review 2 S1 (RD-C-123): "only you" is true of Highlights, Blocks
 * and Workouts, never of your counts or best sets, which friends may see in
 * part (the workout count, new best sets' lift names). Nor may a profile be
 * described as seen only by you as a whole.
 */
const ONLY_YOU = /(only (by )?you|to you alone|yours alone)/i.source;
const COUNTS_OR_BESTS = /\b(counts?|best sets?)\b/i.source;
const ONLY_YOU_TOO_WIDE = [
  new RegExp(`${ONLY_YOU}[^.;]{0,80}${COUNTS_OR_BESTS}`, "i"),
  new RegExp(`${COUNTS_OR_BESTS}[^.;]{0,80}${ONLY_YOU}`, "i"),
  /only you see (this|it)\b/i,
  /\band only you see it\b/i,
];

/** Claims that friends (or anyone) see more than C allows. */
const SEES_MORE = [
  /friends (can )?see (your )?(weights?|reps|dates?|gyms?|goals?|sessions?|block'?s? name)/i,
  /(public|everyone|anyone) (can )?sees? (your )?(best sets|workout count|current block|block)/i,
  /shown to (everyone|anyone|the public)/i,
];

describe("no guidance says friends see nothing about your training", () => {
  it.each(SEES_NOTHING.map((re) => [String(re), re]))("%s", (_name, re) => {
    const hits = guidanceTexts()
      .filter(([, t]) => re.test(t))
      .map(([where]) => where);
    expect(hits).toEqual([]);
  });
});

describe("no guidance says your counts or best sets are seen only by you (RD-C-123)", () => {
  it.each(ONLY_YOU_TOO_WIDE.map((re) => [String(re), re]))(
    "%s",
    (_name, re) => {
      const hits = guidanceTexts()
        .filter(([, t]) => re.test(t))
        .map(([where]) => where);
      expect(hits).toEqual([]);
    },
  );

  it("the guard catches the words it replaced", () => {
    for (const old of [
      "You opens on your profile: your counts, best sets, achievements, blocks and workouts, which only you see.",
      "Everything on it comes from what you logged, and only you see it.",
      "your profile (your counts, best sets, blocks and workouts, seen only by you)",
      "your best sets, blocks and workouts, all seen only by you.",
      "Only you see this.",
    ]) {
      expect([old, ONLY_YOU_TOO_WIDE.some((re) => re.test(old))]).toEqual([
        old,
        true,
      ]);
    }
    // Highlights, Blocks and Workouts are still yours alone.
    expect(
      ONLY_YOU_TOO_WIDE.some((re) =>
        re.test("Only you see Highlights, Blocks and Workouts."),
      ),
    ).toBe(false);
  });
});

describe("no guidance says anyone sees more than Shown to friends allows", () => {
  it.each(SEES_MORE.map((re) => [String(re), re]))("%s", (_name, re) => {
    const hits = guidanceTexts()
      .filter(([, t]) => re.test(t))
      .map(([where]) => where);
    expect(hits).toEqual([]);
  });
});

describe("Choose what friends see (design §17)", () => {
  it.each(HELP_PLATFORMS)("says exactly what ships, on %s", (pl) => {
    const a = helpArticle("show-to-friends", pl)!;
    expect(a.topic).toBe("sharing");
    const t = visibleTexts(a, pl).join("\n").replace(/\*\*/g, "");
    // The three categories, by their row titles.
    expect(t).toContain("New best sets:");
    expect(t).toContain("Current block week:");
    expect(t).toContain("Workout count:");
    // Only me by default, friends only, no Public.
    expect(t).toContain("starts at Only me");
    expect(t).toContain(
      "Friend requests, strangers and blocked accounts never see any of it, and there is no public setting.",
    );
    // No numbers, no custom exercise names, no block name.
    expect(t).toContain(
      `the names of up to ${SHOWCASE_BESTS_MAX} lifts where you set a new best set in the ${SHOWCASE_BESTS_WINDOW_DAYS} days before today. Lift names only, never weights or reps, and never an exercise you added yourself.`,
    );
    expect(t).toContain("Never its name, sessions or exercises.");
    // Counted to yesterday.
    expect(t).toContain(
      "use only workouts finished before today, so a workout you finish today shows from tomorrow.",
    );
    // What friends see on You.
    expect(t).toContain("What friends see shows exactly what your friends see");
  });

  it("is linked from the articles that talk about friends and privacy", () => {
    for (const id of [
      "add-friends",
      "what-friends-can-see",
      "your-profile",
      "profile-privacy",
      "what-overload-keeps",
    ]) {
      expect([id, helpArticle(id, "web")!.related]).toEqual([
        id,
        expect.arrayContaining(["show-to-friends"]),
      ]);
    }
  });

  it("every changed string passes the iPhone purchase-word guard (A6)", () => {
    for (const id of [
      "show-to-friends",
      "add-friends",
      "what-friends-can-see",
      "your-profile",
      "profile-privacy",
      "what-overload-keeps",
      "find-your-way-around",
    ]) {
      const a = helpArticle(id, "ios")!;
      expect(() =>
        assertIphoneWords(visibleTexts(a, "ios").join("\n")),
      ).not.toThrow();
    }
    const friends = TOUR_CONTENT.find((s) => s.id === "friends")!;
    expect(() => assertIphoneWords(friends.body)).not.toThrow();
  });
});
