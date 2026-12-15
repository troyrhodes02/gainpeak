/**
 * Overload 2.0 C (spec §7.1, §15; design §6; RD-C-56, RD-C-65): the words,
 * pinned to the design, and every one free of iPhone purchase words (A6).
 * No line promises more privacy than the showcase gives, and none describes
 * a block's name, a weight, reps or a date as shown.
 */
import { assertIphoneWords } from "@overload/shared/billing/iphone-words";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { SHOWCASE_CATEGORIES } from "@overload/shared/profile/showcase";
import { VISIBILITY_COPY } from "@overload/shared/profile/visibility-copy";
import { SETTINGS_COPY } from "@overload/shared/settings/rows";

/** Every string the copy holds, functions called with sample arguments. */
function allStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (typeof value === "function") {
    const out = (value as (...a: unknown[]) => unknown)("Jordan Lee", 6);
    return allStrings(out);
  }
  if (Array.isArray(value)) return value.flatMap(allStrings);
  if (value && typeof value === "object")
    return Object.values(value).flatMap(allStrings);
  return [];
}

describe("VISIBILITY_COPY is design §6's words", () => {
  it("one row per approved category, with exactly what a friend sees", () => {
    expect(Object.keys(VISIBILITY_COPY.rows).sort()).toEqual(
      [...SHOWCASE_CATEGORIES].sort(),
    );
    expect(VISIBILITY_COPY.rows).toEqual({
      recent_bests: {
        title: "New best sets",
        help: "Lifts where you set a new best set in the 30 days before today. Lift names only, never weights or reps.",
      },
      workout_count: {
        title: "Workout count",
        help: "How many workouts you've finished, as one number. A workout you finish today counts from tomorrow.",
      },
      current_block: {
        title: "Current block week",
        help: "Which week of your active block you're in, like “Week 3 of 6”. Never its name, sessions or exercises.",
      },
    });
    expect(VISIBILITY_COPY.rowOrder).toEqual([
      "recent_bests",
      "current_block",
      "workout_count",
    ]);
  });

  it("the controls, states and footer", () => {
    expect(VISIBILITY_COPY.sectionLabel).toBe("Shown to friends");
    expect([VISIBILITY_COPY.onlyMe, VISIBILITY_COPY.friends]).toEqual([
      "Only me",
      "Friends",
    ]);
    expect(VISIBILITY_COPY.controlLabel("New best sets")).toBe(
      "New best sets, shown to",
    );
    expect(VISIBILITY_COPY.saving).toBe("Saving…");
    expect(VISIBILITY_COPY.saved).toBe("Saved");
    expect(VISIBILITY_COPY.saveFailed).toBe("Couldn't save. Try again.");
    expect(VISIBILITY_COPY.loadFailed).toBe(
      "Couldn't load what you show friends.",
    );
    expect(VISIBILITY_COPY.footer).toEqual({
      strong: "Only me until you change it.",
      rest: "Only your friends see what you turn on, never anyone else, and nothing beyond what each row says.",
    });
    expect(VISIBILITY_COPY.seeWhatFriendsSee).toBe("See what friends see");
  });

  it("a friend's section and the shown-because note", () => {
    expect(VISIBILITY_COPY.shownBy("Jordan Lee")).toBe("Shown by Jordan Lee");
    expect(VISIBILITY_COPY.blockWeek(4, 6)).toBe("Week 4 of 6");
    expect(VISIBILITY_COPY.workoutCount(1)).toBe("1 workout");
    expect(VISIBILITY_COPY.workoutCount(86)).toBe("86 workouts");
    expect(VISIBILITY_COPY.finishedBeforeToday).toBe("Finished before today");
    expect(VISIBILITY_COPY.bestsWindow).toBe("In the 30 days before today");
    expect(VISIBILITY_COPY.shownBecause("Jordan Lee")).toEqual({
      strong: "Shown because Jordan Lee chose to show it to friends.",
      rest: "Nothing else about their training is shown.",
    });
    expect(VISIBILITY_COPY.friendLoadFailed("Jordan Lee")).toBe(
      "Couldn't load what Jordan Lee shows friends.",
    );
  });

  it("What friends see on your own profile", () => {
    expect(VISIBILITY_COPY.whatFriendsSee).toBe("What friends see");
    expect(VISIBILITY_COPY.nothingShown).toEqual({
      strong: "Friends see your name, username and bio.",
      rest: "Nothing about your training is shown.",
    });
    expect(VISIBILITY_COPY.previewLoadFailed).toBe(
      "Couldn't load what friends see.",
    );
  });

  it("what is spoken (design §10)", () => {
    expect(VISIBILITY_COPY.savedSpoken("New best sets", "friends")).toBe(
      "New best sets: shown to friends. Saved.",
    );
    expect(VISIBILITY_COPY.savedSpoken("Workout count", "only_me")).toBe(
      "Workout count: only me. Saved.",
    );
    expect(VISIBILITY_COPY.bestSpoken("Romanian Deadlift")).toBe(
      "New best set: Romanian Deadlift, in the 30 days before today",
    );
    expect(VISIBILITY_COPY.blockSpoken(4, 6)).toBe(
      "Current block: week 4 of 6",
    );
    expect(VISIBILITY_COPY.countSpoken(86)).toBe("86 workouts finished");
    expect(VISIBILITY_COPY.countSpoken(1)).toBe("1 workout finished");
  });

  it("no line says the training is never shown to friends (RD-C-56)", () => {
    for (const s of allStrings(VISIBILITY_COPY)) {
      expect(s).not.toMatch(
        /never shown, even to friends|shares nothing about your training|Training always stays private/i,
      );
      // Nothing describes a block's name, a weight or a date as shown.
      expect(s).not.toMatch(/block name|its name is shown|\blbs?\b|\bkg\b/i);
    }
  });

  it("every string passes the iPhone purchase-word guard (A6)", () => {
    const strings = allStrings(VISIBILITY_COPY);
    expect(strings.length).toBeGreaterThan(25);
    for (const s of strings) expect(() => assertIphoneWords(s)).not.toThrow();
  });
});

