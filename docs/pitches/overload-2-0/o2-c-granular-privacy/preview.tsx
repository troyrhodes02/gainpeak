// Overload 2.0 · C — UI preview: Granular Social Privacy (self-contained).
// Inline Layered token values (packages/shared/src/design/tokens.ts) and mock
// data only; no app imports, no data modules, no network.
//
// Frames, each labelled with its design.md section:
// - iPhone 390 × 844: S1 Profile & privacy with SHOWN TO FRIENDS (light,
//   dark), saving and failed states, the read-failed state; P1 a friend's
//   profile with "Shown by" (dark, light), a friend who shows nothing, a
//   request (new note), the blocked state after the fix (no bio), not found;
//   Y1 your profile's WHAT FRIENDS SEE (something shown, nothing shown, error).
// - Web phone 390: Profile & privacy above the five-tab bar.
// - Web desktop 1440 × 900: Profile & privacy (control on the right); Friends
//   list and a friend's profile with "Shown by" in the right pane; your
//   profile with WHAT FRIENDS SEE in the side column.
//
// OWNER GATE (spec §16 Gate 0, RD-C-46): New best sets (lift names only) is the
// baseline. Workout count (OD-C-2) and Current block (OD-C-3) are drawn so the
// owner can judge them; each is built only if approved, and the Gate 0 docs
// commit removes the frames and copy of any category the owner declines.
//
// Decisions carried (spec.md Resolved Decisions): RD-C-1 candidate categories;
// RD-C-2 / RD-C-7 new best sets are library lift names only, never a weight,
// reps or date; RD-C-8 / RD-C-50 current block is its week only by default
// (name only under OD-C-3 option c); RD-C-9 / RD-C-51 workout count is all
// time, counted to the owner's yesterday; RD-C-54 a row is disabled while its
// save is pending; RD-C-56 no copy says "plans are never shown"; RD-C-10 an off category and an empty one read the same; RD-C-11
// no Public; RD-C-22 an account you blocked always reads as blocked, with no
// bio; RD-C-25 each row saves at once; RD-C-26 Only me | Friends segmented
// controls, never accent-filled; RD-C-27 Shown by {name} above Between you;
// RD-C-28 the You card; RD-C-30 the rewritten lines. No glow (OD-15).
//
// Icons: Lucide glyphs stand in for the mapped SF Symbols on iPhone. New map
// entry: shownToFriends = eye (SF "eye").
//
// Excluded from type-checking, linting, formatting checks and the production
// build (docs/pitches/**/preview.*).
import { useState, type CSSProperties, type ReactNode } from "react";
import {
  Ban,
  CalendarCheck,
  CalendarRange,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleQuestionMark,
  CircleUserRound,
  Clock,
  Copy,
  Ellipsis,
  Eye,
  EyeOff,
  Layers,
  Lock,
  RotateCcwClock,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Trophy,
  TriangleAlert,
  UserPlus,
  UserRound,
  UserX,
  type LucideIcon,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Tokens (Layered names; values from the shared token files)

const T = {
  light: {
    canvas: "#eef1f6",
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
    recordText: "#0050e0",
    destructive: "#b42318",
    destructiveSoft: "#b4231814",
    glass: "#ffffffb8",
    glassSolid: "#ffffff",
    glassEdge: "#0c122017",
    scheme: "light",
  },
  dark: {
    canvas: "#090a0d",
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
    recordText: "#6a9bff",
    destructive: "#e5484d",
    destructiveSoft: "#e5484d1f",
    glass: "#1c1f26b8",
    glassSolid: "#1c1f26",
    glassEdge: "#ffffff1a",
    scheme: "dark",
  },
};
type Th = { [K in keyof typeof T.light]: string };
const L = T.light;
const D = T.dark;

const FONT = "Geist, system-ui, -apple-system, sans-serif";
const NUM: CSSProperties = { fontVariantNumeric: "tabular-nums" };

const ty = {
  title1: { fontSize: 30, fontWeight: 600, letterSpacing: "-0.02em" },
  title2: { fontSize: 22, fontWeight: 600, letterSpacing: "-0.01em" },
  headline: { fontSize: 17, fontWeight: 600 },
  bodyStrong: { fontSize: 16, fontWeight: 600 },
  body: { fontSize: 16, fontWeight: 400, lineHeight: "24px" },
  callout: { fontSize: 15, fontWeight: 400, lineHeight: "21px" },
  caption: { fontSize: 13, fontWeight: 400 },
  label: {
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
  },
} satisfies Record<string, CSSProperties>;

const card = (t: Th, radius = 20): CSSProperties => ({
  background:
    t.scheme === "dark"
      ? `linear-gradient(180deg, ${t.surfaceTop}, ${t.surface} 96px)`
      : t.surface,
  borderRadius: radius,
  boxShadow: `0 0 0 1px ${t.cardRing}`,
});

// ---------------------------------------------------------------------------
// Shared words (spec §7.1) — mock copies of packages/shared/src/profile/visibility-copy.ts
// and the rewritten lines of profile/copy.ts, settings/rows.ts and social/copy.ts.

type Category = "recent_bests" | "current_block" | "workout_count";
type Visibility = "only_me" | "friends";

const COPY = {
  privacyIntro:
    "What other Overload users see: your username, and the name and bio you add here. Friends also see anything you choose to show them below.",
  shownToFriends: "Shown to friends",
  rows: {
    recent_bests: {
      title: "New best sets",
      help: "Lifts where you set a new best set in the 30 days before today. Lift names only, never weights or reps.",
    },
    // OD-C-3 (b), the default if approved. Option (c) would read:
    // title "Current block", help "Its name, exactly as you typed it, and its
    // week, like "Week 3 of 6". When you start a new block, its name shows
    // instead. Never its sessions or exercises."
    current_block: {
      title: "Current block week",
      help: 'Which week of your active block you\'re in, like "Week 3 of 6". Never its name, sessions or exercises.',
    },
    // OD-C-2, only if approved.
    workout_count: {
      title: "Workout count",
      help: "How many workouts you've finished, as one number. Today's workouts count from tomorrow.",
    },
  } satisfies Record<Category, { title: string; help: string }>,
  visibility: { only_me: "Only me", friends: "Friends" } satisfies Record<Visibility, string>,
  footerStrong: "Only me until you change it.",
  footerRest:
    "Only your friends see what you turn on, never anyone else, and nothing beyond what each row says.",
  seeWhatFriendsSee: "See what friends see",
  saving: "Saving…",
  saved: "Saved",
  saveFailed: "Couldn't save. Try again.",
  loadFailed: "Couldn't load what you show friends.",
  retry: "Retry",
  shownBy: (n: string) => `Shown by ${n}`,
  newBestSet: "New best set",
  last30: "In the 30 days before today",
  blockWeek: (w: number, of: number) => `Week ${w} of ${of}`,
  currentBlock: "Current block",
  currentBlockSub: (w: number, of: number) => `Current block · week ${w} of ${of}`, // option (c) only
  workoutCount: (n: number) => (n === 1 ? "1 workout" : `${n} workouts`),
  workoutCountSub: "Finished before today",
  shownBecause: (n: string) => [
    `Shown because ${n} chose to show it to friends.`,
    "Nothing else about their training is shown.",
  ],
  privacyLine: (n: string) => [
    `${n}'s training stays private.`,
    "Friends see a name, username and bio, and only what each person chooses to show them.",
  ],
  incomingNote: (n: string) => `${n} wants to be friends. Friends see only what you choose to show them.`,
  blockedNote: (n: string) => [
    "You blocked this account.",
    `${n} can't find you, see your profile or send you anything. ${n} isn't told.`,
  ],
  whatFriendsSee: "What friends see",
  change: "Change",
  nothingShownStrong: "Friends see your name, username and bio.",
  nothingShownRest: "Nothing about your training is shown.",
  chooseWhat: "Choose what friends see",
  youCardFailed: "Couldn't load what friends see.",
  friendFailed: (n: string) => `Couldn't load what ${n} shows friends.`,
  ownerNoteStrong: "Only you see Highlights, Blocks and Workouts.",
  ownerNoteRest: "What friends see is shown above.",
  betweenYou: "Between you",
  allInShared: "All in Shared",
  sendWorkout: "Send a workout",
  notFound: "We couldn't find that person.",
  notFoundHelp: "Check the username and try again.",
  searchAgain: "Search again",
};

// ---------------------------------------------------------------------------
// Mock data (mock data vocabulary: Sam Rivera, Jordan Lee, lbs)

const ME = {
  username: "sam_lifts",
  displayName: "Sam Rivera",
  bio: "Upper/lower, four days a week. Chasing a 225 bench.",
};

// ShowcaseDto exactly as the server projects it (spec §7.3): library lift
// names; and only if approved, a week and a count. `name` exists only under
// OD-C-3 option (c). No weight, reps, date, gym, id or Pro value exists.
type Showcase = {
  recentBests?: { exerciseName: string }[];
  currentBlock?: { week: number; weeks: number; name?: string };
  workoutCount?: number;
};

const JORDAN_SHOWS: Showcase = {
  recentBests: [{ exerciseName: "Barbell Back Squat" }, { exerciseName: "Barbell Bench Press" }],
  currentBlock: { week: 3, weeks: 8 },
  workoutCount: 142,
};
// OD-C-3 option (c) only: the block's name as typed.
const JORDAN_SHOWS_NAMED: Showcase = { ...JORDAN_SHOWS, currentBlock: { name: "Meet Prep", week: 3, weeks: 8 } };
const MY_SHOWS: Showcase = {
  recentBests: [{ exerciseName: "Romanian Deadlift" }, { exerciseName: "Barbell Bench Press" }, { exerciseName: "Overhead Press" }],
  currentBlock: { week: 4, weeks: 6 },
};
const MY_SETTINGS: Record<Category, Visibility> = {
  recent_bests: "friends",
  current_block: "friends",
  workout_count: "only_me",
};

const JORDAN = {
  username: "jordan_lee",
  displayName: "Jordan Lee",
  bio: "Powerlifting, three days a week. Squat first, always.",
};

const BETWEEN = [
  { icon: Layers, title: "Hypertrophy Base", sub: "Training block from Jordan Lee · waiting for you", action: "Open" as const },
  { icon: Copy, title: "Push Day", sub: "Workout from Jordan Lee · added Nov 30", action: "chevron" as const },
];

// ---------------------------------------------------------------------------
// Primitives (as Phase B's preview)

function Icon({ i: I, t, size = 20, color }: { i: LucideIcon; t: Th; size?: number; color?: string }) {
  return <I aria-hidden size={size} strokeWidth={size <= 16 ? 2 : 1.75} color={color ?? t.textSecondary} />;
}

function Avatar({ t, size, ring }: { t: Th; size: number; ring?: "accent" }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size,
        flexShrink: 0,
        display: "grid",
        placeItems: "center",
        background: t.surfaceRaised,
        boxShadow: `0 0 0 ${ring ? 1.5 : 1}px ${ring ? t.accentEdge : t.edgeStrong}`,
      }}
    >
      <UserRound aria-hidden size={size * 0.42} strokeWidth={1.5} color={t.textSecondary} />
    </div>
  );
}

