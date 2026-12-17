// GainPeak 2.0 phase F, slice F1 — UI preview of UX-06, the compact History
// week pager (design.md §2; spec RD-F-1..RD-F-8). Self-contained: inline
// GainPeak Balanced token values (o2-e-gainpeak/design.md §4) and mock data
// only; no app imports, no data modules, no network.
//
// Frames:
// 1. Interactive: History → Workouts at 390 (iPhone / phone web), stepping
//    through five mock weeks (abridged) across a block boundary — Previous week, Next
//    week, This week — with the disabled chevrons at both bounds.
// 2. Every state side by side, light and dark: this week in the block;
//    an older block week with This week; the earliest week; last week
//    outside the active block (a boundary); between blocks; a long block
//    name (the ellipsis shortens the block, never the dates).
// 3. Narrow: 320 px (iPhone SE): the detail stays on ONE line, the block
//    name shortened and the dates whole (RD-F-13); and the iPhone at an
//    accessibility text size (1.5×): title and detail may take three lines;
//    chevrons stay 44 × 44.
// 4. Before / after: the shipped three-word row, for the owner's comparison.
//
// The landing concepts (Phase A) are NOT drawn here: they are a separate
// slice (concepts.md) behind the owner's selection gate.
//
// Decisions carried: OD-15 no glow; RD-E-70 chevron shape (textSecondary,
// never opacity, 44 targets) with RD-F-14's disabled colour (inputEdge);
// RD-E-73 one week at a time, unchanged paging; RD-F-2 label forms; RD-F-3
// This week; RD-F-7 no new motion; RD-F-12 the label between the
// chevrons inside the Weeks landmark (one 44 | label | 44 row); RD-F-13 one-line detail. Icons: Lucide chevron-left / chevron-right stand in for SF
// chevron.left / chevron.right (icon map pagePrevious / pageNext).
//
// Excluded from type-checking, linting, formatting checks and the production
// build (docs/pitches/**/preview.*).
import { useState, type CSSProperties, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

// ---------------------------------------------------------------------------
// Tokens: GainPeak Balanced (o2-e-gainpeak/design.md §4.1). Values only.

const T = {
  light: {
    scheme: "light",
    canvas: "#f5f5f5",
    surface: "#ffffff",
    surfaceRaised: "#f7f7f8",
    edge: "#10111414",
    edgeStrong: "#1011141f",
    inputEdge: "#808999",
    text: "#101114",
    textSecondary: "#566074",
    accentText: "#1d4ed8",
    accentSoft: "#3b82f614",
    ring: "#3b82f6",
    cardShadow:
      "0 0 0 1px #10111414, 0 1px 2px 0 #1011140a, 0 14px 32px -20px #1011144d",
  },
  dark: {
    scheme: "dark",
    canvas: "#101114",
    surface: "#181a1f",
    surfaceRaised: "#202228",
    edge: "#ffffff14",
    edgeStrong: "#ffffff21",
    inputEdge: "#707989",
    text: "#f5f5f5",
    textSecondary: "#9aa3b2",
    accentText: "#60a5fa",
    accentSoft: "#3b82f629",
    ring: "#3b82f6",
    cardShadow:
      "inset 0 1px 0 #ffffff0f, 0 0 0 1px #ffffff14, 0 18px 40px -22px #000000d9",
  },
};
type Th = typeof T.light;
const THEMES: Th[] = [T.light, T.dark];

const FONT = "Geist, system-ui, -apple-system, sans-serif";
const NUM: CSSProperties = { fontVariantNumeric: "tabular-nums" };
const ty = {
  sectionTitle: { fontSize: 17, lineHeight: "22px", fontWeight: 500, letterSpacing: "-0.01em" },
  body: { fontSize: 15, lineHeight: "20px", fontWeight: 400 },
  bodyStrong: { fontSize: 15, lineHeight: "20px", fontWeight: 500 },
  callout: { fontSize: 14, lineHeight: "20px", fontWeight: 500 },
  caption: { fontSize: 13.5, lineHeight: "18px", fontWeight: 400 },
  label: { fontSize: 12.5, lineHeight: "16px", fontWeight: 500 },
} satisfies Record<string, CSSProperties>;

// ---------------------------------------------------------------------------
// Mock weeks (today is Wed Dec 9, 2026; this week starts Mon Dec 7).

type Week = {
  key: string;
  title: string;
  detail: string;
  spoken: string;
  rows: { day: string; date: string; name: string; meta: string }[];
};

const WEEKS: Week[] = [
  {
    key: "2026-10-26",
    title: "Oct 26 – Nov 1",
    detail: "Hypertrophy Base",
    spoken: "Oct 26 – Nov 1, Hypertrophy Base",
    rows: [{ day: "Thu", date: "29", name: "Lower B", meta: "Northside Strength · 14 sets" }],
  },
  {
    key: "2026-11-02",
    title: "Nov 2 – 8",
    detail: "Between blocks",
    spoken: "Nov 2 – 8, Between blocks",
    rows: [],
  },
  {
    key: "2026-11-23",
    title: "Week 1 of 6",
    detail: "Nov 23 – 29 · Strength Block 2",
    spoken: "Week 1 of 6, Nov 23 – 29, Strength Block 2",
    rows: [{ day: "Mon", date: "23", name: "Upper A", meta: "Northside Strength · 12 sets" }],
  },
  {
    key: "2026-11-30",
    title: "Week 2 of 6",
    detail: "Nov 30 – Dec 6 · Strength Block 2",
    spoken: "Week 2 of 6, Last week, Nov 30 – Dec 6, Strength Block 2",
    rows: [
      { day: "Fri", date: "4", name: "Lower A", meta: "Riverside Fitness · 9 sets" },
      { day: "Mon", date: "30", name: "Upper B", meta: "Northside Strength · 12 sets" },
    ],
  },
  {
    key: "2026-12-07",
    title: "Week 3 of 6",
    detail: "Dec 7 – 13 · Strength Block 2",
    spoken: "Week 3 of 6, This week, Dec 7 – 13, Strength Block 2",
    rows: [
      { day: "Wed", date: "9", name: "Lower A", meta: "Planned today" },
      { day: "Mon", date: "7", name: "Upper A", meta: "Northside Strength · 12 sets" },
    ],
  },
];
const THIS = WEEKS.length - 1;

// ---------------------------------------------------------------------------
// The pager.

function Chevron({
  t,
  dir,
  disabled,
  onClick,
}: {
  t: Th;
  dir: "prev" | "next";
  disabled: boolean;
  onClick?: () => void;
}) {
  const Icon = dir === "prev" ? ChevronLeft : ChevronRight;
  const name = dir === "prev" ? "Previous week" : "Next week";
  return (
    <button
      type="button"
      aria-label={name}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : 0}
      onClick={disabled ? undefined : onClick}
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        border: 0,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        background: "transparent",
        // Disabled: the inputEdge token (3:1, plainly dimmer than the
        // enabled textSecondary), never opacity (RD-F-14).
        color: disabled ? t.inputEdge : t.textSecondary,
        cursor: disabled ? "default" : "pointer",
      }}
    >
      <Icon size={22} strokeWidth={1.75} aria-hidden />
    </button>
  );
}

