/** Help topic "Friends and sharing" (spec §9), in display order. */
import type { HelpArticle } from "../types";
import { REVIEWED, callout, h, p, steps } from "./blocks";

/**
 * Overload 2.0 B (design §17, RD-B-36): the articles re-checked against the
 * profile-first You, Friends and a friend's profile.
 */
const PROFILE_REVIEWED = "2026-12-14";

/**
 * Overload 2.0 C (design §17, RD-C-31, RD-C-111): the articles re-checked
 * against Shown to friends. Friends see a person's username, display name
 * and bio, and only the categories that person set to Friends: the names of
 * library lifts with a new best set in the days before today, the count of
 * workouts finished before today, and the active block's week (never its
 * name). Only me is the default, there is no Public, and no number, date,
 * gym, goal or block name is ever shown.
 */
const SHOWCASE_REVIEWED = "2026-12-15";

/**
 * GainPeak 2.0 E5b (RD-E-77 to RD-E-82): the articles re-checked against
 * numbered pages on Friends, Blocked accounts and Shared, the compact You
 * (three blocks, four workouts, each with its "View all" row) and the
 * "Goals" count.
 */
const PAGES_REVIEWED = "2026-12-16";

export const SHARING_ARTICLES: readonly HelpArticle[] = [
  {
    id: "add-friends",
    title: "Find and add friends",
    summary:
      "Find people by username and send a friend request; being friends shows them only what you choose.",
    topic: "sharing",
    questions: [
      "add a friend",
      "find someone by username",
      "accept a friend request",
      "how do friends work",
    ],
    synonyms: ["friend request", "username", "people", "search people"],
    body: [
      steps([
        "Open **You** and choose **Find friends**. **Find people**, the add button at the top of **Friends**, opens the same search.",
        "Search a username and tap **Add**, or open the person and tap **Add friend**.",
        "When they accept, you're friends. Requests to you wait in **Friends** under **Requests** for you to accept or decline, and on **You** the row reads **Friend requests**.",
      ]),
      p(
        "**Friends** shows **Requests**, **Sent** and your friends, 20 to a page each, with page numbers under a list that runs longer. **Search friends** looks through all of them, not only the page you're on.",
      ),
      p(
        "You can find only people who chose to be findable by username, and the same goes for you: until you turn it on in Profile & privacy, you're hidden from search.",
      ),
      p(
        "Friends can send you workouts if your settings allow it. Of your training, friends see only what you choose to show them under **Shown to friends**, and everything there starts at **Only me**.",
      ),
    ],
    deepLinks: [{ destination: "friends" }],
    tour: "share-friend",
    related: [
      "what-friends-can-see",
      "show-to-friends",
      "profile-privacy",
      "share-a-workout",
    ],
    audience: "all",
    lastReviewed: PAGES_REVIEWED,
  },
  {
    id: "what-friends-can-see",
    title: "What friends can see",
    summary:
      "Friends see your username, display name and bio, and only what you choose to show them under Shown to friends.",
    topic: "sharing",
    questions: [
      "what can my friends see",
      "can friends see my workouts",
      "is my training hidden from friends",
      "what do friends see on my profile",
    ],
    synonyms: ["visible", "bio", "display name", "friends see"],
    body: [
      p(
        "Your profile shows only what you wrote for it: your **username**, an optional **display name** and an optional **bio**. Your first and last name are never shown.",
      ),
      p(
        "Friends see your username, display name and bio, and only what you choose to show them under **Shown to friends**. Each choice starts at **Only me**.",
      ),
      p(
        "You can show friends up to three things: the names of lifts where you set a new best set, how many workouts you've finished, and which week of your current block you're in. Never a weight, reps, a date, a gym, a goal, what was in a workout, or a block's name, sessions or exercises. There is no feed.",
      ),
      p(
        "Your own profile shows your counts, best sets, blocks and workouts to you. **What friends see**, on **You**, shows exactly what your friends see.",
      ),
      p(
        "Only what you choose to send leaves your account: a workout's or block's structure, or a progress card.",
      ),
      p(
        "Who can find you, who can send you workouts, and what friends see are your choices in Settings → Profile & privacy.",
      ),
    ],
    deepLinks: [{ destination: "shownToFriends" }],
    related: [
      "show-to-friends",
      "your-profile",
      "profile-privacy",
      "block-someone",
    ],
    audience: "all",
    lastReviewed: SHOWCASE_REVIEWED,
  },
  {
    id: "show-to-friends",
    title: "Choose what friends see",
    summary:
      "Shown to friends, in Profile & privacy, lets you show friends your new best sets, your workout count or your current block's week, each starting at Only me.",
    topic: "sharing",
    questions: [
      "can friends see my best sets",
      "show my progress to friends",
      "let friends see my workout count",
      "can friends see my training block",
      "hide my training from friends",
      "what does shown to friends mean",
    ],
    synonyms: [
      "shown to friends",
      "only me",
      "visibility",
      "showcase",
      "workout count",
      "current block",
      "new best sets",
      "opt in",
    ],
    body: [
      p(
        "**Shown to friends**, in Settings → Profile & privacy, has three rows. Each is **Only me** or **Friends**, starts at Only me, and saves as soon as you choose.",
      ),
      p(
        "**New best sets:** the names of up to {{showcaseBestsMax}} lifts where you set a new best set in the {{showcaseBestsDays}} days before today. Lift names only, never weights or reps, and never an exercise you added yourself.",
      ),
      p(
        "**Current block week:** which week of your active block you're in, such as week three of six. Never its name, sessions or exercises.",
      ),
      p("**Workout count:** how many workouts you've finished, as one number."),
      p(
        "New best sets and the workout count use only workouts finished before today, so a workout you finish today shows from tomorrow.",
      ),
      callout(
        "Friend requests, strangers and blocked accounts never see any of it, and there is no public setting. Nothing else about your training is shown.",
        { lead: "Only friends, and only what each row says." },
      ),
      h("Check what friends see"),
      p(
        "On **You**, **What friends see** shows exactly what your friends see, or says that nothing about your training is shown. **Change** opens Shown to friends.",
      ),
    ],
    deepLinks: [{ destination: "shownToFriends" }, { destination: "you" }],
    related: [
      "what-friends-can-see",
      "your-profile",
      "profile-privacy",
      "new-best-set",
    ],
    audience: "all",
    lastReviewed: SHOWCASE_REVIEWED,
  },
  {
    id: "your-profile",
    title: "What your profile shows",
    summary:
      "You opens on your profile: your counts, Highlights, Blocks and Workouts, and What friends see, which shows anything you turn on for friends.",
    topic: "sharing",
    questions: [
      "what does my profile show",
      "what are highlights",
      "where are my achievements",
      "who sees my profile counts",
      "where are my finished workouts on my profile",
    ],
    synonyms: [
      "profile",
      "highlights",
      "achievements",
      "milestones",
      "counts",
      "best sets",
      "stats",
      "badges",
      "trophies",
    ],
    body: [
      p(
        "**You** opens on your profile. Everything on it comes from what you logged. Only you see **Highlights**, **Blocks** and **Workouts**; **What friends see** shows anything you turn on for friends.",
      ),
      p(
        "**Counts:** your finished **Workouts**, your **Friends** and your **Goals**, the goals you've reached. Each one opens its list.",
      ),
      p(
        "**Highlights:** best sets from your lifts, new bests first, then your achievements: your first workout, workout milestones, each goal you reached and each block you finished.",
      ),
      p(
        "**Blocks:** your active block first, then your most recently changed blocks, three in all. **View all blocks** opens Plan Library with every block.",
      ),
      p(
        "**Workouts:** your four most recent finished workouts, each with its gym and sets. **View workout history** opens History, where **All workouts** lists every one.",
      ),
      p(
        "**What friends see:** exactly what your friends see of your training, if anything. **Change** opens Shown to friends in Profile & privacy.",
      ),
      callout(
        "People who can open your profile see your username, display name and bio. Friends also see anything you turn on under Shown to friends, and nothing else. What friends see shows exactly what your friends see.",
        { lead: "Only you see Highlights, Blocks and Workouts." },
      ),
    ],
    deepLinks: [{ destination: "you" }, { destination: "shownToFriends" }],
    related: [
      "what-friends-can-see",
      "show-to-friends",
      "new-best-set",
      "goal-reached",
    ],
    audience: "all",
    lastReviewed: PAGES_REVIEWED,
  },
  {
    id: "share-a-workout",
    title: "Share a workout or a block",
    summary:
      "Share sends a copy of a workout's or block's structure, by private link or straight to a person, and never what you lifted.",
    topic: "sharing",
    questions: [
      "share my workout with a friend",
      "send my plan to someone",
      "share a training block",
      "what does sharing send",
    ],
    synonyms: ["share", "send", "template", "structure", "share link"],
    body: [
      p("What each kind of share sends:"),
      p("**A finished workout:** its exercises, their order and set counts."),
      p(
        "**A planned workout:** its exercises with their planned sets and reps.",
      ),
      p(
        "**A block:** its name, its split (the **Structure** you chose), its length and deload cadence; its sessions on their days, each with its exercises and their planned sets and reps; and its planned cardio, with each entry's day, type and minutes.",
      ),
      callout(
        "The weights you lifted, the reps you did, RIR, records, calls, goals, gyms and gym-specific weights, workout dates, and a block's start date.",
        { lead: "Never shared." },
      ),
      h("How to share"),
      p(
        "From History, open a finished workout, tap the **Share** icon and choose **Share workout structure**. From Plan, share a planned workout or your block. Send it to a person by username, or make a private link or code.",
      ),
      p("You can also send from a friend's profile: tap **Send a workout**."),
      p(
        "A link can be stopped at any time, and anyone who already added it keeps their copy. The other person reviews what you sent and adds their own copy, which never changes yours.",
      ),
    ],
    deepLinks: [{ destination: "history" }],
    related: [
      "open-a-shared-workout",
      "what-friends-can-see",
      "make-a-progress-card",
    ],
    audience: "all",
    lastReviewed: PROFILE_REVIEWED,
  },
  {
    id: "open-a-shared-workout",
    title: "Open a shared workout, link or code",
    summary:
      "Open a share sent to you from You → Shared with me, or a link or code from Plan, then review it and add your own copy.",
    topic: "sharing",
    questions: [
      "open a shared workout",
      "someone sent me a code",
      "where do shared workouts go",
      "add a workout a friend shared",
    ],
    synonyms: ["shared with me", "code", "link", "inbox", "received"],
    body: [
      p(
        "Workouts and blocks sent to you by username arrive in **You → Shared with me**, newest waiting first, 20 to a page. For a link or code, use **Open a shared workout** in Plan.",
      ),
      steps([
        "Open the share and look it over.",
        "Add it. Nothing joins your plan until you confirm, and what you add is your own copy.",
      ]),
      p(
        "A finished workout's structure lets you log the same workout yourself, with your own weights. A block you add becomes a draft in Plan Library.",
      ),
      p(
        "You can decline anything sent to you, and blocked people can't send you anything.",
      ),
    ],
    deepLinks: [{ destination: "openShared" }, { destination: "shared" }],
    related: ["share-a-workout", "plan-library", "profile-privacy"],
    audience: "all",
    lastReviewed: PAGES_REVIEWED,
  },
  {
    id: "make-a-progress-card",
    title: "Make a progress card",
    summary:
      "A progress card turns a reached goal or a set you're proud of into an image or a short silent video to share.",
    topic: "sharing",
    questions: [
      "share my lift as an image",
      "make a progress card",
      "create a picture of my lift",
      "share a set on social media",
    ],
    synonyms: ["card", "image", "video", "story", "post"],
    body: [
      steps([
        "On a finished workout, tap the **Share** icon, choose **Share a set as a card**, then choose the set. On a reached goal's page, choose **Share achievement**.",
        "Pick a template, where its text sits, and a background: dark, light, or your own photo or video.",
        "Share it.",
      ]),
      p(
        "Cards are made on your device. Only what's on the card is in it, your name stays off unless you add it, and a video has no sound.",
      ),
      p("Once shared, a card can't be taken back, so check it first."),
    ],
    deepLinks: [{ destination: "history" }],
    related: [
      "progress-card-from-a-new-best-set",
      "goal-reached",
      "what-friends-can-see",
    ],
    audience: "all",
    lastReviewed: REVIEWED,
  },
  {
    id: "progress-card-from-a-new-best-set",
    title: "Make a progress card from a new best set",
    summary:
      "When a set is a new best, the shortcut beside it on the summary or the finished workout opens the card maker with that set already chosen.",
    topic: "sharing",
    questions: [
      "card from a new best set",
      "share my new best",
      "make a card from my best set",
      "new best shortcut",
    ],
    synonyms: ["pr card", "shortcut", "best set card"],
    body: [
      p(
        "A set that beats every earlier one is tagged **New best** in History, in History → Exercises, on the finished workout and on the workout summary.",
      ),
      p(
        "On the workout summary, and on the finished workout when you open it from History, **Make a progress card** beside it opens the card maker with that set chosen. The rest works like any card: pick a template and a background, then share.",
      ),
    ],
    deepLinks: [{ destination: "history" }],
    related: ["make-a-progress-card", "new-best-set"],
    audience: "all",
    lastReviewed: REVIEWED,
  },
  {
    id: "block-someone",
    title: "Remove a friend or block someone",
    summary:
      "Remove a friend to end a friendship, or block someone to end it, withdraw shares waiting between you and hide you from each other.",
    topic: "sharing",
    questions: [
      "remove a friend",
      "block someone",
      "unblock a person",
      "stop someone sending me workouts",
    ],
    synonyms: [
      "block",
      "unblock",
      "unfriend",
      "remove friend",
      "blocked accounts",
    ],
    body: [
      p(
        "**Remove friend** ends a friendship. You can still share by username if their settings allow it.",
      ),
      p(
        "**Block** ends your friendship and any requests, withdraws workouts waiting between you, and hides you from each other. A blocked person can never send you anything.",
      ),
      p(
        "Both are on the person's profile: for a friend, the **Friends** menu under their name holds **Remove friend** and **Block**; for anyone else, **Block** is in the **Requested** menu or the **···** menu.",
      ),
      p(
        "**Blocked accounts**, at the end of **Friends**, lists the people you've blocked, newest first and 20 to a page, and **Unblock** undoes it.",
      ),
    ],
    deepLinks: [{ destination: "friends" }],
    related: ["add-friends", "profile-privacy", "what-friends-can-see"],
    audience: "all",
    lastReviewed: PAGES_REVIEWED,
  },
  // Launch readiness (GAIN-377).
  {
    id: "report-someone",
    title: "Report a person or something shared with you",
    summary:
      "Report a profile, an invitation or a share link that breaks the rules, without the person being told who reported it.",
    topic: "sharing",
    questions: [
      "report someone",
      "report a user",
      "report abuse",
      "someone is harassing me",
      "report an offensive name",
    ],
    synonyms: ["report", "abuse", "harassment", "offensive", "spam", "flag"],
    body: [
      p(
        "Use **Report** on a person's profile (in the **···** menu), on an invitation they sent you, or at the bottom of a share link you opened.",
      ),
      p(
        "Choose a reason and, if you like, add a note. They won't be told who reported them. We aim to review reports within 24 hours.",
      ),
      p(
        "Reporting doesn't block anyone. To stop hearing from them straight away, **Block** them too; it's offered after you report.",
      ),
      p(
        "You can also email support@gainpeak.app. The Terms of Service explain what isn't allowed and what we may do.",
      ),
    ],
    deepLinks: [{ destination: "friends" }, { destination: "terms" }],
    related: ["block-someone", "what-friends-can-see"],
    audience: "all",
    lastReviewed: "2026-12-30",
  },
];