function Btn({
  t,
  children,
  kind = "secondary",
  icon,
  full,
  small,
}: {
  t: Th;
  children: ReactNode;
  kind?: "primary" | "secondary" | "soft";
  icon?: LucideIcon;
  full?: boolean;
  small?: boolean;
}) {
  // OD-15: primary is a solid fill with no shadow.
  const bg = kind === "primary" ? t.accent : kind === "soft" ? t.accentSoft : t.surfaceRaised;
  const fg = kind === "primary" ? t.onAccent : kind === "soft" ? t.accentText : t.text;
  return (
    <button
      type="button"
      style={{
        fontFamily: FONT,
        height: small ? 36 : 44,
        padding: small ? "0 14px" : "0 16px",
        borderRadius: 999,
        border: "none",
        boxShadow: kind === "secondary" ? `inset 0 0 0 1px ${t.edgeStrong}` : "none",
        background: bg,
        color: fg,
        fontSize: small ? 14 : 15,
        fontWeight: 600,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        flex: full ? 1 : undefined,
        cursor: "pointer",
      }}
    >
      {icon ? <Icon i={icon} t={t} size={18} color={fg} /> : null}
      {children}
    </button>
  );
}

function Tile({ t, i }: { t: Th; i: LucideIcon }) {
  return (
    <span
      style={{
        width: 36,
        height: 36,
        borderRadius: 10,
        background: t.surfaceRaised,
        boxShadow: `inset 0 0 0 1px ${t.edge}`,
        display: "grid",
        placeItems: "center",
        flexShrink: 0,
      }}
    >
      <Icon i={i} t={t} size={18} />
    </span>
  );
}

