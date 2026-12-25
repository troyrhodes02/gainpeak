// Overload 2.0 · D — UI preview: Landing & Integration (self-contained).
// Inline Layered token values (packages/shared/src/design/tokens.ts) and mock
// data only; no app imports, no data modules, no network, no images.
//
// Frames, each labelled with its design.md section:
// - Landing (design §5), at 390, 768, 1024 and 1440 px, in light and dark
//   (or both side by side): hero with the Today capture pair, Today in one
//   look, the call (Pro), the log, per gym, friends with the privacy line,
//   Help built in, the boundary, plans, where it runs, the closing call to
//   action, and the footer.
// - States: the call to action (public, closed, signed in) and the Pro
//   availability line (free-Pro period, not on sale, on sale), both resolved
//   on the server in the app (ModeCta, ProAvailability; unchanged rules).
// - Header on a phone (design §6.1): lockup, Sign in, primary; no menu button.
// - Changelog empty state (design §6.3).
// - Social image 1200 × 630 (design §8), shown at half size.
// - Admin labels (design §9): the overview tile and the billing card.
//
// Captures: every grey-framed screen below is a STAND-IN drawn from tokens to
// show size and placement. The real page shows real captures of the demo
// account (spec §9); the badge on each names the file that replaces it.
//
// Decisions carried (spec.md Resolved Decisions): RD-D-6 the preview is the
// landing's visual contract; RD-D-7 body 17/26 on public pages; RD-D-8
// eleven sections in architecture §11 order; RD-D-9 no menu button on public
// phone headers; RD-D-10 photography and drawn mock-ups retired; RD-D-11 the
// words; RD-D-12 no "Get the iPhone beta" button; RD-D-13 the iPhone wording;
// RD-D-14 the privacy line; RD-D-15 no price on the landing; RD-D-16 per gym
// has no image; RD-D-17 the Free list; RD-D-24 captions never call a web
// capture the iPhone app; RD-D-30 admin labels. No glow (OD-15).
// Review of #525: RD-D-49 C9 words; RD-D-50 C24 words; RD-D-51 the landing's
// not-on-sale line; RD-D-52 demo handle overload_demo_sam; RD-D-58 the OG
// lockup; RD-D-59 phone frames are web captures by default; RD-D-67 compact
// header labels. canvasWash values match tokens.ts.
//
// Excluded from type-checking, linting, formatting checks and the production
// build (docs/pitches/**/preview.*).
import { useState, type CSSProperties, type ReactNode } from "react";
import {
  Check,
  ChevronRight,
  CircleQuestionMark,
  Lock,
  MapPin,
  Sparkles,
  Sun,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Tokens (Layered names; values from the shared token files)

const T = {
  light: {
    canvas: "#eef1f6",
    canvasWash: "#0159fd17",
    surface: "#ffffff",
    surfaceTop: "#ffffff",
    surfaceRaised: "#f4f6fa",
    surfaceInset: "#eceff4",
    edge: "#0c122014",
    edgeStrong: "#0c12201f",
    cardRing: "#0c12201a",
    text: "#0c1220",
    textSecondary: "#566074",
    accent: "#0159fd",
    onAccent: "#ffffff",
    accentText: "#0050e0",
    accentSoft: "#0159fd14",
    accentEdge: "#0159fd80",
    progressText: "#1a7349",
    progressFill: "#e3f3ea",
    deloadSegment: "#d99a2b",
    glass: "#ffffffb8",
    glassSolid: "#ffffff",
    scheme: "light",
  },
  dark: {
    canvas: "#090a0d",
    canvasWash: "#1a66ff1a",
    surface: "#14171d",
    surfaceTop: "#20242d",
    surfaceRaised: "#1f232b",
    surfaceInset: "#272c35",
    edge: "#ffffff14",
    edgeStrong: "#ffffff21",
    cardRing: "#ffffff21",
    text: "#f2f4f8",
    textSecondary: "#9aa3b2",
    accent: "#1a66ff",
    onAccent: "#ffffff",
    accentText: "#6a9bff",
    accentSoft: "#1a66ff29",
    accentEdge: "#6a9bff8c",
    progressText: "#73d9a6",
    progressFill: "#173226",
    deloadSegment: "#d99a2b",
    glass: "#1c1f26b8",
    glassSolid: "#1c1f26",
    scheme: "dark",
  },
};
type Th = { [K in keyof typeof T.light]: string };

const FONT = "Geist, system-ui, -apple-system, sans-serif";
const NUM: CSSProperties = { fontVariantNumeric: "tabular-nums" };

const ty = {
  hero: { fontSize: 48, lineHeight: "56px", fontWeight: 600, letterSpacing: "-0.03em" },
  heroSm: { fontSize: 36, lineHeight: "42px", fontWeight: 600, letterSpacing: "-0.03em" },
  title1: { fontSize: 28, lineHeight: "34px", fontWeight: 600, letterSpacing: "-0.02em" },
  title2: { fontSize: 22, lineHeight: "28px", fontWeight: 600, letterSpacing: "-0.02em" },
  headline: { fontSize: 17, lineHeight: "22px", fontWeight: 600 },
  bodyPublic: { fontSize: 17, lineHeight: "26px", fontWeight: 400 },
  body: { fontSize: 15, lineHeight: "21px", fontWeight: 400 },
  bodyStrong: { fontSize: 15, lineHeight: "21px", fontWeight: 500 },
  callout: { fontSize: 14, lineHeight: "20px", fontWeight: 400 },
  caption: { fontSize: 13, lineHeight: "18px", fontWeight: 400 },
  label: { fontSize: 12, lineHeight: "16px", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase" },
} satisfies Record<string, CSSProperties>;

const card = (t: Th, radius = 20): CSSProperties => ({
  background: t.scheme === "dark" ? `linear-gradient(180deg, ${t.surfaceTop}, ${t.surface} 96px)` : t.surface,
  borderRadius: radius,
  boxShadow: `0 0 0 1px ${t.cardRing}, 0 1px 2px #0000000f, 0 8px 24px #00000014`,
});

// ---------------------------------------------------------------------------
// Words (mock copies of lib/marketing/copy.ts after PR 2; spec §7 ledger)

const COPY = {
  heroLabel: "Progress · Hold · Deload",
  heroTitleA: "You logged the reps.",
  heroTitleB: "Know what to do next.",
  heroBody:
    "Overload reads each set you log against the plan you wrote, then makes the call for every lift: go up, hold, or back off.",
  heroCaption: "Example data from a demo account.",
  trialNote: "Every new account gets 14 days of Pro, free. No credit card needed.",
  closedNote: "Overload isn't taking new accounts right now.",
  today: {
    label: "Today",
    title: "Your block, your week and today's workout, in one look.",
    body: "Today shows which week of your block you're in, when the deload week comes, and the workout that's up. Under it, the Progress Spotlight features one lift: its best set on Free, plus its trend and call with Pro.",
    help: ["The Progress Spotlight", "/help/progress-spotlight"],
  },
  call: {
    label: "The call",
    title: "The call, and the reason.",
    body: [
      "“Ready to go up” comes with the weight to try and the sets that earned it. A hold says what's left to earn. A deload says where the sets fell short.",
      "Overload never changes your plan or your weights for you.",
    ],
    help: ["How calls work", "/help/how-calls-work"],
  },
  log: {
    label: "The log",
    title: "Every set, kept as you logged it.",
    body: "Enter the weight and reps right in the exercise card, with last time's sets beside them. Add an exercise to today's workout without changing your plan. Fix a finished workout later from History: nothing changes until you save, and nothing is deleted.",
    help: ["Fix a finished workout", "/help/edit-a-finished-workout"],
  },
  gyms: {
    label: "Per gym",
    title: "Machines aren't universal.",
    body: "The same machine takes a different load from one place to the next, so machine and cable weights are tracked per gym. Barbells and dumbbells stay the same everywhere.",
    line: "Machine weight is kept per gym",
    help: ["Gym-specific weights", "/help/gym-specific-weights"],
  },
  friends: {
    label: "Friends",
    title: "Train with friends, privately.",
    body: "Send a friend a workout or a whole block. They get their own copy to train from, never your weights, reps or history. Turn a reached goal or a new best set into a progress card and share it where you like.",
    privacy: "Your training stays private. You choose what friends see.",
    privacySub:
      "Friends see your username, display name and bio, and only what you turn on: the names of lifts with a new best set, your workout count, or your block's week. Each starts at Only me.",
    help: ["What friends can see", "/help/what-friends-can-see"],
  },
  help: {
    label: "Help",
    title: "Answers inside the app.",
    body: "Search Help & guides in your own words, follow a short how-to that links straight to the screen, or replay a short tour. In a workout, the ? beside a call explains it without leaving your set.",
    action: "Browse Help & guides",
  },
  boundary: {
    label: "The boundary",
    title: "What Overload won't do.",
    body: [
      "It won't write your program, coach you, or run ads. You build the plan; Overload keeps the record and makes the load call inside it.",
      "Private by default: nothing you log is shown to anyone unless you choose to.",
    ],
  },
  plans: {
    label: "Plans",
    title: "Logging is free. The call is Pro.",
    intro: "Everything you enter stays yours on either plan.",
    freeNote: "Free forever.",
    seePricing: "See pricing",
  },
  platforms: {
    label: "Where it runs",
    title: "On the web, and in a private iPhone beta.",
    body: [
      "Overload works in any modern browser, on your phone or at your desk. An iPhone app is in a private beta for invited testers through Apple's TestFlight. It isn't on the App Store.",
      "One account works in both, and everything you log shows up on each. Your Free or Pro plan and billing are managed on the website.",
    ],
    help: ["Use Overload on iPhone and the web", "/help/iphone-and-web"],
  },
  final: {
    label: "Get started",
    title: "Log the work. Get the call.",
    body: "Overload keeps every set you log and, on Pro, tells you whether to progress, hold, or deload, on the plan you wrote, at the gym you're in.",
  },
};

// The shared lists (packages/shared/src/billing/features.ts after PR 2).
const FREE_FEATURES = [
  "Plans, blocks and sessions, with a plan library",
  "Guided logging, with RIR and bodyweight sets",
  "Wing-It workouts and this week's schedule changes",
  "Full history with a calendar, and fixes to finished workouts",
  "Goals and their progress",
  "Gyms, with machine weights per gym",
  "Cardio log",
  "Friends, shared workouts and blocks, and progress cards",
  "Export and account deletion",
  "No ads, ever",
];
const PRO_FEATURES = [
  "Everything in Free",
  "Progress, hold, and deload calls, with the weight to try and the reason",
  "e1RM trend and stall detection",
  "Rep records and the call each past session led to",
];

type Cta = "public" | "closed" | "signedIn";
type Avail = "period" | "notOnSale" | "onSale";

// ---------------------------------------------------------------------------
// Primitives

function Label({ t, children }: { t: Th; children: ReactNode }) {
  return <div style={{ ...ty.label, color: t.textSecondary }}>{children}</div>;
}

function ProChip({ t }: { t: Th }) {
  return (
    <span
      style={{
        ...ty.caption,
        fontWeight: 500,
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        padding: "2px 8px",
        borderRadius: 999,
        background: t.accentSoft,
        color: t.accentText,
        marginLeft: 8,
        verticalAlign: "middle",
      }}
    >
      <Sparkles size={12} strokeWidth={2} aria-hidden />
      Pro
    </span>
  );
}

function Btn({
  t,
  kind = "primary",
  small,
  children,
}: {
  t: Th;
  kind?: "primary" | "secondary" | "quiet" | "text";
  small?: boolean;
  children: ReactNode;
}) {
  const base: CSSProperties = {
    ...(small ? ty.bodyStrong : ty.headline),
    fontFamily: FONT,
    height: small ? 36 : 48,
    minHeight: 44,
    padding: small ? "0 14px" : "0 22px",
    borderRadius: 999,
    border: "none",
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    cursor: "pointer",
    whiteSpace: "nowrap",
  };
  // OD-15: a solid fill, no shadow, no glow.
  const by: Record<string, CSSProperties> = {
    primary: { background: t.accent, color: t.onAccent },
    secondary: { background: t.surfaceRaised, color: t.text, boxShadow: `inset 0 0 0 1px ${t.edgeStrong}` },
    quiet: { background: "transparent", color: t.text },
    text: { background: "transparent", color: t.accentText, padding: "0 4px" },
  };
  return <button style={{ ...base, ...by[kind] }}>{children}</button>;
}

function HelpLink({ t, link }: { t: Th; link: string[] }) {
  return (
    <a
      href={link[1]}
      onClick={(e) => e.preventDefault()}
      style={{
        ...ty.bodyStrong,
        color: t.accentText,
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        minHeight: 44,
        textDecoration: "none",
      }}
    >
      <CircleQuestionMark size={20} strokeWidth={1.75} aria-hidden />
      {link[0]}
      <ChevronRight size={16} strokeWidth={2} aria-hidden />
    </a>
  );
}

function Lockup({ t }: { t: Th }) {
  // Stand-in for the shipped OverloadLockup (never redrawn in the app): the
  // mark (overload-mark.png) and "Overload" in the text token. The OG image
  // captures the real component (RD-D-58).
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <span style={{ width: 22, height: 22, borderRadius: 6, background: t.accent }} aria-hidden />
      <span style={{ ...ty.headline, color: t.text }}>Overload</span>
    </span>
  );
}

// ---------------------------------------------------------------------------
// Capture stand-ins (the real page shows captures of the demo account)

function Badge({ t, file }: { t: Th; file: string }) {
  return (
    <div
      style={{
        position: "absolute",
        left: 8,
        bottom: 8,
        ...ty.caption,
        fontSize: 11,
        padding: "2px 8px",
        borderRadius: 999,
        background: t.glassSolid,
        color: t.textSecondary,
        boxShadow: `0 0 0 1px ${t.edge}`,
      }}
    >
      capture: {file}
    </div>
  );
}

function MiniBlockCard({ t, compact }: { t: Th; compact?: boolean }) {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return (
    <div style={{ ...card(t, 14), padding: compact ? 8 : 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", ...ty.label, fontSize: 9, color: t.text }}>
        <span>Strength Block 2</span>
        <span style={{ color: t.accentText }}>Week 4 of 6</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 3, marginTop: 6 }}>
        {days.map((d, i) => (
          <div
            key={d}
            style={{
              height: compact ? 22 : 30,
              borderRadius: 6,
              background: i === 0 ? t.accent : t.surfaceRaised,
              color: i === 0 ? t.onAccent : t.textSecondary,
              fontSize: 8,
              display: "grid",
              placeItems: "center",
            }}
          >
            {d}
          </div>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 3, marginTop: 6 }}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            style={{ height: 3, borderRadius: 2, background: i === 5 ? t.deloadSegment : i <= 3 ? t.accent : t.surfaceInset }}
          />
        ))}
      </div>
    </div>
  );
}

