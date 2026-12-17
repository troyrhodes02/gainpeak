import { PRICE_DISPLAY, TRIAL_DURATION_DAYS } from "@/lib/billing/config";
import { FREE_PRO_PERIOD_NOTE } from "@overload/shared/billing/copy";
import {
  EVERYTHING_IN_FREE,
  FREE_FEATURES,
  proFeatures,
} from "@overload/shared/billing/features";

/**
 * The public pages' words (design doc §6; spec RD-14). Kept in one module so
 * the marketing-truth review runs over every public sentence: the banned-
 * phrase check and the shipped-capability check in tests read this file.
 * The landing's words are Overload 2.0 D's (design §5); each claim maps to a
 * row of the claim ledger (`lib/marketing/claims.ts`, spec §7), and the
 * owner may still change wording in review (OQ-D-5).
 *
 * Rules: one concrete claim per section; no invented numbers, testimonials,
 * or ratings; no exclamation marks; Pro names only capabilities the code
 * gates today (progression_insights, e1rm_trends, exercise_history_
 * intelligence) — never plan import, which has not shipped.
 */

/**
 * How the trial works, said once and plainly (OVE-118, owner feedback on the
 * Workout Logging Refinements trial-wording chore). Every new account starts
 * on Pro for TRIAL_DURATION_DAYS automatically, with no card; the lifter may
 * subscribe during the trial; at the end they either subscribe or the account
 * moves to Free on its own. Copy only: no billing, trial, or entitlement
 * behavior depends on these strings, and the numbers come from the billing
 * display constants.
 *
 * Anything that offers a way to pay has a `billingOff` wording, used while
 * Pro subscriptions are not on sale (the public pages never promise a
 * purchase that can't be made).
 */
export const TRIAL = {
  title: `Every new account starts with ${TRIAL_DURATION_DAYS} days of Pro, free`,
  intro:
    "It starts on its own when you sign up. There's no credit card to enter and nothing to cancel.",
  steps: [
    {
      title: `Days 1 to ${TRIAL_DURATION_DAYS}: Pro, free`,
      body: "Every Pro feature is on from your first workout: the calls, the reasons behind them, and the trends.",
    },
    {
      title: "Upgrade any time",
      body: `Like it already? Subscribe to Pro during the trial, for ${PRICE_DISPLAY.monthly} a month or ${PRICE_DISPLAY.annual} a year.`,
      billingOff:
        "Pro subscriptions aren't on sale yet. When they are, you can subscribe during the trial or after it.",
      freeProPeriod:
        "Paid subscriptions are temporarily unavailable. Pro is currently included for everyone at no charge.",
    },
    {
      title: `Day ${TRIAL_DURATION_DAYS}: your call`,
      body: "Subscribe to keep Pro, or do nothing and your account moves to Free on its own. Nothing you logged is deleted.",
      billingOff:
        "Your account moves to Free on its own. Nothing you logged is deleted.",
      freeProPeriod:
        "While Pro is included for everyone, your account keeps Pro when the trial ends. Nothing you logged is deleted.",
    },
  ],
} as const;

/** The short trial note under the landing page's call to action. */
export const TRIAL_NOTE_TEXT = `Every new account gets ${TRIAL_DURATION_DAYS} days of Pro, free. No credit card needed.`;

/**
 * The landing's words (Overload 2.0 D, design §5; spec §8.3, RD-D-11). Each
 * sentence that asserts something about the product carries the claim-ledger
 * rows it depends on (`claims`, ids from `CLAIM_LEDGER` in
 * `lib/marketing/claims.ts`, spec §7), so a claim cannot drift without a test
 * or a ledger change. Labels are uppercase by style, not by text.
 */
export const HERO = {
  label: "Progress · Hold · Deload",
  title: "You logged the reps. Know what to do next.",
  body: "GainPeak reads each set you log against the plan you wrote, then makes the call for every lift: go up, hold, or back off.",
  /** Under the Today pair, in every case (spec §9.5). */
  caption: "Example data from a demo account.",
  claims: ["C1", "C2"],
} as const;