function WeekPager({
  t,
  week,
  canPrev,
  canNext,
  showThisWeek,
  onPrev,
  onNext,
  onThisWeek,
  scale = 1,
}: {
  t: Th;
  week: Pick<Week, "title" | "detail">;
  canPrev: boolean;
  canNext: boolean;
  showThisWeek: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  onThisWeek?: () => void;
  /** A text-size multiplier (iPhone Dynamic Type frame). */
  scale?: number;
}) {
  const s = (px: number) => px * scale;
  // The detail's parts (the app's label helper returns them separately).
  const cut = week.detail.indexOf(" · ");
  const range = cut >= 0 ? week.detail.slice(0, cut) : null;
  const context = cut >= 0 ? week.detail.slice(cut + 3) : week.detail;
  return (
    <nav aria-label="Weeks" style={{ display: "grid" }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "44px minmax(0,1fr) 44px",
          alignItems: "center",
          gap: 4,
        }}
      >
        <Chevron t={t} dir="prev" disabled={!canPrev} onClick={onPrev} />
        <div aria-live="polite" aria-atomic="true" style={{ minWidth: 0, textAlign: "center" }}>
          <h2
            style={{
              ...ty.sectionTitle,
              fontSize: s(17),
              lineHeight: `${s(22)}px`,
              margin: 0,
              color: t.text,
              textWrap: "balance",
              ...NUM,
            }}
          >
            {week.title}
          </h2>
          {scale >= 1.35 ? (
            // Large text: the detail may wrap to three lines.
            <p
              style={{
                ...ty.caption,
                fontSize: s(13.5),
                lineHeight: `${s(18)}px`,
                margin: "2px 0 0",
                color: t.textSecondary,
                display: "-webkit-box",
                WebkitBoxOrient: "vertical",
                WebkitLineClamp: 3,
                overflow: "hidden",
                ...NUM,
              }}
            >
              {week.detail}
            </p>
          ) : (
            // Default: ONE line; the range never shortens, the block
            // context ends in an ellipsis (RD-F-13).
            <p
              aria-hidden
              title={week.detail}
              style={{
                ...ty.caption,
                margin: "2px 0 0",
                color: t.textSecondary,
                display: "flex",
                justifyContent: "center",
                whiteSpace: "nowrap",
                minWidth: 0,
                ...NUM,
              }}
            >
              {range ? <span style={{ flexShrink: 0 }}>{range}</span> : null}
              {range ? <span style={{ flexShrink: 0, padding: "0 0.3em" }}>·</span> : null}
              <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>
                {context}
              </span>
            </p>
          )}
        </div>
        <Chevron t={t} dir="next" disabled={!canNext} onClick={onNext} />
      </div>
      {showThisWeek ? (
        <button
          type="button"
          aria-label="Back to this week"
          onClick={onThisWeek}
          style={{
            ...ty.callout,
            fontSize: s(14),
            justifySelf: "center",
            minHeight: 44,
            padding: "0 12px",
            borderRadius: 999,
            border: 0,
            background: "transparent",
            color: t.accentText,
            cursor: "pointer",
          }}
        >
          This week
        </button>
      ) : null}
    </nav>
  );
}