function MiniRows({ t, rows }: { t: Th; rows: string[] }) {
  return (
    <div style={{ ...card(t, 14), padding: 10 }}>
      {rows.map((r, i) => (
        <div
          key={r}
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 9,
            color: i === 0 ? t.text : t.textSecondary,
            padding: "5px 0",
            borderTop: i === 0 ? "none" : `1px solid ${t.edge}`,
          }}
        >
          <span>{r}</span>
          {i === 1 ? <span style={{ color: t.progressText, background: t.progressFill, borderRadius: 999, padding: "0 6px" }}>Progress</span> : null}
        </div>
      ))}
    </div>
  );
}

type ShotId = "today" | "spotlight" | "exercise" | "workout" | "history" | "profile" | "help";

const SHOT_BODY: Record<ShotId, (t: Th) => ReactNode> = {
  today: (t) => (
    <>
      <div style={{ fontSize: 10, color: t.text }}>
        Good evening, Sam. <span style={{ color: t.textSecondary }}>Upper A is up.</span>
      </div>
      <MiniBlockCard t={t} />
      <MiniRows t={t} rows={["Upper A · Northside Strength", "Barbell Bench Press  3 × 6–8", "Overhead Press  3 × 8–10", "Lat Pulldown  3 × 10–12"]} />
    </>
  ),
  spotlight: (t) => (
    <>
      <MiniRows t={t} rows={["Upper A", "Barbell Bench Press", "Overhead Press"]} />
      <div style={{ ...card(t, 14), padding: 10 }}>
        <div style={{ ...ty.label, fontSize: 9, color: t.textSecondary }}>Progress spotlight</div>
        <div style={{ fontSize: 10, color: t.text, marginTop: 4 }}>Barbell Bench Press</div>
        <div style={{ fontSize: 22, color: t.text, ...NUM }}>228 <span style={{ fontSize: 10, color: t.textSecondary }}>lb</span></div>
        <div style={{ height: 24, marginTop: 4, borderBottom: `2px solid ${t.accent}`, borderRadius: 2 }} />
      </div>
    </>
  ),
  exercise: (t) => (
    <>
      <div style={{ fontSize: 12, color: t.text, fontWeight: 600 }}>Barbell Bench Press</div>
      <MiniRows t={t} rows={["Next time", "Try 185 lb (+5 lb)", "8 reps on every set, 2 sessions"]} />
      <div style={{ ...card(t, 14), height: 60 }} />
    </>
  ),
  workout: (t) => (
    <>
      <div style={{ fontSize: 12, color: t.text, fontWeight: 600 }}>Barbell Bench Press</div>
      <MiniRows t={t} rows={["Last time 180 × 8, 8, 8", "Set 1  185 × 8", "Set 2"]} />
      <div style={{ ...card(t, 14), padding: 10, boxShadow: `0 0 0 1px ${t.accentEdge}`, background: t.accentSoft }}>
        <div style={{ fontSize: 22, color: t.text, ...NUM }}>185 × 8</div>
      </div>
      <div style={{ height: 26, borderRadius: 999, background: t.accent }} />
    </>
  ),
  history: (t) => (
    <>
      <div style={{ fontSize: 12, color: t.text, fontWeight: 600 }}>History</div>
      <MiniRows t={t} rows={["Workouts · Calendar · Exercises", "Upper A · Mon, Dec 14", "Lower B · Sat, Dec 12", "Upper B · Thu, Dec 10"]} />
    </>
  ),
  profile: (t) => (
    <>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <div style={{ width: 34, height: 34, borderRadius: 999, background: t.surfaceInset }} />
        <div style={{ fontSize: 9, color: t.textSecondary, ...NUM }}>86 workouts · 1 friend · 4 goals</div>
      </div>
      <div style={{ fontSize: 11, color: t.text, fontWeight: 600 }}>Sam Rivera <span style={{ color: t.textSecondary, fontWeight: 400 }}>@overload_demo_sam</span></div>
      <MiniRows t={t} rows={["What friends see", "New best sets · Only me", "Workout count · Only me"]} />
    </>
  ),
  help: (t) => (
    <>
      <div style={{ fontSize: 12, color: t.text, fontWeight: 600 }}>Help & guides</div>
      <div style={{ height: 24, borderRadius: 12, background: t.surfaceRaised }} />
      <MiniRows t={t} rows={["Topics", "Logging workouts", "Progress and deloads", "Friends and sharing"]} />
    </>
  ),
};