function Row({ t, icon, title, sub, trailing, first }: { t: Th; icon?: LucideIcon; title: ReactNode; sub?: ReactNode; trailing?: ReactNode; first?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 60, padding: "8px 14px", borderTop: first ? "none" : `1px solid ${t.edge}` }}>
      {icon ? <Tile t={t} i={icon} /> : null}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ ...ty.bodyStrong, color: t.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</div>
        {sub ? <div style={{ ...ty.caption, color: t.textSecondary }}>{sub}</div> : null}
      </div>
      {trailing}
    </div>
  );
}

function Group({ t, children }: { t: Th; children: ReactNode }) {
  return <div style={{ ...card(t, 18), overflow: "hidden" }}>{children}</div>;
}

function Label({ t, children, trailing }: { t: Th; children: ReactNode; trailing?: ReactNode }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", margin: "4px 4px 8px" }}>
      <span style={{ ...ty.label, color: t.textSecondary }}>{children}</span>
      {trailing ? <span style={{ fontSize: 13.5, fontWeight: 600, color: t.accentText }}>{trailing}</span> : null}
    </div>
  );
}

function Note({ t, icon, strong, rest, link }: { t: Th; icon: LucideIcon; strong?: string; rest: string; link?: string }) {
  return (
    <div
      role="note"
      style={{
        display: "flex",
        gap: 10,
        alignItems: "flex-start",
        padding: "12px 14px",
        borderRadius: 14,
        background: t.surfaceRaised,
        boxShadow: `inset 0 0 0 1px ${t.edge}`,
        ...ty.callout,
        color: t.textSecondary,
      }}
    >
      <span style={{ paddingTop: 2 }}>
        <Icon i={icon} t={t} size={16} />
      </span>
      <span>
        {strong ? <strong style={{ color: t.text, fontWeight: 600 }}>{strong} </strong> : null}
        {rest}
        {link ? (
          <span style={{ display: "block", marginTop: 6, color: t.accentText, fontWeight: 600, fontSize: 14 }}>{link} ›</span>
        ) : null}
      </span>
    </div>
  );
}

function Banner({ t, text }: { t: Th; text: string }) {
  return (
    <div
      role="alert"
      style={{
        display: "flex",
        gap: 10,
        alignItems: "center",
        padding: "10px 14px",
        borderRadius: 14,
        background: t.destructiveSoft,
        color: t.destructive,
        ...ty.callout,
        fontWeight: 600,
      }}
    >
      <Icon i={TriangleAlert} t={t} size={16} color={t.destructive} />
      {text}
    </div>
  );
}

function Skel({ t, w, h, r = 8 }: { t: Th; w: number | string; h: number; r?: number }) {
  return <div style={{ width: w, height: h, borderRadius: r, background: t.surfaceInset }} />;
}

/**
 * Only me | Friends. A privacy choice, not a call to action: the selected
 * segment is `surface` with an `edgeStrong` ring, never the accent (RD-C-26).
 * A radiogroup on the web; arrow keys move and save.
 */