export type LandingSectionId =
  | "today"
  | "call"
  | "log"
  | "gyms"
  | "friends"
  | "help"
  | "boundary"
  | "plans"
  | "platforms";

/** The six shipped web articles the landing links (RD-D-66). A typo is a type error. */
export type LandingHelpArticleId =
  | "progress-spotlight"
  | "how-calls-work"
  | "edit-a-finished-workout"
  | "gym-specific-weights"
  | "what-friends-can-see"
  | "iphone-and-web";

export type LandingSection = {
  id: LandingSectionId;
  /** SectionLabel, uppercase by style, not by text. */
  label: string;
  title: string;
  /** The Pro chip beside the label. */
  pro: boolean;
  paragraphs: readonly string[];
  /** A section's Help link (RD-D-66). The Help section's "Browse Help & guides" button is separate and goes to /help. */
  help: { label: string; article: LandingHelpArticleId } | null;
  /** Ledger rows this section's words carry (lib/marketing/claims.ts). */
  claims: readonly string[];
};

export const LANDING_SECTIONS: Record<LandingSectionId, LandingSection> = {
  today: {
    id: "today",
    label: "Today",
    title: "Your block, your week and today's workout, in one look.",
    pro: false,
    paragraphs: [
      "Today shows which week of your block you're in, when the deload week comes, and the workout that's up. Under it, the Progress Spotlight features one lift: its best set on Free, plus its trend and call with Pro.",
    ],
    help: { label: "The Progress Spotlight", article: "progress-spotlight" },
    claims: ["C3", "C4"],
  },
  call: {
    id: "call",
    label: "The call",
    title: "The call, and the reason.",
    pro: true,
    paragraphs: [
      "“Ready to go up” comes with the weight to try and the sets that earned it. A hold says what's left to earn. A deload says where the sets fell short.",
      "GainPeak never changes your plan or your weights for you.",
    ],
    help: { label: "How calls work", article: "how-calls-work" },
    claims: ["C5", "C6"],
  },
  log: {
    id: "log",
    label: "The log",
    title: "Every set, kept as you logged it.",
    pro: false,
    paragraphs: [
      // RD-D-49: Edit workout changes logged values when the lifter saves, so
      // the sentence never says "overwritten".
      "Enter the weight and reps right in the exercise card, with last time's sets beside them. Add an exercise to today's workout without changing your plan. Fix a finished workout later from History: nothing changes until you save, and nothing is deleted.",
    ],
    help: {
      label: "Fix a finished workout",
      article: "edit-a-finished-workout",
    },
    claims: ["C7", "C8", "C9"],
  },
  gyms: {
    id: "gyms",
    label: "Per gym",
    title: "Machines aren't universal.",
    pro: false,
    paragraphs: [
      "The same machine takes a different load from one place to the next, so machine and cable weights are tracked per gym. Barbells and dumbbells stay the same everywhere.",
    ],
    help: { label: "Gym-specific weights", article: "gym-specific-weights" },
    claims: ["C10"],
  },
  friends: {
    id: "friends",
    label: "Friends",
    title: "Train with friends, privately.",
    pro: false,
    paragraphs: [
      "Send a friend a workout or a whole block. They get their own copy to train from, never your weights, reps or history. Turn a reached goal or a new best set into a progress card and share it where you like.",
    ],
    help: { label: "What friends can see", article: "what-friends-can-see" },
    // C13 and C14 are the privacy line (PRIVACY_LINE), shown in this section.
    claims: ["C11", "C12", "C13", "C14"],
  },
  help: {
    id: "help",
    label: "Help",
    title: "Answers inside the app.",
    pro: false,
    paragraphs: [
      "Search Help & guides in your own words, follow a short how-to that links straight to the screen, or replay a short tour. In a workout, the ? beside a call explains it without leaving your set.",
    ],
    help: null,
    claims: ["C15"],
  },
  boundary: {
    id: "boundary",
    label: "The boundary",
    title: "What GainPeak won't do.",
    pro: false,
    paragraphs: [
      "It won't write your program, coach you, or run ads. You build the plan; GainPeak keeps the record and makes the load call inside it.",
      "Private by default: nothing you log is shown to anyone unless you choose to.",
    ],
    help: null,
    claims: ["C16", "C17"],
  },
  plans: {
    id: "plans",
    label: "Plans",
    title: "Logging is free. The call is Pro.",
    pro: false,
    paragraphs: ["Everything you enter stays yours on either plan."],
    help: null,
    claims: ["C18", "C19", "C20"],
  },
  platforms: {
    id: "platforms",
    label: "Where it runs",
    title: "On the web, and in a private iPhone beta.",
    pro: false,
    paragraphs: [
      // RD-D-12, RD-D-13: a private beta, no store, no install, no Android.
      "GainPeak works in any modern browser, on your phone or at your desk. An iPhone app is in a private beta for invited testers through Apple's TestFlight. It isn't on the App Store.",
      // RD-D-50: "Plans" alone could mean training plans.
      "One account works in both, and everything you log shows up on each. Your Free or Pro plan and billing are managed on the website.",
    ],
    help: {
      label: "Use GainPeak on iPhone and the web",
      article: "iphone-and-web",
    },
    claims: ["C21", "C22", "C23", "C24"],
  },
};