function PhoneShot({ t, id, width = 240 }: { t: Th; id: ShotId; width?: number }) {
  return (
    <div
      style={{
        width,
        maxWidth: "100%",
        aspectRatio: "390 / 844",
        borderRadius: 36,
        padding: 8,
        background: t.surfaceRaised,
        boxShadow: `0 0 0 1px ${t.cardRing}, 0 8px 24px #0000001f`,
        position: "relative",
        flexShrink: 0,
      }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          borderRadius: 28,
          background: t.canvas,
          padding: 12,
          display: "flex",
          flexDirection: "column",
          gap: 8,
          overflow: "hidden",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 9, color: t.textSecondary }}>
          <Sun size={10} strokeWidth={2} aria-hidden /> Monday, December 14
        </div>
        {SHOT_BODY[id](t)}
      </div>
      <Badge t={t} file={`${id}-${t.scheme}-phone.webp`} />
    </div>
  );
}

function DesktopShot({ t, id }: { t: Th; id: ShotId }) {
  return (
    <div
      style={{
        ...card(t, 20),
        width: "100%",
        aspectRatio: "1440 / 900",
        overflow: "hidden",
        position: "relative",
        display: "grid",
        gridTemplateColumns: "17% 1fr",
      }}
    >
      <div style={{ background: t.surface, borderRight: `1px solid ${t.edge}`, padding: 10, display: "flex", flexDirection: "column", gap: 6 }}>
        <Lockup t={t} />
        {["Today", "History", "Plan", "Goals", "You"].map((n, i) => (
          <div key={n} style={{ fontSize: 9, padding: "4px 6px", borderRadius: 6, color: t.text, background: i === (id === "today" ? 0 : 1) ? t.surfaceRaised : "transparent" }}>
            {n}
          </div>
        ))}
      </div>
      <div style={{ background: t.canvas, padding: 14, display: "grid", gridTemplateColumns: id === "today" ? "1.8fr 1fr" : "1fr", gap: 10, alignContent: "start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{SHOT_BODY[id](t)}</div>
        {id === "today" ? <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{SHOT_BODY.spotlight(t)}</div> : null}
      </div>
      <Badge t={t} file={`${id}-${t.scheme}-desktop.webp`} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Server-resolved parts (stand-ins for ModeCta and ProAvailability)

function CtaBlock({ t, cta, center }: { t: Th; cta: Cta; center?: boolean }) {
  const align = center ? "center" : "flex-start";
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: align }}>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: align }}>
        {cta === "public" ? (
          <>
            <Btn t={t}>Create an account</Btn>
            <Btn t={t} kind="secondary">Sign in</Btn>
          </>
        ) : cta === "closed" ? (
          <Btn t={t}>Sign in</Btn>
        ) : (
          <Btn t={t}>Open Overload</Btn>
        )}
      </div>
      {cta === "public" ? <p style={{ ...ty.callout, color: t.textSecondary, margin: 0 }}>{COPY.trialNote}</p> : null}
      {cta === "closed" ? <p style={{ ...ty.callout, color: t.textSecondary, margin: 0 }}>{COPY.closedNote}</p> : null}
    </div>
  );
}

