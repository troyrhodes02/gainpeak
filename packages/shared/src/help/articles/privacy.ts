/**
 * Help topic "Privacy and data" (spec §9), in display order. Describes
 * exactly what the shipped rules allow (`gainpeak-design-system`, Social
 * surfaces); change these in the same change as any Phase C rule.
 */
import type { HelpArticle } from "../types";
import { IOS, REVIEWED, WEB, p, steps } from "./blocks";

/**
 * Overload 2.0 C (design §17, RD-C-31): re-checked against Shown to friends,
 * which shows friends only the categories a lifter set to Friends.
 */
const SHOWCASE_REVIEWED = "2026-12-15";

export const PRIVACY_ARTICLES: readonly HelpArticle[] = [
  {
    id: "profile-privacy",
    title: "Who can find you and send you workouts",
    summary:
      "Settings → Profile & privacy decides whether people can find you by username, who can send you workouts, and what friends see.",
    topic: "privacy",
    questions: [
      "who can find me",
      "make my profile private",
      "stop strangers sending me workouts",
      "turn on search by username",
    ],
    synonyms: ["private", "discoverable", "hidden", "findable", "incoming"],
    body: [
      p("Your choices, all in **Settings → Profile & privacy**:"),
      p(
        "**People can find me by username.** When it's off, you're hidden from search, and only these people can open your profile: friends, anyone with a friend request waiting between you (sent or received), anyone you've sent a workout to, and anyone who blocked you, so they can undo it.",
      ),
      p(
        "**Who can send me workouts:** Anyone, Friends only or Nobody. Anyone means people who can find you or already know you. Blocked people never can.",
      ),
      p(
        "A new profile starts private: hidden from search, with only friends able to send you workouts, until you choose otherwise.",
      ),
      p(
        "**Shown to friends:** whether friends see your new best sets, your workout count and your current block's week, each **Only me** or **Friends**. Each starts at Only me and saves as soon as you choose.",
      ),
      p(
        "Being findable and receiving workouts show no one your training. Only Shown to friends does, and only to friends.",
      ),
    ],
    deepLinks: [{ destination: "profilePrivacy" }],
    related: [
      "show-to-friends",
      "what-friends-can-see",
      "block-someone",
      "add-friends",
    ],
    audience: "all",
    lastReviewed: SHOWCASE_REVIEWED,
  },
  {
    id: "what-overload-keeps",
    title: "What GainPeak keeps, and who can see it",
    summary:
      "GainPeak keeps what you enter to run your account, shows friends only what you choose, and has no ads or advertising trackers.",
    topic: "privacy",
    questions: [
      "what data does gainpeak keep",
      // The former name (O2-E RD-E-50), so the old words still land here.
      "what data does overload keep",
      "who can see my data",
      "is my training private",
      "does gainpeak sell my data",
    ],
    synonyms: ["privacy policy", "data", "tracking", "personal data", "sell"],
    body: [
      p(
        "GainPeak keeps what you enter so your account works: your profile, plans, workouts and sets, goals, gyms, cardio, and what you choose to share.",
      ),
      p(
        "Friends see only your username, display name and bio, and anything you choose to show them, and a share sends only the copy you chose.",
      ),
      p(
        "GainPeak doesn't sell your information, show ads, or use advertising or analytics trackers.",
      ),
      p(
        "The person who runs GainPeak can see account details such as your name, email and plan, but never your training.",
      ),
      p(
        "The Privacy Policy has the details, including how the iPhone app and progress cards use your camera and photos.",
      ),
    ],
    deepLinks: [{ destination: "privacyPolicy" }, { destination: "terms" }],
    related: [
      "export-your-data",
      "delete-your-account",
      "what-friends-can-see",
      "show-to-friends",
    ],
    audience: "all",
    lastReviewed: SHOWCASE_REVIEWED,
  },
  {
    id: "export-your-data",
    title: "Export your data",
    summary:
      "Export your data downloads everything in your account as a single file, any time, for free.",
    topic: "privacy",
    questions: [
      "export my data",
      "download all my workouts",
      "back up my training history",
      "get a copy of my data",
    ],
    synonyms: ["download", "backup", "file", "json", "copy"],
    body: [
      p(
        "The export is a JSON file with your profile, plans and blocks, workouts and logged sets, goals, gyms and cardio.",
      ),
      p(
        "Open **Settings** and choose **Export your data** under Your data. The file downloads straight away.",
        WEB,
      ),
      p(
        "Open **Settings → Export your data**, tap **Export**, then save or send the file from the share sheet.",
        IOS,
      ),
      p("It's private to you, always free, and there whatever your plan."),
    ],
    deepLinks: [{ destination: "exportData" }],
    related: ["delete-your-account", "what-overload-keeps", "back-to-free"],
    audience: "all",
    lastReviewed: REVIEWED,
  },
  {
    id: "delete-your-account",
    title: "Delete your account",
    summary:
      "Settings → Delete account permanently removes your account and everything in it, after you confirm with your password.",
    topic: "privacy",
    questions: [
      "delete my account",
      "close my gainpeak account",
      "remove all my data",
      "how do i erase my account",
    ],
    synonyms: ["close account", "erase", "remove account", "gdpr"],
    body: [
      p(
        "Deleting is permanent. Your plans, workouts and logged sets, goals, gyms, cardio and profile are removed, and it can't be undone.",
      ),
      steps([
        "Export your data first if you want a copy.",
        "Open **Settings → Delete account**.",
        "Confirm with your current password.",
      ]),
      p(
        "If you pay for Pro on the website, deleting your account cancels that first.",
        WEB,
      ),
      p(
        "Signing out is different: it keeps everything and only signs you out on this device.",
      ),
    ],
    deepLinks: [{ destination: "deleteAccount" }],
    related: ["export-your-data", "what-overload-keeps"],
    audience: "all",
    lastReviewed: REVIEWED,
  },
];