/**
 * The effort band between "The call" and "Every set" (GainPeak 2.0 E7;
 * design.md §9): a heading and one line over a photograph, no label. It
 * restates the hero's claim (C1) and makes no new one.
 */
export const EFFORT_BAND = {
  id: "effort",
  title: "The work is yours.",
  body: "Log every set. GainPeak reads it, lift by lift.",
  claims: ["C1"],
} as const;

/** The section order on the page (design §5.12), between the hero and the closing call to action. */
export const LANDING_SECTION_ORDER: readonly LandingSectionId[] = [
  "today",
  "call",
  "log",
  "gyms",
  "friends",
  "help",
  "boundary",
  "plans",
  "platforms",
];

/** The Friends section's privacy line (RD-D-14; Phase C's three categories). */
export const PRIVACY_LINE = {
  title: "Your training stays private. You choose what friends see.",
  body: "Friends see your username, display name and bio, and only what you turn on: the names of lifts with a new best set, your workout count, or your block's week. Each starts at Only me.",
} as const;

/** The per-gym line, the workout card's own words (RD-D-16). */
export const GYM_LINE = "Machine weight is kept per gym";

/** The Help section's button to the Help home. */
export const HELP_BROWSE = "Browse Help & guides";

/** The Free card's line on the landing, and the link to the prices. */
export const LANDING_PLANS = {
  freeNote: "Free forever.",
  seePricing: "See pricing",
} as const;

/** The Pro card's line while billing is off, on the landing only (RD-D-51): the landing shows no prices. */
export const LANDING_NOT_ON_SALE = "Pro subscriptions aren't on sale yet.";

/** The public changelog's empty state (RD-D-35). */
export const CHANGELOG_EMPTY = {
  title: "No public release notes yet.",
  body: "Signed in, you'll find every update to GainPeak in the app under What's New.",
} as const;

/**
 * The closing call to action (design §5.11). The wording is
 * availability-neutral: the actual button and its note come from the
 * server-resolved ModeCta, which is the only place that says whether anyone
 * can join, so this copy never claims the product is open.
 */
export const FINAL_CTA = {
  label: "Get started",
  title: "Log the work. Get the call.",
  body: "GainPeak keeps every set you log and, on Pro, tells you whether to progress, hold, or deload, on the plan you wrote, at the gym you're in.",
  claims: ["C25"],
} as const;