function Segmented({
  t,
  label,
  value,
  onChange,
  disabled,
  width,
}: {
  t: Th;
  label: string;
  value: Visibility;
  onChange?: (v: Visibility) => void;
  disabled?: boolean;
  width?: number;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={`${label}, shown to`}
      style={{
        display: "flex",
        padding: 3,
        gap: 3,
        borderRadius: 12,
        background: t.surfaceInset,
        width: width ?? "100%",
        opacity: 1,
      }}
    >
      {(["only_me", "friends"] as const).map((v) => {
        const on = v === value;
        return (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange?.(v)}
            style={{
              flex: 1,
              minHeight: 38,
              border: "none",
              borderRadius: 10,
              fontFamily: FONT,
              fontSize: 15,
              fontWeight: on ? 600 : 500,
              background: on ? t.surface : "transparent",
              boxShadow: on ? `0 0 0 1px ${t.edgeStrong}` : "none",
              color: disabled ? t.textSecondary : on ? t.text : t.textSecondary,
              cursor: disabled ? "default" : "pointer",
            }}
          >
            {COPY.visibility[v]}
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Frames

const TABS: { label: string; icon: LucideIcon }[] = [
  { label: "Today", icon: Sun },
  { label: "History", icon: RotateCcwClock },
  { label: "Plan", icon: CalendarRange },
  { label: "Goals", icon: Target },
  { label: "You", icon: CircleUserRound },
];

function TabBar({ t }: { t: Th }) {
  return (
    <div
      style={{
        position: "absolute",
        left: 12,
        right: 12,
        bottom: 22,
        height: 64,
        borderRadius: 32,
        background: t.glass,
        backdropFilter: "blur(20px)",
        boxShadow: `0 0 0 1px ${t.glassEdge}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-around",
      }}
    >
      {TABS.map((tab) => {
        const on = tab.label === "You";
        return (
          <div
            key={tab.label}
            style={{ display: "grid", justifyItems: "center", gap: 2, width: 64, padding: "6px 0", borderRadius: 24, background: on ? t.accentSoft : "transparent" }}
          >
            <Icon i={tab.icon} t={t} size={20} color={on ? t.accentText : t.textSecondary} />
            <span style={{ fontSize: 11, fontWeight: 600, color: on ? t.accentText : t.textSecondary }}>{tab.label}</span>
          </div>
        );
      })}
    </div>
  );
}

function Phone({ t, label, children, web, url }: { t: Th; label: string; children: ReactNode; web?: boolean; url?: string }) {
  return (
    <figure style={{ margin: 0 }}>
      <figcaption style={{ fontFamily: FONT, fontSize: 13, color: "#566074", marginBottom: 8, maxWidth: 390 }}>{label}</figcaption>
      <div
        style={{
          position: "relative",
          width: 390,
          height: 844,
          borderRadius: 48,
          overflow: "hidden",
          background: t.canvas,
          color: t.text,
          fontFamily: FONT,
          colorScheme: t.scheme as "light" | "dark",
          boxShadow: "0 0 0 10px #111, 0 0 0 11px #333",
        }}
      >
        <div style={{ height: 54, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 30px", fontSize: 16, fontWeight: 600 }}>
          <span style={NUM}>9:41</span>
          <span style={{ width: 120, height: 32, borderRadius: 20, background: "#000" }} />
          <span style={{ fontSize: 12 }}>●●●</span>
        </div>
        <div style={{ position: "absolute", top: 54, left: 0, right: 0, bottom: 0, overflow: "hidden", padding: "6px 16px 120px" }}>{children}</div>
        <TabBar t={t} />
        {web ? (
          <div
            style={{
              position: "absolute",
              left: 12,
              right: 12,
              bottom: 8,
              height: 44,
              borderRadius: 22,
              background: t.surfaceRaised,
              display: "grid",
              placeItems: "center",
              fontSize: 14,
              color: t.text,
            }}
          >
            {url}
          </div>
        ) : null}
      </div>
    </figure>
  );
}

function Desktop({ t, label, active, children }: { t: Th; label: string; active: "Profile" | "Friends" | "Settings"; children: ReactNode }) {
  return (
    <figure style={{ margin: 0 }}>
      <figcaption style={{ fontFamily: FONT, fontSize: 13, color: "#566074", marginBottom: 8 }}>{label}</figcaption>
      <div
        style={{
          width: 1440,
          height: 900,
          display: "flex",
          background: t.canvas,
          color: t.text,
          fontFamily: FONT,
          colorScheme: t.scheme as "light" | "dark",
          borderRadius: 12,
          overflow: "hidden",
          boxShadow: "0 0 0 1px #0002",
        }}
      >
        <aside
          style={{
            width: 248,
            padding: "24px 14px",
            borderRight: `1px solid ${t.edge}`,
            background: t.scheme === "dark" ? t.surface : t.surfaceRaised,
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}
        >
          <div style={{ ...ty.headline, padding: "0 10px 18px" }}>Overload</div>
          {TABS.map((n) => {
            const on = n.label === "You";
            return (
              <div key={n.label}>
                <div
                  style={{
                    display: "flex",
                    gap: 12,
                    alignItems: "center",
                    height: 40,
                    padding: "0 10px",
                    borderRadius: 12,
                    background: on && active !== "Settings" ? t.surface : "transparent",
                    boxShadow: on && active !== "Settings" ? `0 0 0 1px ${t.edgeStrong}` : "none",
                    fontSize: 15,
                    fontWeight: on ? 600 : 400,
                  }}
                >
                  <Icon i={n.icon} t={t} size={18} color={on ? t.accentText : t.textSecondary} />
                  {n.label}
                </div>
                {on
                  ? (["Profile", "Friends", "Shared"] as const).map((s) => (
                      <div
                        key={s}
                        style={{ height: 36, display: "flex", alignItems: "center", padding: "0 12px 0 44px", fontSize: 14, fontWeight: s === active ? 600 : 400, color: s === active ? t.text : t.textSecondary }}
                      >
                        {s}
                      </div>
                    ))
                  : null}
              </div>
            );
          })}
          <div style={{ flex: 1 }} />
          <div style={{ display: "flex", gap: 12, alignItems: "center", height: 40, padding: "0 10px", fontSize: 15 }}>
            <Icon i={CircleQuestionMark} t={t} size={18} /> Help & guides
          </div>
          <div style={{ display: "flex", gap: 12, alignItems: "center", height: 40, padding: "0 10px", fontSize: 15 }}>
            <Icon i={Sparkles} t={t} size={18} /> What's New
          </div>
          <div style={{ borderTop: `1px solid ${t.edge}`, display: "flex", gap: 10, alignItems: "center", padding: "12px 10px 0", marginTop: 8 }}>
            <Avatar t={t} size={36} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{ME.displayName}</div>
              <div style={{ fontSize: 12, color: t.textSecondary }}>@{ME.username}</div>
            </div>
            <Icon i={Settings} t={t} size={18} color={active === "Settings" ? t.accentText : t.textSecondary} />
          </div>
        </aside>
        <main style={{ flex: 1, padding: "28px 32px", overflow: "hidden" }}>{children}</main>
      </div>
    </figure>
  );
}

function PushedHeader({ t, title, right }: { t: Th; title: string; right?: LucideIcon }) {
  const capsule: CSSProperties = { width: 44, height: 44, borderRadius: 22, display: "grid", placeItems: "center", background: t.surface, boxShadow: `0 0 0 1px ${t.edgeStrong}` };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0 14px" }}>
      <span aria-label="Back" style={capsule}>
        <Icon i={ChevronLeft} t={t} />
      </span>
      <div role="heading" aria-level={1} style={{ ...ty.headline, flex: 1, textAlign: "center" }}>
        {title}
      </div>
      {right ? (
        <span aria-label="More" style={capsule}>
          <Icon i={right} t={t} />
        </span>
      ) : (
        <span style={{ width: 44 }} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// S1 — Profile & privacy, SHOWN TO FRIENDS (design §6.1)

type RowState = "idle" | "saving" | "saved";

function VisibilitySection({
  t,
  initial = MY_SETTINGS,
  desktop,
  saving,
  failed,
  loadFailed,
  loading,
}: {
  t: Th;
  initial?: Record<Category, Visibility>;
  desktop?: boolean;
  saving?: Category;
  failed?: boolean;
  loadFailed?: boolean;
  loading?: boolean;
}) {
  const [values, setValues] = useState(initial);
  const [state, setState] = useState<Partial<Record<Category, RowState>>>(saving ? { [saving]: "saving" } : {});
  const choose = (c: Category, v: Visibility) => {
    // Saves that one category at once (PUT /me/visibility/{category}); the
    // preview fakes a quick success.
    setValues((s) => ({ ...s, [c]: v }));
    setState((s) => ({ ...s, [c]: "saving" }));
    setTimeout(() => setState((s) => ({ ...s, [c]: "saved" })), 500);
    setTimeout(() => setState((s) => ({ ...s, [c]: "idle" })), 2500);
  };
  return (
    <div>
      <Label t={t}>{COPY.shownToFriends}</Label>
      {failed ? (
        <div style={{ marginBottom: 10 }}>
          <Banner t={t} text={COPY.saveFailed} />
        </div>
      ) : null}
      <Group t={t}>
        {loadFailed ? (
          <div style={{ padding: 16, display: "grid", gap: 10, justifyItems: "start" }}>
            <div style={{ ...ty.callout, color: t.textSecondary }}>{COPY.loadFailed}</div>
            <Btn t={t} small>
              {COPY.retry}
            </Btn>
          </div>
        ) : (
          (Object.keys(COPY.rows) as Category[]).map((c, i) => {
            const r = COPY.rows[c];
            const st = state[c] ?? "idle";
            return (
              <div
                key={c}
                style={{
                  padding: "14px 16px",
                  borderTop: i === 0 ? "none" : `1px solid ${t.edge}`,
                  display: desktop ? "flex" : "grid",
                  gap: desktop ? 24 : 10,
                  alignItems: desktop ? "center" : undefined,
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ ...ty.bodyStrong }}>{r.title}</div>
                  <div style={{ ...ty.caption, color: t.textSecondary, marginTop: 2, lineHeight: "18px" }}>{r.help}</div>
                  {st !== "idle" ? (
                    <div role="status" style={{ ...ty.caption, color: t.textSecondary, marginTop: 4 }}>
                      {st === "saving" ? COPY.saving : COPY.saved}
                    </div>
                  ) : null}
                </div>
                {loading ? (
                  <Skel t={t} w={desktop ? 240 : "100%"} h={44} r={12} />
                ) : (
                  <Segmented t={t} label={r.title} value={values[c]} disabled={st === "saving"} onChange={(v) => choose(c, v)} width={desktop ? 240 : undefined} />
                )}
              </div>
            );
          })
        )}
      </Group>
      <div style={{ marginTop: 10 }}>
        <Note t={t} icon={ShieldCheck} strong={COPY.footerStrong} rest={COPY.footerRest} link={COPY.seeWhatFriendsSee} />
      </div>
    </div>
  );
}

function ShippedPrivacyTop({ t }: { t: Th }) {
  // Frame 7's shipped fields, unchanged (summarised): PROFILE and SEARCH.
  return (
    <>
      <div>
        <Label t={t}>Profile</Label>
        <Group t={t}>
          <Row t={t} first title="Display name" sub={ME.displayName} />
          <Row t={t} title="Bio" sub={ME.bio} />
        </Group>
      </div>
      <div>
        <Label t={t}>Search</Label>
        <Group t={t}>
          <Row
            t={t}
            first
            title="People can find me by username"
            trailing={<span style={{ width: 51, height: 31, borderRadius: 16, background: t.surfaceInset, boxShadow: `inset 0 0 0 1px ${t.edgeStrong}` }} />}
          />
        </Group>
      </div>
    </>
  );
}

function ShippedPrivacyBottom({ t }: { t: Th }) {
  return (
    <>
      <div>
        <Label t={t}>Who can send me workouts</Label>
        <div style={{ display: "flex", padding: 3, gap: 3, borderRadius: 12, background: t.surfaceInset }}>
          {["Anyone", "Friends only", "Nobody"].map((s) => (
            <span
              key={s}
              style={{
                flex: 1,
                textAlign: "center",
                padding: "9px 0",
                borderRadius: 10,
                fontSize: 14,
                fontWeight: s === "Friends only" ? 600 : 500,
                background: s === "Friends only" ? t.surface : "transparent",
                boxShadow: s === "Friends only" ? `0 0 0 1px ${t.edgeStrong}` : "none",
                color: s === "Friends only" ? t.text : t.textSecondary,
              }}
            >
              {s}
            </span>
          ))}
        </div>
      </div>
      <Group t={t}>
        <Row t={t} first icon={Ban} title="Blocked accounts" trailing={<span style={{ ...NUM, color: t.textSecondary }}>1 ›</span>} />
      </Group>
    </>
  );
}

function PrivacyScreen({ t, ...rest }: { t: Th; saving?: Category; failed?: boolean; loadFailed?: boolean; loading?: boolean; initial?: Record<Category, Visibility> }) {
  return (
    <div style={{ display: "grid", gap: 18 }}>
      <PushedHeader t={t} title="Profile & privacy" />
      <div style={{ ...ty.caption, color: t.textSecondary, lineHeight: "18px", margin: "-6px 4px 0" }}>{COPY.privacyIntro}</div>
      <ShippedPrivacyTop t={t} />
      <VisibilitySection t={t} {...rest} />
      <ShippedPrivacyBottom t={t} />
    </div>
  );
}

// Scrolled so SHOWN TO FRIENDS is in view, as a lifter reaches it.
function PrivacyScreenScrolled({ t, ...rest }: { t: Th; saving?: Category; failed?: boolean; loadFailed?: boolean; loading?: boolean; initial?: Record<Category, Visibility> }) {
  return (
    <div style={{ display: "grid", gap: 18 }}>
      <PushedHeader t={t} title="Profile & privacy" />
      <VisibilitySection t={t} {...rest} />
      <ShippedPrivacyBottom t={t} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// The showcase (design §6.2, §6.3): one component for the friend view and the
// You preview.

function ShowcaseTiles({ t, bests, columns }: { t: Th; bests: { exerciseName: string }[]; columns: number }) {
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${columns}, 1fr)`, gap: 10 }}>
        {bests.map((b) => (
          <div
            key={b.exerciseName}
            aria-label={`${COPY.newBestSet}: ${b.exerciseName}, ${COPY.last30.toLowerCase()}`}
            style={{ ...card(t, 16), padding: "12px 14px", display: "grid", gap: 6, minHeight: 84 }}
          >
            <span style={{ ...ty.caption, color: t.recordText, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
              <Icon i={Trophy} t={t} size={14} color={t.recordText} />
              {COPY.newBestSet}
            </span>
            <span style={{ ...ty.headline, lineHeight: "22px" }}>{b.exerciseName}</span>
          </div>
        ))}
      </div>
      <div style={{ ...ty.caption, color: t.textSecondary, margin: "8px 4px 0" }}>{COPY.last30}</div>
    </div>
  );
}

function Showcase({ t, s, columns = 2 }: { t: Th; s: Showcase; columns?: number }) {
  const rows: ReactNode[] = [];
  if (s.currentBlock)
    rows.push(
      s.currentBlock.name ? (
        <Row key="b" t={t} first={rows.length === 0} icon={Layers} title={s.currentBlock.name} sub={COPY.currentBlockSub(s.currentBlock.week, s.currentBlock.weeks)} />
      ) : (
        <Row key="b" t={t} first={rows.length === 0} icon={Layers} title={<span style={NUM}>{COPY.blockWeek(s.currentBlock.week, s.currentBlock.weeks)}</span>} sub={COPY.currentBlock} />
      ),
    );
  if (s.workoutCount)
    rows.push(<Row key="w" t={t} first={rows.length === 0} icon={CalendarCheck} title={<span style={NUM}>{COPY.workoutCount(s.workoutCount)}</span>} sub={COPY.workoutCountSub} />);
  return (
    <div style={{ display: "grid", gap: 10 }}>
      {s.recentBests?.length ? <ShowcaseTiles t={t} bests={s.recentBests} columns={columns} /> : null}
      {rows.length ? <Group t={t}>{rows}</Group> : null}
    </div>
  );
}

function isEmpty(s: Showcase) {
  return !s.recentBests?.length && !s.currentBlock && !s.workoutCount;
}

// ---------------------------------------------------------------------------
// P1 — a friend's profile (design §6.2, §6.4, §6.5)

type Rel = "friends" | "incoming" | "outgoing" | "blocked";

function PersonProfile({
  t,
  rel,
  name,
  username,
  bio,
  shows,
  failed,
  pane,
}: {
  t: Th;
  rel: Rel;
  name: string;
  username: string;
  bio?: string;
  shows?: Showcase;
  failed?: boolean;
  pane?: boolean;
}) {
  const hint = rel === "friends" ? "Friends" : rel === "incoming" ? "Wants to be friends" : rel === "outgoing" ? "Requested" : null;
  // RD-C-22: the blocked state never shows a bio, whatever the other account did.
  const shownBio = rel === "blocked" ? undefined : bio;
  const hasShowcase = rel === "friends" && !!shows && !isEmpty(shows);
  return (
    <div style={{ display: "grid", gap: 16 }}>
      {pane ? null : <PushedHeader t={t} title={`@${username}`} right={Ellipsis} />}
      <div style={{ display: "grid", justifyItems: "center", gap: 6, textAlign: "center" }}>
        <Avatar t={t} size={pane ? 96 : 88} />
        <div style={{ ...ty.title2, marginTop: 8 }}>{name}</div>
        <div style={{ ...ty.callout, color: t.textSecondary }}>
          @{username}
          {hint ? ` · ${hint}` : ""}
        </div>
        {shownBio ? <div style={{ ...ty.callout, maxWidth: 320 }}>{shownBio}</div> : null}
      </div>
      <div style={{ display: "flex", gap: 10, maxWidth: pane ? 420 : undefined, width: "100%", justifySelf: "center" }}>
        {rel === "friends" ? (
          <>
            <Btn t={t} icon={UserPlus} full>
              Friends <ChevronDown size={14} />
            </Btn>
            <Btn t={t} kind="primary" icon={Send} full>
              {COPY.sendWorkout}
            </Btn>
          </>
        ) : rel === "incoming" ? (
          <>
            <Btn t={t} kind="primary" icon={UserPlus} full>
              Accept
            </Btn>
            <Btn t={t} full>
              Decline
            </Btn>
          </>
        ) : rel === "outgoing" ? (
          <>
            <Btn t={t} icon={Clock} full>
              Requested <ChevronDown size={14} />
            </Btn>
            <Btn t={t} icon={Send} full>
              {COPY.sendWorkout}
            </Btn>
          </>
        ) : (
          <Btn t={t} full>
            Unblock
          </Btn>
        )}
      </div>
      {rel === "incoming" ? <Note t={t} icon={UserPlus} rest={COPY.incomingNote(name)} /> : null}
      {rel === "blocked" ? <Note t={t} icon={Ban} strong={COPY.blockedNote(name)[0]} rest={COPY.blockedNote(name)[1]} /> : null}
      {rel === "friends" && failed ? (
        <div>
          <Label t={t}>{COPY.shownBy(name)}</Label>
          <div style={{ ...card(t, 18), padding: 16, display: "grid", gap: 10, justifyItems: "start" }}>
            <div style={{ ...ty.callout, color: t.textSecondary }}>{COPY.friendFailed(name)}</div>
            <Btn t={t} small>
              {COPY.retry}
            </Btn>
          </div>
        </div>
      ) : null}
      {hasShowcase && shows ? (
        <div style={{ display: "grid", gap: 10 }}>
          <Label t={t}>{COPY.shownBy(name)}</Label>
          <Showcase t={t} s={shows} columns={pane ? 4 : 2} />
          <Note t={t} icon={Eye} strong={COPY.shownBecause(name)[0]} rest={COPY.shownBecause(name)[1]} />
        </div>
      ) : null}
      {rel === "friends" ? (
        <div>
          <Label t={t}>{COPY.betweenYou}</Label>
          <Group t={t}>
            {BETWEEN.map((b, i) => (
              <Row
                key={b.title}
                t={t}
                first={i === 0}
                icon={b.icon}
                title={b.title}
                sub={b.sub}
                trailing={
                  b.action === "Open" ? (
                    <Btn t={t} kind="soft" small>
                      Open
                    </Btn>
                  ) : (
                    <Icon i={ChevronRight} t={t} size={16} />
                  )
                }
              />
            ))}
          </Group>
          <div style={{ textAlign: "right", fontSize: 13.5, fontWeight: 600, color: t.accentText, marginTop: 8 }}>{COPY.allInShared} ›</div>
        </div>
      ) : null}
      {(rel === "friends" && !hasShowcase && !failed) || rel === "outgoing" ? (
        <Note t={t} icon={Lock} strong={COPY.privacyLine(name)[0]} rest={COPY.privacyLine(name)[1]} />
      ) : null}
    </div>
  );
}

function NotFound({ t }: { t: Th }) {
  return (
    <>
      <PushedHeader t={t} title="Profile" />
      <div style={{ display: "grid", justifyItems: "center", gap: 10, textAlign: "center", padding: "160px 16px" }}>
        <Tile t={t} i={UserX} />
        <div style={ty.headline}>{COPY.notFound}</div>
        <div style={{ ...ty.callout, color: t.textSecondary }}>{COPY.notFoundHelp}</div>
        <Btn t={t} small icon={Search}>
          {COPY.searchAgain}
        </Btn>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Y1 — your profile's WHAT FRIENDS SEE (design §6.3). The header, rows and
// tabs are Phase B's, summarised here as one bar so the new card is in view.

function WhatFriendsSee({ t, shows, failed, columns = 2 }: { t: Th; shows: Showcase; failed?: boolean; columns?: number }) {
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <Label t={t} trailing={COPY.change}>
        {COPY.whatFriendsSee}
      </Label>
      {failed ? (
        <div style={{ ...card(t, 18), padding: 16, display: "grid", gap: 10, justifyItems: "start" }}>
          <div style={{ ...ty.callout, color: t.textSecondary }}>{COPY.youCardFailed}</div>
          <Btn t={t} small>
            {COPY.retry}
          </Btn>
        </div>
      ) : isEmpty(shows) ? (
        <Note t={t} icon={EyeOff} strong={COPY.nothingShownStrong} rest={COPY.nothingShownRest} link={COPY.chooseWhat} />
      ) : (
        <Showcase t={t} s={shows} columns={columns} />
      )}
    </div>
  );
}

function YouBelowTabs({ t, shows, failed }: { t: Th; shows: Showcase; failed?: boolean }) {
  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0 6px" }}>
        <div style={{ ...ty.headline, flex: 1, display: "flex", alignItems: "center", gap: 6 }}>
          @{ME.username} <Icon i={Lock} t={t} size={14} />
        </div>
      </div>
      <div style={{ ...ty.caption, color: t.textSecondary }}>
        Scrolled past the header, rows and the Highlights · Blocks · Workouts panels (Phase B, unchanged).
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        {["Highlights", "Blocks", "Workouts"].map((s, i) => (
          <span key={s} style={{ flex: 1, textAlign: "center", padding: "10px 0", borderBottom: `2px solid ${i === 0 ? t.accent : t.edge}`, fontWeight: 600, color: i === 0 ? t.text : t.textSecondary }}>
            {s}
          </span>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <Skel t={t} w="100%" h={88} r={16} />
        <Skel t={t} w="100%" h={88} r={16} />
      </div>
      <WhatFriendsSee t={t} shows={shows} failed={failed} />
      <Note t={t} icon={EyeOff} strong={COPY.ownerNoteStrong} rest={COPY.ownerNoteRest} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Desktop frames

function DesktopPrivacy({ t }: { t: Th }) {
  return (
    <div style={{ maxWidth: 820, display: "grid", gap: 20 }}>
      <div style={{ ...ty.title1 }}>Profile & privacy</div>
      <div style={{ ...ty.callout, color: t.textSecondary }}>{COPY.privacyIntro}</div>
      <VisibilitySection t={t} desktop />
      <ShippedPrivacyBottom t={t} />
    </div>
  );
}

function DesktopFriendPane({ t }: { t: Th }) {
  const friends = ["Jordan Lee", "Priya", "Marcus B.", "Alex", "Kim", "Lena"];
  return (
    <div style={{ display: "flex", gap: 24, height: "100%" }}>
      <div style={{ width: 400, display: "grid", alignContent: "start", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={ty.title1}>Friends</div>
          <Btn t={t} small icon={UserPlus}>
            Find people
          </Btn>
        </div>
        <Label t={t}>Friends · 6</Label>
        <Group t={t}>
          {friends.map((f, i) => (
            <div
              key={f}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 14px",
                borderTop: i === 0 ? "none" : `1px solid ${t.edge}`,
                background: i === 0 ? t.surfaceRaised : "transparent",
                boxShadow: i === 0 ? `inset 0 0 0 1.5px ${t.accentEdge}` : "none",
              }}
            >
              <Avatar t={t} size={40} />
              <div style={{ flex: 1 }}>
                <div style={ty.bodyStrong}>{f}</div>
                <div style={{ ...ty.caption, color: t.textSecondary }}>@{f.toLowerCase().replace(/[^a-z]/g, "_")}</div>
              </div>
              <Icon i={ChevronRight} t={t} size={16} />
            </div>
          ))}
        </Group>
      </div>
      <div style={{ flex: 1, ...card(t), padding: 28, overflow: "hidden" }}>
        <PersonProfile t={t} rel="friends" pane name={JORDAN.displayName} username={JORDAN.username} bio={JORDAN.bio} shows={JORDAN_SHOWS} />
      </div>
    </div>
  );
}

function DesktopYou({ t }: { t: Th }) {
  return (
    <div style={{ display: "flex", gap: 28 }}>
      <div style={{ flex: 1, display: "grid", gap: 18, alignContent: "start" }}>
        <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
          <Avatar t={t} size={112} ring="accent" />
          <div>
            <div style={ty.title1}>{ME.displayName}</div>
            <div style={{ ...ty.callout, color: t.textSecondary }}>@{ME.username} · Private profile</div>
            <div style={{ ...ty.callout, marginTop: 8, ...NUM }}>
              <strong>86</strong> workouts <strong>6</strong> friends <strong>4</strong> goals reached
            </div>
          </div>
        </div>
        <div style={{ ...ty.caption, color: t.textSecondary }}>Tabs and panels as Phase B (unchanged).</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
          {[0, 1, 2, 3].map((k) => (
            <Skel key={k} t={t} w="100%" h={96} r={16} />
          ))}
        </div>
      </div>
      <div style={{ width: 360, display: "grid", gap: 16, alignContent: "start" }}>
        <Label t={t}>Friend requests</Label>
        <div style={{ ...card(t, 18), padding: 16, ...ty.callout, color: t.textSecondary }}>No requests waiting.</div>
        <WhatFriendsSee t={t} shows={MY_SHOWS} columns={2} />
        <Note t={t} icon={EyeOff} strong={COPY.ownerNoteStrong} rest="What friends see is shown here." />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// The gallery

function Section({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section style={{ display: "grid", gap: 16 }}>
      <div>
        <h2 style={{ fontFamily: FONT, fontSize: 22, fontWeight: 600, margin: 0 }}>{title}</h2>
        <p style={{ fontFamily: FONT, fontSize: 14, color: "#566074", margin: "6px 0 0", maxWidth: 1100 }}>{note}</p>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 40 }}>{children}</div>
    </section>
  );
}

const ALL_OFF: Record<Category, Visibility> = { recent_bests: "only_me", current_block: "only_me", workout_count: "only_me" };

export default function GranularPrivacyPreview() {
  return (
    <main style={{ fontFamily: FONT, background: "#f7f8fa", padding: 40, display: "grid", gap: 64 }}>
      <header>
        <h1 style={{ fontSize: 30, fontWeight: 600, margin: 0 }}>Overload 2.0 · C — Granular Social Privacy</h1>
        <p style={{ fontSize: 15, color: "#566074", maxWidth: 1100 }}>
          Things a lifter may show friends, one at a time, Only me by default: new best sets (library lift names only) is the baseline.
          The current block's week (OD-C-3) and the workout count (OD-C-2) are owner gates: drawn here for judgement, built only if
          approved. Only accepted friends ever receive them. No weights, reps, dates, gyms or goals. No Public.
        </p>
      </header>

      <Section
        title="S1 · Profile & privacy — Shown to friends (iPhone)"
        note="Frame 7's screen with frame 8's section. Rows for Current block week and Workout count exist only if the owner approves OD-C-3 and OD-C-2. Each Only me | Friends control saves at once (try it), and a row is disabled until its own save settles. The selected segment is never accent-filled: a privacy choice is not a call to action. A new account starts with every row at Only me."
      >
        <Phone t={L} label="New account, everything Only me · light">
          <PrivacyScreen t={L} initial={ALL_OFF} />
        </Phone>
        <Phone t={D} label="Two shown · dark (scrolled to the section)">
          <PrivacyScreenScrolled t={D} />
        </Phone>
        <Phone t={L} label="Saving one row · light">
          <PrivacyScreenScrolled t={L} saving="workout_count" />
        </Phone>
        <Phone t={D} label="Save failed, segment moved back · dark">
          <PrivacyScreenScrolled t={D} failed />
        </Phone>
        <Phone t={L} label="Read failed: no control in a guessed state · light">
          <PrivacyScreenScrolled t={L} loadFailed />
        </Phone>
        <Phone t={D} label="Loading · dark">
          <PrivacyScreenScrolled t={D} loading />
        </Phone>
        <Phone t={L} label="Phone web · light" web url="overloadtraining.app/settings/privacy">
          <PrivacyScreenScrolled t={L} />
        </Phone>
      </Section>

      <Section
        title="P1 · A friend's profile — Shown by {name}"
        note="p3s-friend-* with the layout of p3s-friendOptIn-*, lift names with 'New best set' (no weight, reps or date); if approved, the current block's week (no name) and the workout count to yesterday. The shown-because note replaces the privacy line. Rows open nothing. Send a workout is solid, no glow."
      >
        <Phone t={D} label="Friend who shows every candidate category · dark">
          <PersonProfile t={D} rel="friends" name={JORDAN.displayName} username={JORDAN.username} bio={JORDAN.bio} shows={JORDAN_SHOWS} />
        </Phone>
        <Phone t={L} label="Friend who shows every candidate category · light">
          <PersonProfile t={L} rel="friends" name={JORDAN.displayName} username={JORDAN.username} bio={JORDAN.bio} shows={JORDAN_SHOWS} />
        </Phone>
        <Phone t={L} label="Friend who shows nothing (off and empty read the same) · light">
          <PersonProfile t={L} rel="friends" name="Priya" username="priya_lifts" shows={{}} />
        </Phone>
        <Phone t={D} label="OD-C-3 option (c) only: block name as typed · dark">
          <PersonProfile t={D} rel="friends" name={JORDAN.displayName} username={JORDAN.username} bio={JORDAN.bio} shows={JORDAN_SHOWS_NAMED} />
        </Phone>
        <Phone t={D} label="Section failed to load · dark">
          <PersonProfile t={D} rel="friends" name={JORDAN.displayName} username={JORDAN.username} bio={JORDAN.bio} failed />
        </Phone>
      </Section>

      <Section
        title="P1 · Other relationships"
        note="Never a Shown by section, whatever the person chose. The incoming note no longer claims accepting shares nothing. An account you blocked always reads as blocked (no bio), even after it blocks you back or is suspended (RD-C-22). Not found stays identical for missing, hidden, suspended and blocking accounts."
      >
        <Phone t={D} label="Their request · dark">
          <PersonProfile t={D} rel="incoming" name="Tess Ng" username="tess_squats" bio="Squats, mostly." />
        </Phone>
        <Phone t={L} label="Request sent · light">
          <PersonProfile t={L} rel="outgoing" name="Nina" username="nina_lifts" />
        </Phone>
        <Phone t={D} label="You blocked them (also after they block you back or are suspended) · dark">
          <PersonProfile t={D} rel="blocked" name="Ben" username="ben_rows" bio="never shown in this state" />
        </Phone>
        <Phone t={L} label="Not found · light">
          <NotFound t={L} />
        </Phone>
      </Section>

      <Section
        title="Y1 · Your profile — What friends see"
        note="The same projection and component a friend receives, from your own settings. Nothing shown: one note and a link. A failed read is never the 'nothing shown' note. The owner note's second sentence points at the card."
      >
        <Phone t={L} label="Two shown · light">
          <YouBelowTabs t={L} shows={MY_SHOWS} />
        </Phone>
        <Phone t={D} label="Nothing shown · dark">
          <YouBelowTabs t={D} shows={{}} />
        </Phone>
        <Phone t={D} label="Read failed · dark">
          <YouBelowTabs t={D} shows={{}} failed />
        </Phone>
      </Section>

      <Section
        title="Desktop"
        note="Profile & privacy at 1440 with each control on the right (240 px). Friends list and a friend's profile in the right pane, tiles four across. Your profile with What friends see in the side column above the owner note."
      >
        <Desktop t={L} label="Profile & privacy · 1440 · light" active="Settings">
          <DesktopPrivacy t={L} />
        </Desktop>
        <Desktop t={D} label="Friends · Jordan Lee · 1440 · dark" active="Friends">
          <DesktopFriendPane t={D} />
        </Desktop>
        <Desktop t={L} label="Your profile · side column · 1440 · light" active="Profile">
          <DesktopYou t={L} />
        </Desktop>
      </Section>
    </main>
  );
}