function Availability({ t, avail }: { t: Th; avail: Avail }) {
  if (avail === "onSale") return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 10 }}>
      <span style={{ ...ty.caption, fontWeight: 500, alignSelf: "flex-start", padding: "2px 10px", borderRadius: 999, boxShadow: `inset 0 0 0 1px ${t.edgeStrong}`, color: t.textSecondary }}>
        {avail === "period" ? "Included for everyone right now" : "Not on sale yet"}
      </span>
      <span style={{ ...ty.callout, color: t.textSecondary }}>
        {avail === "period"
          ? "Pro is currently included for everyone at no charge."
          : "Pro subscriptions aren't on sale yet." /* RD-D-51: landing-only; no prices here */}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// The landing

type Layout = { w: number; pad: number; twoCol: boolean; phone: boolean };

function layoutFor(w: number): Layout {
  return { w, pad: w < 768 ? 16 : w < 1024 ? 24 : 32, twoCol: w >= 1024, phone: w < 768 };
}

function Header({ t, l, cta }: { t: Th; l: Layout; cta: Cta }) {
  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 2,
        background: t.glass,
        backdropFilter: "blur(20px)",
        borderBottom: `1px solid ${t.edge}`,
      }}
    >
      <nav style={{ maxWidth: 1200, margin: "0 auto", height: 56, padding: `0 ${l.pad}px`, display: "flex", alignItems: "center", gap: 20 }}>
        <Lockup t={t} />
        {!l.phone ? (
          <div style={{ display: "flex", gap: 18, ...ty.bodyStrong, color: t.textSecondary }}>
            <span>Pricing</span>
            <span>Help</span>
            {l.twoCol ? <span>Changelog</span> : null}
          </div>
        ) : null}
        {/* RD-D-9: no menu button on a phone; the footer carries the links. */}
        <div style={{ marginLeft: "auto", display: "flex", gap: 4, alignItems: "center" }}>
          {cta === "signedIn" ? (
            <Btn t={t} small>Open Overload</Btn>
          ) : cta === "closed" ? (
            <Btn t={t} small>Sign in</Btn>
          ) : (
            <>
              <Btn t={t} kind={l.phone ? "text" : "quiet"} small>Sign in</Btn>
              {/* RD-D-67: the compact label below md ("Join" for the legacy invite mode). */}
              <Btn t={t} small>{l.phone ? "Create account" : "Create an account"}</Btn>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

function Section({
  t,
  l,
  id,
  label,
  pro,
  title,
  children,
  media,
  flip,
}: {
  t: Th;
  l: Layout;
  id: string;
  label: string;
  pro?: boolean;
  title: string;
  children: ReactNode;
  media?: ReactNode;
  flip?: boolean;
}) {
  const text = (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, maxWidth: 520 }}>
      <Label t={t}>
        {label}
        {pro ? <ProChip t={t} /> : null}
      </Label>
      <h2 id={id} style={{ ...ty.title1, color: t.text, margin: 0 }}>
        {title}
      </h2>
      {children}
    </div>
  );
  return (
    <section aria-labelledby={id} style={{ borderTop: `1px solid ${t.edge}` }}>
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: `${l.phone ? 64 : 96}px ${l.pad}px`,
          display: "grid",
          gridTemplateColumns: l.twoCol && media ? "5fr 7fr" : "1fr",
          gap: l.twoCol ? 48 : 32,
          alignItems: "center",
        }}
      >
        {l.twoCol && flip && media ? (
          <>
            <div>{media}</div>
            {text}
          </>
        ) : (
          <>
            {text}
            {media ? <div style={{ display: "flex", justifyContent: "center" }}>{media}</div> : null}
          </>
        )}
      </div>
    </section>
  );
}

