/**
 * The landing's screenshots and where they came from (Overload 2.0 D, spec
 * §9.3 to §9.5; RD-D-22 to RD-D-24, RD-D-29, RD-D-59). Every image is a real
 * capture of the dedicated `overload-dev` demo account, taken by the committed
 * capture script from the staging preview, never a drawing and never a real
 * lifter. A form that is `null` is not captured and is never drawn; every
 * form the landing draws is captured (PR 3; RD-D-96, RD-D-101).
 *
 * Files live under `public/marketing/screens/o2/` as
 * `<shot>-<scheme>-<form>.webp`, made by `scripts/marketing-shots/cli.ts`
 * (provenance: docs/marketing/screenshot-provenance.md). The manifest never
 * holds an email or a user id: provenance names the account only as "demo".
 * Every phone capture is a web capture at phone width, so no alt text says
 * "iPhone" (RD-D-24, RD-D-59).
 */

export type ShotId =
  | "today"
  | "spotlight"
  | "exercise"
  | "workout"
  | "history"
  | "profile"
  | "help";

export type ShotForm = "phone" | "desktop";

export type ShotImage = { src: string; width: number; height: number };

export type ShotProvenance = {
  synthetic: true;
  client: "web" | "ios";
  /** "web 390 × 844 @2x", "web 1440 × 900 @2x", or the owner's device for an iPhone capture */
  device: string;
  /** The Vercel preview deployment id, or the EAS build id + OTA group for an owner iPhone capture. */
  source: string;
  /** The staging commit captured. */
  commit: string;
  /** YYYY-MM-DD */
  capturedOn: string;
  /** App route or deep link, with ids replaced by <…> */
  route: string;
  /** Never an email or user id. */
  account: "demo";
};

export type ShotSources = {
  light: ShotImage;
  dark: ShotImage;
  provenance: ShotProvenance;
};

export type Shot = {
  id: ShotId;
  /** Describes what the screen shows, for screen readers. Never a username, an email, "Staging" or "Tester". */
  alt: string;
  phone: ShotSources | null;
  desktop: ShotSources | null;
};

/** The size each form is captured at (spec §9.3), so a pending frame reserves the same box. */
export const SHOT_SIZE: Record<ShotForm, { width: number; height: number }> = {
  phone: { width: 780, height: 1688 },
  desktop: { width: 2880, height: 1800 },
};

/**
 * Where each capture came from (spec §9.5). GainPeak 2.0 E9 (RD-E-126)
 * re-captured every shot on 2026-12-17 from the E9 branch preview (staging
 * 90567357 plus E9's week-strip ring), against overload-dev, as the
 * `gainpeak_demo_sam` demo account.
 */
function provenance(form: ShotForm, route: string): ShotProvenance {
  return {
    synthetic: true,
    client: "web",
    device: form === "phone" ? "web 390 × 844 @2x" : "web 1440 × 900 @2x",
    source: "dpl_h8wqxhUn6zbynfhZGtttJrA6i2sP",
    commit: "30edb35f1a8f14a1ceb407de213b4df5ca8a2d0b",
    capturedOn: "2026-12-17",
    route,
    account: "demo",
  };
}

function captured(shot: ShotId, form: ShotForm, route: string): ShotSources {
  const size = SHOT_SIZE[form];
  return {
    light: { src: `/marketing/screens/o2/${shot}-light-${form}.webp`, ...size },
    dark: { src: `/marketing/screens/o2/${shot}-dark-${form}.webp`, ...size },
    provenance: provenance(form, route),
  };
}

export const SHOTS: Record<ShotId, Shot> = {
  today: {
    id: "today",
    alt: "The Today screen for a demo account: Strength Block 2 at week 4 of 6, and Upper A in progress with Resume workout, a call for three of its lifts, and the fourth waiting for the gym's weight.",
    phone: captured("today", "phone", "/"),
    desktop: captured("today", "desktop", "/"),
  },
  spotlight: {
    id: "spotlight",
    alt: "Today for a demo account, scrolled to the Progress Spotlight: Standing Military Press with its estimated 1RM trend and a deload call.",
    phone: captured("spotlight", "phone", "/ (scrolled to Progress Spotlight)"),
    desktop: null,
  },
  exercise: {
    id: "exercise",
    alt: "Barbell Bench Press - Medium Grip in History for a demo account: a progress call to try 185 lb next time with its reason (8 reps on every set, two sessions in a row), and the record tiles; the wide screen adds the exercise list and the estimated 1RM trend.",
    phone: captured(
      "exercise",
      "phone",
      "/history/exercises/<Barbell Bench Press - Medium Grip id>",
    ),
    desktop: captured(
      "exercise",
      "desktop",
      "/history/exercises/<Barbell Bench Press - Medium Grip id>",
    ),
  },
  workout: {
    id: "workout",
    alt: "A workout for a demo account: Barbell Bench Press - Medium Grip with its progress call and last time's sets, set 1 logged at 185 × 8, and set 2 open in the set editor.",
    phone: captured("workout", "phone", "/log/<today's workout id>"),
    desktop: null,
  },
  history: {
    id: "history",
    alt: "History for a demo account: All workouts, ten to a page with year and month filters, beside the most recent one, Lower B, with its sets and new best sets.",
    phone: null,
    desktop: captured(
      "history",
      "desktop",
      "/history/<most recent finished workout id>?from=list",
    ),
  },
  profile: {
    id: "profile",
    alt: "You for a demo account: the profile with its workout, friend and goal counts, a short bio, and highlights of new best sets.",
    phone: captured("profile", "phone", "/you"),
    desktop: null,
  },
  help: {
    id: "help",
    alt: "Help & guides inside the app: search, suggested questions, guided tours and topics.",
    phone: captured("help", "phone", "/you/help"),
    desktop: null,
  },
};
