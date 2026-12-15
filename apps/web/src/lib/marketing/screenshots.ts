/**
 * The landing's screenshots and where they came from (Overload 2.0 D, spec
 * §9.3 to §9.5; RD-D-22 to RD-D-24, RD-D-29, RD-D-59). Every image is a real
 * capture of the dedicated `overload-dev` demo account, taken by the committed
 * capture script from the staging preview, never a drawing and never a real
 * lifter. A form that is `null` has not been captured yet, and the page shows
 * the labelled pending frame in its place, at the same size.
 *
 * Files live under `public/marketing/screens/o2/` as
 * `<shot>-<scheme>-<form>.webp`. PR 2 ships every shot pending; PR 3 fills
 * them. The manifest never holds an email or a user id: provenance names the
 * account only as "demo".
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

export const SHOTS: Record<ShotId, Shot> = {
  today: {
    id: "today",
    alt: "Overload's Today screen for a demo account: the block card with this week, and today's workout ready to start.",
    phone: null,
    desktop: null,
  },
  spotlight: {
    id: "spotlight",
    alt: "Today for a demo account, scrolled to the workout card and the Progress Spotlight for Barbell Bench Press.",
    phone: null,
    desktop: null,
  },
  exercise: {
    id: "exercise",
    alt: "Barbell Bench Press in History for a demo account: the next-time call, the record tiles and the e1RM trend.",
    phone: null,
    desktop: null,
  },
  workout: {
    id: "workout",
    alt: "A workout for a demo account: the Barbell Bench Press card with last time's sets and set 2 open in the set editor.",
    phone: null,
    desktop: null,
  },
  history: {
    id: "history",
    alt: "History for a demo account: the list of finished workouts beside the most recent one.",
    phone: null,
    desktop: null,
  },
  profile: {
    id: "profile",
    alt: "You for a demo account: the profile header, its counts, and the What friends see card with every item at Only me.",
    phone: null,
    desktop: null,
  },
  help: {
    id: "help",
    alt: "Help & guides inside the app: search, suggested questions and topics.",
    phone: null,
    desktop: null,
  },
};