/**
 * Overload 2.0 C PR 2 (spec §7.1; RD-C-30, RD-C-56, RD-C-69, RD-C-78): the
 * shipped lines the clients draw on the surfaces this PR changes, rewritten
 * so none claims friends never see your training. `ownerNote` is the
 * iPhone's until C PR 3 draws What friends see there; it says nothing about
 * a card. (The tour's step, Help and the release note change in C PR 4.)
 */
describe("the rewritten shipped lines (spec §7.1)", () => {
  const WEB_LINES = {
    privacyIntro: SETTINGS_COPY.privacyIntro,
    privacyLine: PROFILE_COPY.privacyLine("Jordan Lee"),
    incomingNote: PROFILE_COPY.incomingNote("Tess Ng"),
    ownerNote: PROFILE_COPY.ownerNote,
    ownerNoteShowcase: PROFILE_COPY.ownerNoteShowcase,
    noFriendsBody: PROFILE_COPY.noFriendsBody,
  };

  it("are spec §7.1's words", () => {
    expect(WEB_LINES).toEqual({
      privacyIntro:
        "What other Overload users see: your username, and the name and bio you add here. Friends also see anything you choose to show them below.",
      privacyLine: {
        strong: "Jordan Lee's training stays private.",
        rest: "Friends see a name, username and bio, and only what each person chooses to show them.",
      },
      incomingNote:
        "Tess Ng wants to be friends. Friends see only what you choose to show them.",
      ownerNote: {
        strong: "Only you see Highlights, Blocks and Workouts.",
        rest: "Friends see your name, username and bio, and only what you choose to show them.",
      },
      ownerNoteShowcase: {
        strong: "Only you see Highlights, Blocks and Workouts.",
        rest: "What friends see is shown above.",
        restWide: "What friends see is shown here.",
      },
      noFriendsBody:
        "Friends can send each other workouts and blocks, and see only what each of you chooses to show.",
    });
  });

  it("none says friends never see your training, and each passes the iPhone word guard", () => {
    const strings = allStrings(WEB_LINES);
    expect(strings.length).toBe(10);
    for (const s of strings) {
      expect(s).not.toMatch(
        /never your training|never shown, even to friends|shares nothing about your training|Training always stays private|never see your training/i,
      );
      expect(() => assertIphoneWords(s)).not.toThrow();
    }
  });
});