/** Pricing (design doc Screen 2). Prices come from the display constants. */
export const PRICING = {
  title: "Free to log. Pro to decide.",
  intro: "Everything you enter stays yours on either plan.",
  monthly: PRICE_DISPLAY.monthly,
  annual: PRICE_DISPLAY.annual,
  /** $39.99 / 12, shown as "about". */
  annualPerMonth: "$3.33",
  /** Workout Logging Refinements RD-10: the approved trial sentence, verbatim. */
  /** Under the Free card's price: where an account lands after the trial. */
  freeCardNote:
    "Free forever. Your account moves here when the trial ends, unless you've subscribed.",
  freeCardNoteBillingOff:
    "Free forever. Your account moves here when the trial ends.",
  freeCardNoteFreeProPeriod:
    "Free forever. While Pro is included for everyone, every account has Pro.",
  /** Under the Pro card's price. */
  proCardNote: `Free for your first ${TRIAL_DURATION_DAYS} days.`,
  notOnSale:
    "Pro subscriptions aren't on sale yet. These are the prices when they are.",
  /** The free-Pro period (OVE-266): the Pro card's badge and line. */
  includedBadge: "Included for everyone right now",
  freeProPeriod: FREE_PRO_PERIOD_NOTE,
} as const;

/**
 * The public plan lists (Overload 2.0 A6, spec §7.2; RD-A6-2, RD-A6-16): the
 * shared lists, in the words these pages have always shown. Import is never
 * listed here, because it is off in Production.
 */
export { FREE_FEATURES };

export const PRO_FEATURES: readonly string[] = [
  EVERYTHING_IN_FREE,
  ...proFeatures({ client: "web", planImport: false }),
];

/**
 * The pricing questions (OVE-118). `aBillingOff`, when present, replaces the
 * answer while Pro subscriptions are not on sale.
 */
export const PRICING_FAQ: readonly {
  q: string;
  a: string;
  aBillingOff?: string;
  /** The free-Pro period's wording (OVE-266), where the answer changes. */
  aFreeProPeriod?: string;
}[] = [
  {
    q: "How does the free trial work?",
    a: `Every new account gets Pro for ${TRIAL_DURATION_DAYS} days, starting automatically when you sign up. You don't enter a credit card, and there's nothing to cancel.`,
  },
  {
    q: "Can I upgrade before the trial ends?",
    a: "Yes. Subscribe from Plan & Billing whenever you like. Paid billing starts that day, and the rest of the free trial isn't added on.",
    aBillingOff:
      "Not yet: Pro subscriptions aren't on sale. When they are, you'll be able to subscribe during the trial or after it.",
    aFreeProPeriod:
      "Not right now. Pro is currently included for everyone at no charge, and paid subscriptions are temporarily unavailable.",
  },
  {
    q: "What happens when the trial ends?",
    a: "If you haven't subscribed, your account moves to Free on its own. Your plans, history, goals, and export stay. The calls and trends are Pro.",
    aFreeProPeriod:
      "While Pro is included for everyone, nothing changes: your account keeps Pro. Your plans, history, goals, and export stay either way.",
  },
  {
    q: "What if I stop paying?",
    a: "Your account moves to Free. Nothing you logged is deleted, and logging never stops.",
  },
  {
    q: "Can I take my data with me?",
    a: "Yes. Export everything from Settings, any time, on either plan.",
  },
];

/** Phrases the public pages must never use (design doc §6 review check). */
export const BANNED_PHRASES = [
  "unlock your potential",
  "revolutioniz",
  "train smarter",
  "game-changing",
  "game changing",
  "supercharge",
  "unleash",
  "the ultimate",
  "crush your goals",
  "powerful analytics",
  "at your fingertips",
  "ai-powered",
  "ai-driven",
  "ai coach",
  "seamless",
  "next-level",
  "transform your",
  "join thousands",
  "lifters trust",
  "plan import",
] as const;