function Rows({ t, week }: { t: Th; week: Week }) {
  if (week.rows.length === 0) {
    return (
      <p
        style={{
          ...ty.body,
          margin: 0,
          padding: 16,
          borderRadius: 24,
          background: t.surface,
          boxShadow: t.cardShadow,
          color: t.textSecondary,
        }}
      >
        Nothing logged this week.
      </p>
    );
  }
  return (
    <ul
      style={{
        listStyle: "none",
        margin: 0,
        padding: 0,
        borderRadius: 24,
        background: t.surface,
        boxShadow: t.cardShadow,
        overflow: "hidden",
      }}
    >
      {week.rows.map((r, i) => (
        <li
          key={r.name + r.date}
          style={{
            display: "flex",
            gap: 12,
            alignItems: "center",
            padding: "12px 16px",
            borderTop: i === 0 ? 0 : `1px solid ${t.edge}`,
          }}
        >
          <span style={{ width: 36, textAlign: "center", ...NUM }}>
            <span style={{ ...ty.label, display: "block", color: t.textSecondary }}>{r.day}</span>
            <span style={{ ...ty.bodyStrong, color: t.text }}>{r.date}</span>
          </span>
          <span style={{ display: "grid", gap: 2 }}>
            <span style={{ ...ty.bodyStrong, color: t.text }}>{r.name}</span>
            <span style={{ ...ty.caption, color: t.textSecondary, ...NUM }}>{r.meta}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Phone({ t, width, children, label }: { t: Th; width: number; children: ReactNode; label: string }) {
  return (
    <figure style={{ margin: 0, display: "grid", gap: 8 }}>
      <figcaption style={{ ...ty.label, color: "#6b7280" }}>{label}</figcaption>
      <div
        style={{
          width,
          padding: 16,
          borderRadius: 32,
          background: t.canvas,
          colorScheme: t.scheme,
          fontFamily: FONT,
          display: "grid",
          gap: 8,
          boxSizing: "border-box",
        }}
      >
        {children}
      </div>
    </figure>
  );
}

// ---------------------------------------------------------------------------
// Frame 1: interactive.

function Interactive({ t }: { t: Th }) {
  const [i, setI] = useState(THIS);
  const week = WEEKS[i];
  return (
    <Phone t={t} width={390} label={`History → Workouts · 390 · ${t.scheme} · interactive`}>
      <WeekPager
        t={t}
        week={week}
        canPrev={i > 0}
        canNext={i < THIS}
        showThisWeek={i !== THIS}
        onPrev={() => setI(i - 1)}
        onNext={() => setI(i + 1)}
        onThisWeek={() => setI(THIS)}
      />
      <Rows t={t} week={week} />
      <p style={{ ...ty.label, color: t.textSecondary, margin: "4px 0 0" }}>
        Spoken: “{week.spoken}”
      </p>
    </Phone>
  );
}

// ---------------------------------------------------------------------------
// Frame 2: every state.

const STATES: {
  label: string;
  week: Pick<Week, "title" | "detail">;
  prev: boolean;
  next: boolean;
  thisWeek: boolean;
}[] = [
  { label: "This week, in the block", week: WEEKS[4], prev: true, next: false, thisWeek: false },
  { label: "An older block week", week: WEEKS[3], prev: true, next: true, thisWeek: true },
  { label: "The earliest week", week: WEEKS[0], prev: false, next: true, thisWeek: true },
  {
    label: "Last week, outside the active block (a boundary)",
    week: { title: "Last week", detail: "Nov 30 – Dec 6 · Hypertrophy Base" },
    prev: true,
    next: true,
    thisWeek: true,
  },
  {
    label: "No active block: this week, between blocks",
    week: { title: "This week", detail: "Dec 7 – 13 · Between blocks" },
    prev: true,
    next: false,
    thisWeek: false,
  },
  {
    label: "A long block name (block shortened, dates kept)",
    week: {
      title: "Week 4 of 12",
      detail: "Dec 14 – 20 · Powerbuilding Peaking Block for the Spring Meet",
    },
    prev: true,
    next: true,
    thisWeek: true,
  },
];

function AllStates({ t }: { t: Th }) {
  return (
    <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))" }}>
      {STATES.map((s) => (
        <Phone key={s.label} t={t} width={360} label={`${s.label} · ${t.scheme}`}>
          <WeekPager t={t} week={s.week} canPrev={s.prev} canNext={s.next} showThisWeek={s.thisWeek} />
        </Phone>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Frame 3: narrow and large text.

function Narrow({ t }: { t: Th }) {
  const long = STATES[5].week;
  return (
    <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-start" }}>
      <Phone t={t} width={320} label={`320 (iPhone SE) · ${t.scheme}`}>
        <WeekPager t={t} week={long} canPrev canNext showThisWeek />
        <WeekPager t={t} week={{ title: "Dec 29, 2025 – Jan 4", detail: "Peaking Block, Hypertrophy Base" }} canPrev canNext showThisWeek />
      </Phone>
      <Phone t={t} width={390} label={`iPhone at 1.5× text · ${t.scheme}`}>
        <WeekPager t={t} week={long} canPrev canNext showThisWeek scale={1.5} />
      </Phone>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Frame 4: before / after.

function Before({ t }: { t: Th }) {
  const link: CSSProperties = { ...ty.callout, fontSize: 15, color: t.accentText, display: "inline-flex", alignItems: "center", gap: 2, minHeight: 44 };
  return (
    <Phone t={t} width={320} label={`Before (shipped E5a) · 320 · ${t.scheme}`}>
      <div>
        <div style={{ ...ty.sectionTitle, color: t.text }}>Last week</div>
        <div style={{ ...ty.caption, color: t.textSecondary }}>Strength Block 2 · Week 2 of 6</div>
      </div>
      <Rows t={t} week={WEEKS[3]} />
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
        <span style={link}><ChevronLeft size={18} aria-hidden />Earlier week</span>
        <span style={{ flex: 1 }} />
        <span style={link}>Back to this week</span>
        <span style={link}>Later week<ChevronRight size={18} aria-hidden /></span>
      </div>
    </Phone>
  );
}

function After({ t }: { t: Th }) {
  return (
    <Phone t={t} width={320} label={`After (F1) · 320 · ${t.scheme}`}>
      <WeekPager t={t} week={WEEKS[3]} canPrev canNext showThisWeek />
      <Rows t={t} week={WEEKS[3]} />
    </Phone>
  );
}

// ---------------------------------------------------------------------------

export default function HistoryWeekPagerPreview() {
  const [frame, setFrame] = useState<1 | 2 | 3 | 4>(1);
  const frames = { 1: "Interactive", 2: "Every state", 3: "Narrow & large text", 4: "Before / after" } as const;
  return (
    <div style={{ fontFamily: FONT, padding: 24, display: "grid", gap: 24, background: "#e5e7eb" }}>
      <div role="tablist" aria-label="Frame" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {([1, 2, 3, 4] as const).map((f) => (
          <button
            key={f}
            role="tab"
            aria-selected={frame === f}
            onClick={() => setFrame(f)}
            style={{ padding: "8px 14px", borderRadius: 999, border: "1px solid #9ca3af", background: frame === f ? "#111827" : "#fff", color: frame === f ? "#fff" : "#111827" }}
          >
            {f}. {frames[f]}
          </button>
        ))}
      </div>
      {THEMES.map((t) => (
        <section key={t.scheme} style={{ display: "grid", gap: 16 }}>
          {frame === 1 ? <Interactive t={t} /> : null}
          {frame === 2 ? <AllStates t={t} /> : null}
          {frame === 3 ? <Narrow t={t} /> : null}
          {frame === 4 ? (
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
              <Before t={t} />
              <After t={t} />
            </div>
          ) : null}
        </section>
      ))}
    </div>
  );
}