function P({ t, children }: { t: Th; children: ReactNode }) {
  return <p style={{ ...ty.bodyPublic, color: t.textSecondary, margin: 0 }}>{children}</p>;
}

function Pair({ t, l, desktop, phone }: { t: Th; l: Layout; desktop: ShotId; phone: ShotId }) {
  if (l.phone) return <PhoneShot t={t} id={phone} width={Math.min(300, l.w - 2 * l.pad)} />;
  return (
    <div style={{ position: "relative", width: "100%", paddingBottom: l.twoCol ? 56 : 72 }}>
      <div style={{ width: l.twoCol ? "92%" : "100%" }}>
        <DesktopShot t={t} id={desktop} />
      </div>
      <div style={{ position: "absolute", right: 0, bottom: 0, width: "36%" }}>
        <PhoneShot t={t} id={phone} width={999} />
      </div>
    </div>
  );
}

function PlanCard({ t, pro, avail, items }: { t: Th; pro?: boolean; avail: Avail; items: string[] }) {
  return (
    <div style={{ ...card(t), padding: 24, boxShadow: pro ? `0 0 0 1px ${t.accentEdge}` : card(t).boxShadow }}>
      <div style={{ ...ty.title2, color: t.text }}>
        {pro ? "Pro" : "Free"}
        {pro ? <ProChip t={t} /> : null}
      </div>
      {pro ? <Availability t={t} avail={avail} /> : <p style={{ ...ty.callout, color: t.textSecondary, margin: "8px 0 0" }}>{COPY.plans.freeNote}</p>}
      <ul style={{ listStyle: "none", padding: 0, margin: "20px 0 0", display: "flex", flexDirection: "column", gap: 10 }}>
        {items.map((f) => (
          <li key={f} style={{ display: "flex", gap: 10, ...ty.body, color: t.text }}>
            <Check size={16} strokeWidth={2} color={pro ? t.accentText : t.textSecondary} style={{ marginTop: 2, flexShrink: 0 }} aria-hidden />
            {f}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Landing({ t, w, cta, avail }: { t: Th; w: number; cta: Cta; avail: Avail }) {
  const l = layoutFor(w);
  const phoneW = Math.min(300, w - 2 * l.pad);
  return (
    <div style={{ width: w, background: t.canvas, color: t.text, fontFamily: FONT }}>
      <Header t={t} l={l} cta={cta} />
      <main>
        {/* 5.1 Hero */}
        <section aria-labelledby="hero" style={{ background: `radial-gradient(80% 60% at 50% 0%, ${t.canvasWash}, transparent 70%)` }}>
          <div
            style={{
              maxWidth: 1200,
              margin: "0 auto",
              padding: `${l.phone ? 48 : 96}px ${l.pad}px`,
              display: "grid",
              gridTemplateColumns: l.twoCol ? "5fr 7fr" : "1fr",
              gap: l.twoCol ? 48 : 40,
              alignItems: "center",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <Label t={t}>{COPY.heroLabel}</Label>
              <h1 id="hero" style={{ ...(l.twoCol ? ty.hero : ty.heroSm), margin: 0 }}>
                <span style={{ display: "block", color: t.text }}>{COPY.heroTitleA}</span>
                <span style={{ display: "block", color: t.textSecondary }}>{COPY.heroTitleB}</span>
              </h1>
              <P t={t}>{COPY.heroBody}</P>
              <CtaBlock t={t} cta={cta} />
            </div>
            <figure style={{ margin: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
              <Pair t={t} l={l} desktop="today" phone="today" />
              <figcaption style={{ ...ty.caption, color: t.textSecondary }}>{COPY.heroCaption}</figcaption>
            </figure>
          </div>
        </section>

        {/* 5.2 Today in one look */}
        <Section t={t} l={l} id="today" label={COPY.today.label} title={COPY.today.title} media={<PhoneShot t={t} id="spotlight" width={phoneW} />}>
          <P t={t}>{COPY.today.body}</P>
          <HelpLink t={t} link={COPY.today.help} />
        </Section>

        {/* 5.3 The call (Pro) */}
        <Section
          t={t}
          l={l}
          id="call"
          label={COPY.call.label}
          pro
          title={COPY.call.title}
          flip
          media={l.twoCol ? <DesktopShot t={t} id="exercise" /> : <PhoneShot t={t} id="exercise" width={phoneW} />}
        >
          {COPY.call.body.map((b) => (
            <P key={b} t={t}>{b}</P>
          ))}
          <HelpLink t={t} link={COPY.call.help} />
        </Section>

        {/* 5.4 The log */}
        <Section
          t={t}
          l={l}
          id="log"
          label={COPY.log.label}
          title={COPY.log.title}
          media={l.twoCol ? <Pair t={t} l={l} desktop="history" phone="workout" /> : <PhoneShot t={t} id="workout" width={phoneW} />}
        >
          <P t={t}>{COPY.log.body}</P>
          <HelpLink t={t} link={COPY.log.help} />
        </Section>

        {/* 5.5 Per gym: no image (RD-D-16) */}
        <Section t={t} l={l} id="gyms" label={COPY.gyms.label} title={COPY.gyms.title}>
          <P t={t}>{COPY.gyms.body}</P>
          <div style={{ display: "flex", alignItems: "center", gap: 8, ...ty.callout, color: t.textSecondary }}>
            <MapPin size={16} strokeWidth={2} aria-hidden />
            {COPY.gyms.line}
          </div>
          <HelpLink t={t} link={COPY.gyms.help} />
        </Section>

        {/* 5.6 Friends, with the privacy line (RD-D-14) */}
        <Section t={t} l={l} id="friends" label={COPY.friends.label} title={COPY.friends.title} flip media={<PhoneShot t={t} id="profile" width={phoneW} />}>
          <P t={t}>{COPY.friends.body}</P>
          <div style={{ ...card(t, 16), padding: 16, display: "flex", gap: 12 }}>
            <Lock size={20} strokeWidth={1.75} color={t.text} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden />
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ ...ty.bodyStrong, color: t.text }}>{COPY.friends.privacy}</span>
              <span style={{ ...ty.callout, color: t.textSecondary }}>{COPY.friends.privacySub}</span>
            </div>
          </div>
          <HelpLink t={t} link={COPY.friends.help} />
        </Section>

        {/* 5.7 Help built in */}
        <Section t={t} l={l} id="help" label={COPY.help.label} title={COPY.help.title} media={<PhoneShot t={t} id="help" width={phoneW} />}>
          <P t={t}>{COPY.help.body}</P>
          <div>
            <Btn t={t} kind="secondary">
              <CircleQuestionMark size={20} strokeWidth={1.75} aria-hidden />
              {COPY.help.action}
            </Btn>
          </div>
        </Section>

        {/* 5.8 The boundary: a card, not a photo band */}
        <section aria-labelledby="boundary" style={{ borderTop: `1px solid ${t.edge}` }}>
          <div style={{ maxWidth: 1200, margin: "0 auto", padding: `${l.phone ? 64 : 96}px ${l.pad}px` }}>
            <div style={{ ...card(t), padding: l.phone ? 24 : 48, display: "flex", flexDirection: "column", gap: 14, maxWidth: 760 }}>
              <Label t={t}>{COPY.boundary.label}</Label>
              <h2 id="boundary" style={{ ...ty.title1, margin: 0 }}>
                {COPY.boundary.title}
              </h2>
              {COPY.boundary.body.map((b) => (
                <P key={b} t={t}>{b}</P>
              ))}
            </div>
          </div>
        </section>

        {/* 5.9 Plans: shared lists, no price (RD-D-15, RD-D-17) */}
        <section aria-labelledby="plans" style={{ borderTop: `1px solid ${t.edge}` }}>
          <div style={{ maxWidth: 1200, margin: "0 auto", padding: `${l.phone ? 64 : 96}px ${l.pad}px`, display: "flex", flexDirection: "column", gap: 24 }}>
            <Label t={t}>{COPY.plans.label}</Label>
            <h2 id="plans" style={{ ...ty.title1, margin: 0 }}>
              {COPY.plans.title}
            </h2>
            <P t={t}>{COPY.plans.intro}</P>
            <div style={{ display: "grid", gridTemplateColumns: l.phone ? "1fr" : "1fr 1fr", gap: 16 }}>
              <PlanCard t={t} avail={avail} items={FREE_FEATURES} />
              <PlanCard t={t} pro avail={avail} items={PRO_FEATURES} />
            </div>
            <div>
              <Btn t={t} kind="text">
                {COPY.plans.seePricing}
                <ChevronRight size={16} strokeWidth={2} aria-hidden />
              </Btn>
            </div>
          </div>
        </section>

        {/* 5.10 Where it runs (RD-D-12, RD-D-13) */}
        <Section t={t} l={l} id="platforms" label={COPY.platforms.label} title={COPY.platforms.title}>
          {COPY.platforms.body.map((b) => (
            <P key={b} t={t}>{b}</P>
          ))}
          <HelpLink t={t} link={COPY.platforms.help} />
        </Section>

        {/* 5.11 Closing call to action */}
        <section aria-labelledby="get-started" style={{ borderTop: `1px solid ${t.edge}` }}>
          <div style={{ maxWidth: 1200, margin: "0 auto", padding: `${l.phone ? 64 : 96}px ${l.pad}px` }}>
            <div style={{ ...card(t), padding: l.phone ? 28 : 56, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
              <Label t={t}>{COPY.final.label}</Label>
              <h2 id="get-started" style={{ ...(l.phone ? ty.title1 : ty.heroSm), margin: 0 }}>
                {COPY.final.title}
              </h2>
              <div style={{ maxWidth: 560 }}>
                <P t={t}>{COPY.final.body}</P>
              </div>
              <CtaBlock t={t} cta={cta} center />
            </div>
          </div>
        </section>
      </main>
      <footer style={{ borderTop: `1px solid ${t.edge}` }}>
        <div
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            padding: `40px ${l.pad}px`,
            display: "flex",
            flexDirection: l.phone ? "column" : "row",
            justifyContent: "space-between",
            gap: 16,
            ...ty.callout,
            color: t.textSecondary,
          }}
        >
          <nav aria-label="Footer" style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
            {["Pricing", "Changelog", "Help", "Privacy Policy"].map((x) => (
              <span key={x} style={{ minHeight: 44, display: "inline-flex", alignItems: "center" }}>
                {x}
              </span>
            ))}
          </nav>
          <span>© Overload</span>
        </div>
      </footer>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Other frames

function ChangelogEmpty({ t }: { t: Th }) {
  return (
    <div style={{ width: 640, background: t.canvas, padding: 32, fontFamily: FONT, color: t.text }}>
      <h1 style={{ ...ty.title1, margin: 0 }}>Changelog</h1>
      <p style={{ ...ty.body, color: t.textSecondary }}>
        Overload's release history, newest first. Every release here also shows up in the app under What's New.
      </p>
      <div style={{ ...card(t), padding: 32, textAlign: "center", marginTop: 16 }}>
        <div style={{ ...ty.bodyStrong }}>No public release notes yet.</div>
        <div style={{ ...ty.callout, color: t.textSecondary, marginTop: 6 }}>
          Signed in, you'll find every update to Overload in the app under What's New.
        </div>
      </div>
    </div>
  );
}

function OgImage({ t }: { t: Th }) {
  // 1200 × 630, dark only, shown at half size. The lockup is the shipped
  // OverloadLockup composition (mark + word), captured, not the black logo
  // PNG; no tagline, no glow (design §8, RD-D-58).
  return (
    <div
      style={{
        width: 600,
        height: 315,
        background: `radial-gradient(70% 70% at 20% 30%, ${t.canvasWash}, transparent 70%), ${t.canvas}`,
        position: "relative",
        overflow: "hidden",
        fontFamily: FONT,
        boxShadow: `0 0 0 1px ${t.edge}`,
      }}
    >
      <div style={{ position: "absolute", left: 40, top: 140, transform: "scale(1.4)", transformOrigin: "left center" }}>
        <Lockup t={t} />
      </div>
      <div style={{ position: "absolute", left: 250, top: 48, width: 420 }}>
        <DesktopShot t={t} id="today" />
      </div>
    </div>
  );
}

function AdminLabels({ t }: { t: Th }) {
  return (
    <div style={{ display: "flex", gap: 16, flexWrap: "wrap", background: t.canvas, padding: 24, fontFamily: FONT, color: t.text }}>
      <div style={{ ...card(t, 16), padding: 16, width: 220 }}>
        <div style={{ ...ty.title2, ...NUM }}>37</div>
        <div style={{ ...ty.caption, color: t.text }}>Creator campaign signups</div>
        <div style={{ ...ty.caption, color: t.textSecondary }}>Historical: recorded until the campaign page closed</div>
      </div>
      <div style={{ ...card(t, 16), padding: 16, width: 380 }}>
        <div style={{ ...ty.headline }}>Promotion code</div>
        <div style={{ ...ty.body, marginTop: 4 }}>BLIZZY — 25% off Pro for 3 months</div>
        <div style={{ ...ty.body, color: t.textSecondary, ...NUM }}>
          Redemptions <span style={{ color: t.text }}>12 / 200</span>
        </div>
        <div style={{ ...ty.caption, color: t.textSecondary, marginTop: 6 }}>
          From the creator campaign. Its page closed (OVE-118); Stripe Checkout still accepts the code while it is active in Stripe.
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Preview chrome (outside the product frames)

type View = "landing" | "changelog" | "og" | "admin";
type Scheme = "light" | "dark" | "both";

function Seg<V extends string | number>({ value, options, onChange }: { value: V; options: V[]; onChange: (v: V) => void }) {
  return (
    <div style={{ display: "inline-flex", gap: 4, padding: 3, borderRadius: 10, background: "#00000010" }}>
      {options.map((o) => (
        <button
          key={String(o)}
          onClick={() => onChange(o)}
          style={{
            border: "none",
            borderRadius: 8,
            padding: "4px 10px",
            fontFamily: FONT,
            fontSize: 12,
            cursor: "pointer",
            background: o === value ? "#ffffff" : "transparent",
          }}
        >
          {String(o)}
        </button>
      ))}
    </div>
  );
}

export default function Preview() {
  const [view, setView] = useState<View>("landing");
  const [w, setW] = useState<390 | 768 | 1024 | 1440>(390);
  const [scheme, setScheme] = useState<Scheme>("both");
  const [cta, setCta] = useState<Cta>("public");
  const [avail, setAvail] = useState<Avail>("period");
  const themes: Th[] = scheme === "both" ? [T.light, T.dark] : [T[scheme]];

  return (
    <div style={{ fontFamily: FONT, padding: 16, background: "#d9dde4", minHeight: "100vh" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 16, alignItems: "center", fontSize: 12 }}>
        <strong>O2-D preview</strong>
        <Seg value={view} options={["landing", "changelog", "og", "admin"]} onChange={setView} />
        {view === "landing" ? (
          <>
            <Seg value={w} options={[390, 768, 1024, 1440]} onChange={setW} />
            <Seg value={cta} options={["public", "closed", "signedIn"]} onChange={setCta} />
            <Seg value={avail} options={["period", "notOnSale", "onSale"]} onChange={setAvail} />
          </>
        ) : null}
        {view !== "og" ? <Seg value={scheme} options={["light", "dark", "both"]} onChange={setScheme} /> : null}
      </div>
      <div style={{ display: "flex", gap: 24, alignItems: "flex-start", overflowX: "auto" }}>
        {view === "og" ? (
          <OgImage t={T.dark} />
        ) : (
          themes.map((t) => (
            <div key={t.scheme} style={{ flexShrink: 0 }}>
              <div style={{ fontSize: 11, marginBottom: 6 }}>
                {view} · {view === "landing" ? `${w} px · ` : ""}
                {t.scheme}
              </div>
              {view === "landing" ? <Landing t={t} w={w} cta={cta} avail={avail} /> : null}
              {view === "changelog" ? <ChangelogEmpty t={t} /> : null}
              {view === "admin" ? <AdminLabels t={t} /> : null}
            </div>
          ))
        )}
      </div>
      <p style={{ fontSize: 11, marginTop: 16, maxWidth: 720 }}>
        Grey-framed screens are stand-ins. The page shows real captures of the seeded demo account (spec §9); the badge names the
        file.
      </p>
    </div>
  );
}
