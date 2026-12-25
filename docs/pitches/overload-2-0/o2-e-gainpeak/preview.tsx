// GainPeak 2.0 (Overload 2.0 phase E) — UI preview of the surfaces the r3a
// boards don't show (spec RD-E-4). Self-contained: inline GainPeak Balanced
// token values (design.md §4) and mock data only; no app imports, no data
// modules, no network.
//
// Today and the active workout are NOT drawn here: their visual contract is
// docs/design/round3/shots/r3a-*.png with design.md §5–§6.
//
// Frames, each labelled with its design.md section:
// 1. Pagination control (§10.1): iPhone/phone web 390 and desktop, light and
//    dark; first, middle and last pages; the large-text "2 of 7" form.
// 2. History → Workouts with Year and Month filters and pagination (§10.2),
//    including the filtered empty state.
// 3. Exercise History → Rep Records and Sessions, each paginated, under the
//    unpaginated record tiles (§10.3).
// 4. You: the compact Blocks and Workouts sections and the "Goals" stat
//    (§10.4).
// 5. Settings → Units: web tiles and the iPhone checked list (A4c design
//    Screens 1–2), and the kg set editor (A4c Screen 3 in the §6.4 editor:
//    one box size focused or not, numerals centred, size by length), plus
//    Edit set with "Logged as 225 lb" (A4c Screen 4).
// 6. Landing photo bands (§9): boundary, effort and closing, wide and tall
//    crops. Photos are plain dark gradient placeholders labelled with the
//    master's filename; the real crops come from the derivation script (E7).
//
// Decisions carried: OD-15 no glow anywhere; RD-E-10 brand never under text;
// RD-E-11/12 with the design.md §4.5 nudges (light accentText #1d4ed8, light
// progressText #166534); RD-E-70 page sizes 10 (workouts, sessions, rep
// records, blocks); RD-E-72 three blocks, four workouts, "Goals".
//
// Icons: Lucide glyphs stand in for the mapped SF Symbols on iPhone. New map
// entries: chevron-left / chevron-right for pagination (E5), weight for Units
// (A4c design §3).
//
// Excluded from type-checking, linting, formatting checks and the production
// build (docs/pitches/**/preview.*).
import { useState, type CSSProperties, type ReactNode } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleQuestionMark,
  Minus,
  Plus,
  RotateCcwClock,
  Settings,
  Weight,
  X,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Tokens: GainPeak Balanced (design.md §4.1). Values only.

const T = {
  light: {
    scheme: "light",
    canvas: "#f5f5f5",
    surface: "#ffffff",
    surfaceRaised: "#f7f7f8",
    surfaceInset: "#efeff1",
    surfaceStrong: "#e4e4e7",
    edge: "#10111414",
    edgeStrong: "#1011141f",
    cardRing: "#10111414",
    inputEdge: "#808999",
    text: "#101114",
    textSecondary: "#566074",
    brand: "#3b82f6",
    primary: "#2563eb",
    onAccent: "#ffffff",
    accentText: "#1d4ed8",
    accentSoft: "#3b82f614",
    accentEdge: "#3b82f680",
    ring: "#3b82f6",
    topLight: "#3b82f64d",
    selectionHalo: "#3b82f612",
    progressText: "#166534",
    progressFill: "#22c55e1f",
    deloadText: "#8a5a0b",
    deloadFill: "#fcf1da",
    glassSolid: "#ffffff",
    cardShadow:
      "0 0 0 1px #10111414, 0 1px 2px 0 #1011140a, 0 14px 32px -20px #1011144d",
  },
  dark: {
    scheme: "dark",
    canvas: "#101114",
    surface: "#181a1f",
    surfaceRaised: "#202228",
    surfaceInset: "#282b31",
    surfaceStrong: "#31343b",
    edge: "#ffffff14",
    edgeStrong: "#ffffff21",
    cardRing: "#ffffff14",
    inputEdge: "#707989",
    text: "#f5f5f5",
    textSecondary: "#9aa3b2",
    brand: "#3b82f6",
    primary: "#2563eb",
    onAccent: "#ffffff",
    accentText: "#60a5fa",
    accentSoft: "#3b82f629",
    accentEdge: "#3b82f68c",
    ring: "#3b82f6",
    topLight: "#3b82f68c",
    selectionHalo: "#3b82f61a",
    progressText: "#22c55e",
    progressFill: "#22c55e24",
    deloadText: "#f2bf66",
    deloadFill: "#3a2c10",
    glassSolid: "#1c1e24",
    cardShadow:
      "inset 0 1px 0 #ffffff0f, 0 0 0 1px #ffffff14, 0 18px 40px -22px #000000d9",
  },
};
type Th = typeof T.light;
const THEMES: Th[] = [T.light, T.dark];

const FONT = "Geist, system-ui, -apple-system, sans-serif";
const NUM: CSSProperties = { fontVariantNumeric: "tabular-nums" };

// Type roles (design.md §4.2)
const ty = {
  title1: { fontSize: 30, lineHeight: "34px", fontWeight: 500, letterSpacing: "-0.025em" },
  title2: { fontSize: 23, lineHeight: "28px", fontWeight: 500, letterSpacing: "-0.022em" },
  sectionTitle: { fontSize: 17, lineHeight: "22px", fontWeight: 500, letterSpacing: "-0.01em" },
  headline: { fontSize: 17, lineHeight: "22px", fontWeight: 600, letterSpacing: "-0.005em" },
  setValue: { fontSize: 18, lineHeight: "22px", fontWeight: 500, letterSpacing: "-0.01em" },
  body: { fontSize: 15, lineHeight: "20px", fontWeight: 400, letterSpacing: "-0.005em" },
  bodyStrong: { fontSize: 15, lineHeight: "20px", fontWeight: 500, letterSpacing: "-0.01em" },
  callout: { fontSize: 14, lineHeight: "20px", fontWeight: 400 },
  caption: { fontSize: 13.5, lineHeight: "18px", fontWeight: 400 },
  label: { fontSize: 12.5, lineHeight: "16px", fontWeight: 500 },
} satisfies Record<string, CSSProperties>;

const card = (t: Th, extra: CSSProperties = {}): CSSProperties => ({
  background: t.surface,
  borderRadius: 24,
  boxShadow: t.cardShadow,
  ...extra,
});

// ---------------------------------------------------------------------------
// Frames and small parts

function PhoneFrame({
  t,
  title,
  children,
  height,
}: {
  t: Th;
  title: string;
  children: ReactNode;
  height?: number;
}) {
  return (
    <figure style={{ margin: 0 }}>
      <figcaption style={{ fontSize: 12, color: "#6b7280", margin: "0 0 6px" }}>
        {title} · 390 · {t.scheme}
      </figcaption>
      <div
        style={{
          width: 390,
          minHeight: height,
          background: t.canvas,
          color: t.text,
          fontFamily: FONT,
          borderRadius: 32,
          padding: "20px 16px 24px",
          boxSizing: "border-box", // 390 wide including the 16 px gutters: 358 px of content
          boxShadow: "0 0 0 1px #00000014",
          ...NUM,
        }}
      >
        {children}
      </div>
    </figure>
  );
}

function DesktopFrame({
  t,
  title,
  width = 960,
  children,
}: {
  t: Th;
  title: string;
  width?: number;
  children: ReactNode;
}) {
  return (
    <figure style={{ margin: 0 }}>
      <figcaption style={{ fontSize: 12, color: "#6b7280", margin: "0 0 6px" }}>
        {title} · desktop · {t.scheme}
      </figcaption>
      <div
        style={{
          width,
          background: t.canvas,
          color: t.text,
          fontFamily: FONT,
          borderRadius: 16,
          padding: 32,
          boxShadow: "0 0 0 1px #00000014",
          ...NUM,
        }}
      >
        {children}
      </div>
    </figure>
  );
}

function ScreenTitle({ t, children, right }: { t: Th; children: ReactNode; right?: ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 4px 12px" }}>
      <h1 style={{ ...ty.title1, margin: 0 }}>{children}</h1>
      {right}
    </div>
  );
}

function SectionHeader({ t, title, link }: { t: Th; title: string; link?: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "8px 4px 8px" }}>
      <h2 style={{ ...ty.sectionTitle, margin: 0 }}>{title}</h2>
      {link ? <a style={{ fontSize: 14, fontWeight: 500, color: t.accentText, textDecoration: "none" }}>{link}</a> : null}
    </div>
  );
}

function Capsule({ t, children, label }: { t: Th; children: ReactNode; label: string }) {
  return (
    <button
      aria-label={label}
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        border: 0,
        background: t.glassSolid,
        boxShadow: `0 0 0 1px ${t.edge}`,
        color: t.text,
        display: "grid",
        placeItems: "center",
      }}
    >
      {children}
    </button>
  );
}

function Segmented({ t, items, on }: { t: Th; items: string[]; on: number }) {
  return (
    <div role="tablist" style={{ display: "flex", padding: 3, borderRadius: 999, background: t.surfaceRaised, boxShadow: `inset 0 0 0 1px ${t.edge}` }}>
      {items.map((s, i) => (
        <button
          key={s}
          role="tab"
          aria-selected={i === on}
          style={{
            flex: 1,
            height: 36,
            border: 0,
            borderRadius: 999,
            fontFamily: FONT,
            fontSize: 14,
            fontWeight: 500,
            color: i === on ? t.text : t.textSecondary,
            background: i === on ? (t.scheme === "dark" ? t.surfaceStrong : t.surface) : "transparent",
            boxShadow: i === on ? `0 0 0 1px ${t.edge}` : "none",
          }}
        >
          {s}
        </button>
      ))}
    </div>
  );
}

function Row({
  t,
  title,
  sub,
  right,
  first,
  chevron,
}: {
  t: Th;
  title: ReactNode;
  sub?: ReactNode;
  right?: ReactNode;
  first?: boolean;
  chevron?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        minHeight: 52,
        padding: "8px 0",
        borderTop: first ? "none" : `1px solid ${t.edge}`,
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ ...ty.bodyStrong }}>{title}</div>
        {sub ? <div style={{ ...ty.caption, color: t.textSecondary, marginTop: 2 }}>{sub}</div> : null}
      </div>
      {right ? <div style={{ ...ty.caption, color: t.textSecondary, textAlign: "right" }}>{right}</div> : null}
      {chevron ? <ChevronRight size={18} strokeWidth={1.75} color={t.textSecondary} /> : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 1. Pagination (design.md §10.1). One pager model, one control per client.

type Slot = number | "gap-l" | "gap-r";

/**
 * At most five numbers: first, current − 1, current, current + 1, last, with an
 * ellipsis wherever numbers are skipped (RD-E-70). Worst case on a phone:
 * ‹ 1 … 3 4 5 … 7 › = 7 × 44 + 2 × 14 = 336 px, inside 358 px of content.
 */
function pageSlots(current: number, total: number): Slot[] {
  const nums = [...new Set([1, current - 1, current, current + 1, total])]
    .filter((n) => n >= 1 && n <= total)
    .sort((a, b) => a - b);
  const out: Slot[] = [];
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1) out.push(n < current ? "gap-l" : "gap-r");
    out.push(n);
  });
  return out;
}

function Pagination({
  t,
  page,
  totalPages,
  totalItems,
  pageSize = 10,
  onChange,
  desktop,
  largeText,
}: {
  t: Th;
  page: number;
  totalPages: number;
  totalItems?: number;
  pageSize?: number;
  onChange: (p: number) => void;
  desktop?: boolean;
  largeText?: boolean;
}) {
  if (totalPages <= 1) return null; // one page: no control
  const edge = (dir: "prev" | "next") => {
    const disabled = dir === "prev" ? page === 1 : page === totalPages;
    const Icon = dir === "prev" ? ChevronLeft : ChevronRight;
    return (
      <button
        disabled={disabled}
        aria-disabled={disabled}
        onClick={() => onChange(dir === "prev" ? page - 1 : page + 1)}
        aria-label={dir === "prev" ? "Previous page" : "Next page"}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 4,
          height: 44,
          // Phone: a 44 × 44 icon-only chevron. Desktop: chevron and word.
          width: desktop ? undefined : 44,
          padding: desktop ? (dir === "prev" ? "0 12px 0 6px" : "0 6px 0 12px") : 0,
          flex: "none",
          borderRadius: 22,
          border: 0,
          background: "transparent",
          fontFamily: FONT,
          fontSize: 14,
          fontWeight: 500,
          // Enabled: textSecondary. Disabled: the quieter edgeStrong, never opacity.
          color: disabled ? t.edgeStrong : t.textSecondary,
          cursor: disabled ? "default" : "pointer",
        }}
      >
        {dir === "prev" ? <Icon size={desktop ? 18 : 22} strokeWidth={1.75} /> : null}
        {desktop ? (dir === "prev" ? "Previous" : "Next") : null}
        {dir === "next" ? <Icon size={desktop ? 18 : 22} strokeWidth={1.75} /> : null}
      </button>
    );
  };
  const numbers = largeText ? (
    <span style={{ ...ty.bodyStrong, padding: "0 8px" }}>
      {page} of {totalPages}
    </span>
  ) : (
    <ol style={{ display: "flex", alignItems: "center", gap: 0, listStyle: "none", margin: 0, padding: 0 }}>
      {pageSlots(page, totalPages).map((s) =>
        typeof s === "number" ? (
          <li key={s}>
            <button
              onClick={() => onChange(s)}
              aria-current={s === page ? "page" : undefined}
              aria-label={`Page ${s}`}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                border: 0,
                fontFamily: FONT,
                fontSize: 15,
                fontWeight: s === page ? 600 : 500,
                // The current page: a flat primary circle (no glow, OD-15).
                background: s === page ? t.primary : "transparent",
                color: s === page ? t.onAccent : t.text,
                ...NUM,
              }}
            >
              {s}
            </button>
          </li>
        ) : (
          <li key={s} aria-hidden style={{ width: 14, textAlign: "center", color: t.textSecondary }}>
            …
          </li>
        ),
      )}
    </ol>
  );
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalItems ?? page * pageSize);
  return (
    <nav aria-label="Pages" style={{ marginTop: 12 }}>
      {desktop ? (
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ ...ty.caption, color: t.textSecondary, flex: 1 }}>
            Showing {from}–{to} of {totalItems}
          </span>
          {edge("prev")}
          {numbers}
          {edge("next")}
        </div>
      ) : (
        <>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            {edge("prev")}
            {numbers}
            {edge("next")}
          </div>
          {largeText ? null : (
            <p aria-live="polite" style={{ ...ty.caption, color: t.textSecondary, textAlign: "center", margin: "2px 0 0" }}>
              Page {page} of {totalPages}
            </p>
          )}
        </>
      )}
    </nav>
  );
}

function PaginationGallery() {
  const [p, setP] = useState(2);
  return (
    <Section id="pager" title="1 · Pagination control" note="design.md §10.1 · RD-E-70. 44 × 44 targets, at most five numbers, the current page a flat primary circle. Phone: Previous and Next are 44 × 44 icon-only chevrons (aria-labelled) in textSecondary, disabled at the ends in edgeStrong; the row is at most first, current − 1, current, current + 1, last with ellipses (336 px worst case in 358). Desktop adds the words and “Showing 11–20 of 64”. Hidden with one page.">
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        {THEMES.map((t) => (
          <PhoneFrame key={t.scheme} t={t} title="Phone (iPhone and phone web)">
            <p style={{ ...ty.label, color: t.textSecondary, margin: "0 4px" }}>Interactive</p>
            <Pagination t={t} page={p} totalPages={7} onChange={setP} />
            <div style={{ height: 16 }} />
            <p style={{ ...ty.label, color: t.textSecondary, margin: "0 4px" }}>First page</p>
            <Pagination t={t} page={1} totalPages={7} onChange={() => {}} />
            <div style={{ height: 16 }} />
            <p style={{ ...ty.label, color: t.textSecondary, margin: "0 4px" }}>Middle page</p>
            <Pagination t={t} page={4} totalPages={7} onChange={() => {}} />
            <div style={{ height: 16 }} />
            <p style={{ ...ty.label, color: t.textSecondary, margin: "0 4px" }}>Last page</p>
            <Pagination t={t} page={7} totalPages={7} onChange={() => {}} />
            <div style={{ height: 16 }} />
            <p style={{ ...ty.label, color: t.textSecondary, margin: "0 4px" }}>Largest text sizes: numbers collapse</p>
            <Pagination t={t} page={2} totalPages={7} onChange={() => {}} largeText />
          </PhoneFrame>
        ))}
      </div>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap", marginTop: 24 }}>
        {THEMES.map((t) => (
          <DesktopFrame key={t.scheme} t={t} title="Desktop list footer" width={720}>
            <Pagination t={t} page={p} totalPages={7} totalItems={64} onChange={setP} desktop />
          </DesktopFrame>
        ))}
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 2. History → Workouts with filters (design.md §10.2)

const SESSIONS = ["Upper B", "Lower A", "Upper A", "Lower B"];
const GYMS = ["Northside Strength", "Northside Strength", "Riverside Fitness", "Home Garage"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

type WorkoutRow = { id: number; session: string; gym: string; y: number; m: number; d: number; sets: number; exercises: number };

/** 64 finished workouts, newest first: about four a fortnight back from Dec 7, 2026. */
const ALL_WORKOUTS: WorkoutRow[] = (() => {
  const out: WorkoutRow[] = [];
  const day = new Date(Date.UTC(2026, 11, 7));
  const gaps = [3, 4, 3, 4];
  for (let i = 0; i < 64; i++) {
    out.push({
      id: 64 - i,
      session: SESSIONS[i % 4],
      gym: GYMS[i % 4],
      y: day.getUTCFullYear(),
      m: day.getUTCMonth(),
      d: day.getUTCDate(),
      sets: [12, 12, 14, 9][i % 4],
      exercises: [4, 4, 5, 3][i % 4],
    });
    day.setUTCDate(day.getUTCDate() - gaps[i % 4]);
  }
  return out;
})();

function FilterButton({ t, label, value, onClick }: { t: Th; label: string; value: string; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={`${label}: ${value}`}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        height: 44,
        padding: "0 12px 0 14px",
        borderRadius: 22,
        border: 0,
        background: "transparent",
        boxShadow: `inset 0 0 0 1px ${t.edgeStrong}`,
        fontFamily: FONT,
        fontSize: 14,
        fontWeight: 500,
        color: t.text,
      }}
    >
      <span style={{ color: t.textSecondary }}>{label}</span>
      {value}
      <ChevronDown size={16} strokeWidth={2} color={t.textSecondary} />
    </button>
  );
}

function HistoryWorkouts({ t, startYear, startMonth }: { t: Th; startYear: number | null; startMonth: number | null }) {
  const [year, setYear] = useState<number | null>(startYear);
  const [month, setMonth] = useState<number | null>(startMonth);
  const [page, setPage] = useState(1);
  const years = [null, 2026, 2025];
  const months = [null, ...MONTHS.map((_, i) => i)];
  const rows = ALL_WORKOUTS.filter((w) => (year === null || w.y === year) && (month === null || w.m === month));
  const totalPages = Math.max(1, Math.ceil(rows.length / 10));
  const shown = rows.slice((page - 1) * 10, page * 10);
  const filtered = year !== null || month !== null;
  // Changing a filter resets to page 1 (design.md §10.2).
  const cycle = <V,>(list: V[], v: V, set: (x: V) => void) => {
    set(list[(list.indexOf(v) + 1) % list.length]);
    setPage(1);
  };
  return (
    <PhoneFrame t={t} title={filtered ? "History · Workouts, filtered" : "History · Workouts"}>
      <ScreenTitle t={t} right={<Capsule t={t} label="Help"><CircleQuestionMark size={20} strokeWidth={1.75} /></Capsule>}>
        History
      </ScreenTitle>
      <Segmented t={t} items={["Workouts", "Calendar", "Exercises"]} on={0} />
      <div style={{ display: "flex", gap: 8, alignItems: "center", margin: "12px 0 12px", flexWrap: "wrap" }}>
        <FilterButton t={t} label="Year" value={year === null ? "All years" : String(year)} onClick={() => cycle(years, year, setYear)} />
        <FilterButton t={t} label="Month" value={month === null ? "All months" : MONTHS_LONG[month]} onClick={() => cycle(months, month, setMonth)} />
        {filtered ? (
          <button
            onClick={() => {
              setYear(null);
              setMonth(null);
              setPage(1);
            }}
            style={{ height: 44, padding: "0 8px", border: 0, background: "transparent", fontFamily: FONT, fontSize: 14, fontWeight: 500, color: t.accentText }}
          >
            Clear
          </button>
        ) : null}
      </div>
      {rows.length === 0 ? (
        <div style={card(t, { padding: 20, textAlign: "center" })}>
          <p style={{ ...ty.body, margin: 0 }}>
            No workouts in {month !== null ? MONTHS_LONG[month] + " " : ""}
            {year ?? ""}.
          </p>
          <button
            onClick={() => {
              setYear(null);
              setMonth(null);
            }}
            style={{ marginTop: 10, height: 44, padding: "0 16px", borderRadius: 22, border: 0, background: "transparent", boxShadow: `inset 0 0 0 1px ${t.edgeStrong}`, fontFamily: FONT, fontSize: 14, fontWeight: 500, color: t.text }}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <section aria-label="Workouts" style={card(t, { padding: "4px 16px" })}>
            {shown.map((w, i) => (
              <Row
                key={w.id}
                t={t}
                first={i === 0}
                title={w.session}
                sub={w.gym}
                right={
                  <>
                    {MONTHS[w.m]} {w.d}
                    <br />
                    {w.sets} sets
                  </>
                }
                chevron
              />
            ))}
          </section>
          <Pagination t={t} page={page} totalPages={totalPages} onChange={setPage} />
        </>
      )}
    </PhoneFrame>
  );
}

function HistoryGallery() {
  return (
    <Section id="history" title="2 · History → Workouts, month and year filters" note="design.md §10.2 · RD-E-71. Ten per page, newest first. Tap Year or Month to cycle (a native menu or Select in the product). Filters and page live in the URL on the web and route params on iPhone. The Calendar segment is unchanged.">
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        <HistoryWorkouts t={T.light} startYear={null} startMonth={null} />
        <HistoryWorkouts t={T.dark} startYear={2026} startMonth={10} />
        <HistoryWorkouts t={T.dark} startYear={2025} startMonth={0} />
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 3. Exercise History: Rep Records and Sessions (design.md §10.3)

/**
 * One consistent bench history. Every session's sets are listed; the rep
 * records are the heaviest set at each rep count across those sessions; the
 * tiles are the best set (highest estimated 1RM), its estimate and the
 * heaviest set. e1RM uses the shipped formula's shape (36 / (37 − reps)).
 */
type Set_ = { w: number; r: number };
const SESSION_SETS: Set_[][] = [
  [{ w: 225, r: 5 }, { w: 225, r: 5 }, { w: 225, r: 4 }], // Dec 2: best set
  [{ w: 215, r: 6 }, { w: 215, r: 6 }, { w: 215, r: 6 }],
  [{ w: 200, r: 8 }, { w: 200, r: 8 }, { w: 200, r: 7 }],
  [{ w: 240, r: 1 }, { w: 230, r: 3 }, { w: 230, r: 3 }], // heaviest
  [{ w: 205, r: 7 }, { w: 205, r: 7 }, { w: 205, r: 6 }],
  [{ w: 190, r: 9 }, { w: 190, r: 9 }, { w: 190, r: 8 }],
  [{ w: 235, r: 2 }, { w: 235, r: 2 }, { w: 225, r: 3 }],
  [{ w: 185, r: 10 }, { w: 185, r: 10 }, { w: 185, r: 9 }],
  [{ w: 170, r: 12 }, { w: 170, r: 11 }, { w: 170, r: 10 }],
  [{ w: 175, r: 11 }, { w: 175, r: 10 }, { w: 175, r: 10 }],
  [{ w: 155, r: 14 }, { w: 155, r: 13 }, { w: 155, r: 12 }],
  [{ w: 160, r: 13 }, { w: 160, r: 12 }, { w: 160, r: 12 }],
  [{ w: 145, r: 15 }, { w: 145, r: 14 }, { w: 145, r: 13 }],
  ...Array.from({ length: 10 }, (_, i) => {
    const w = 160 - 5 * Math.floor(i / 3);
    return [{ w, r: 10 }, { w, r: 10 }, { w, r: 10 }];
  }),
];

const e1rm = (x: Set_) => (x.w * 36) / (37 - x.r);

const EX_SESSIONS = SESSION_SETS.map((sets, i) => {
  const d = new Date(Date.UTC(2026, 11, 2));
  d.setUTCDate(d.getUTCDate() - i * 7);
  const same = sets.every((x) => x.w === sets[0].w);
  return {
    date: `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`,
    gym: i % 3 === 2 ? "Riverside Fitness" : "Northside Strength",
    sets: same ? `${sets[0].w} × ${sets.map((x) => x.r).join(", ")}` : sets.map((x) => `${x.w} × ${x.r}`).join(", "),
    best: Math.max(...sets.map(e1rm)),
    raw: sets,
  };
});

const REP_RECORDS = Array.from({ length: 15 }, (_, k) => k + 1).map((reps) => {
  let best: { weight: number; date: string } | null = null;
  for (const s of EX_SESSIONS) for (const x of s.raw) if (x.r === reps && (!best || x.w > best.weight)) best = { weight: x.w, date: s.date };
  return { reps, weight: best!.weight, date: best!.date };
});

const BEST = EX_SESSIONS.flatMap((s) => s.raw.map((x) => ({ ...x, date: s.date }))).reduce((a, b) => (e1rm(b) > e1rm(a) ? b : a));
const HEAVIEST = EX_SESSIONS.flatMap((s) => s.raw.map((x) => ({ ...x, date: s.date }))).reduce((a, b) => (b.w > a.w ? b : a));

/** A trend placeholder: each session's best estimate, oldest to newest, in `brand`. */
function TrendPlaceholder({ t }: { t: Th }) {
  const pts = EX_SESSIONS.slice(0, 12).reverse().map((s) => s.best);
  const lo = Math.min(...pts) - 4;
  const hi = Math.max(...pts) + 4;
  const W = 326;
  const H = 96;
  const xy = pts.map((v, i) => [8 + (i * (W - 16)) / (pts.length - 1), H - 8 - ((v - lo) / (hi - lo)) * (H - 16)]);
  const line = xy.map(([x, y]) => `${x},${y}`).join(" ");
  const [lx, ly] = xy[xy.length - 1];
  return (
    <div style={card(t, { padding: "12px 16px", marginTop: 8 })}>
      <div style={{ display: "flex", justifyContent: "space-between", ...ty.caption, color: t.textSecondary }}>
        <span>Estimated 1RM · 12 sessions</span>
        <span>Trend placeholder</span>
      </div>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Estimated 1RM trend, rising to 253 lb">
        <polyline points={`8,${H - 8} ${line} ${W - 8},${H - 8}`} fill={t.accentSoft} stroke="none" />
        <polyline points={line} fill="none" stroke={t.brand} strokeWidth={2.25} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={lx} cy={ly} r={10} fill={t.brand} opacity={0.2} />
        <circle cx={lx} cy={ly} r={4.5} fill={t.brand} stroke={t.surface} strokeWidth={2} />
      </svg>
    </div>
  );
}

function RecordTile({ t, label, value, sub }: { t: Th; label: string; value: string; sub: string }) {
  return (
    <div style={{ flex: 1, minWidth: 0, padding: "10px 10px", borderRadius: 16, background: t.surfaceRaised, boxShadow: `inset 0 0 0 1px ${t.edge}` }}>
      <div style={{ ...ty.label, color: t.textSecondary }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 500, marginTop: 2 }}>{value}</div>
      <div style={{ fontSize: 13, color: t.textSecondary, marginTop: 2 }}>{sub}</div>
    </div>
  );
}

function ExerciseHistory({ t }: { t: Th }) {
  const [rp, setRp] = useState(1);
  const [sp, setSp] = useState(1);
  const recs = REP_RECORDS.slice((rp - 1) * 10, rp * 10);
  const sess = EX_SESSIONS.slice((sp - 1) * 10, sp * 10);
  return (
    <PhoneFrame t={t} title="Exercise history · Barbell Bench Press">
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
        <Capsule t={t} label="Back"><ChevronLeft size={22} strokeWidth={1.75} /></Capsule>
      </div>
      <h1 style={{ ...ty.title2, margin: "0 4px" }}>Barbell Bench Press</h1>
      <p style={{ ...ty.caption, color: t.textSecondary, margin: "4px 4px 12px" }}>Chest · All gyms</p>
      {/* Record tiles and the trend: over all history, never paginated. */}
      <div style={{ display: "flex", gap: 8 }}>
        <RecordTile t={t} label="Best set" value={`${BEST.w} × ${BEST.r}`} sub={BEST.date} />
        <RecordTile t={t} label="Estimated 1RM" value={`${Math.round(e1rm(BEST))} lb`} sub={BEST.date} />
        <RecordTile t={t} label="Heaviest" value={`${HEAVIEST.w} × ${HEAVIEST.r}`} sub={HEAVIEST.date} />
      </div>
      <TrendPlaceholder t={t} />
      <SectionHeader t={t} title="Rep records" />
      <section aria-label="Rep records" style={card(t, { padding: "4px 16px" })}>
        {recs.map((r, i) => (
          <div key={r.reps} style={{ display: "flex", alignItems: "center", minHeight: 44, borderTop: i ? `1px solid ${t.edge}` : "none" }}>
            <span style={{ ...ty.caption, color: t.textSecondary, width: 72 }}>{r.reps} {r.reps === 1 ? "rep" : "reps"}</span>
            <span style={{ ...ty.setValue, flex: 1 }}>
              {r.weight}
              <small style={{ fontSize: 13.5, fontWeight: 400, color: t.textSecondary, margin: "0 2px 0 3px" }}>lb</small>× {r.reps}
            </span>
            <span style={{ ...ty.caption, color: t.textSecondary }}>{r.date}</span>
          </div>
        ))}
      </section>
      <Pagination t={t} page={rp} totalPages={Math.ceil(REP_RECORDS.length / 10)} onChange={setRp} />
      <SectionHeader t={t} title="Sessions" />
      <section aria-label="Sessions" style={card(t, { padding: "4px 16px" })}>
        {sess.map((s, i) => (
          <Row key={s.date} t={t} first={i === 0} title={s.sets} sub={`${s.date} · ${s.gym}`} chevron />
        ))}
      </section>
      <Pagination t={t} page={sp} totalPages={Math.ceil(EX_SESSIONS.length / 10)} onChange={setSp} />
    </PhoneFrame>
  );
}

function ExerciseGallery() {
  return (
    <Section id="exercise" title="3 · Exercise History: Rep Records and Sessions" note="design.md §10.3 · RD-E-71. Each list pages on its own (10 per page); the record tiles and the trend above stay computed over all history.">
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        {THEMES.map((t) => (
          <ExerciseHistory key={t.scheme} t={t} />
        ))}
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 4. You: compact Blocks and Workouts, the "Goals" stat (design.md §10.4)

const BLOCKS = [
  { name: "Strength Block 2", meta: "Week 4 of 6 · 4 sessions", tag: "Active" },
  { name: "Peaking Block", meta: "4 weeks · not started", tag: "Draft" },
  { name: "Strength Block 1", meta: "Oct 5 – Nov 15 · 22 workouts", tag: "Archived" },
];

function Avatar({ t, size = 88 }: { t: Th; size?: number }) {
  return (
    <div
      aria-hidden
      style={{ width: size, height: size, borderRadius: size / 2, background: t.surfaceRaised, boxShadow: `0 0 0 1px ${t.edgeStrong}`, display: "grid", placeItems: "center", color: t.textSecondary, fontSize: size * 0.32, fontWeight: 600 }}
    >
      SR
    </div>
  );
}

function Stat({ t, value, label }: { t: Th; value: number; label: string }) {
  return (
    <div style={{ flex: 1, textAlign: "center", minWidth: 0 }}>
      <div style={{ fontSize: 20, fontWeight: 500, letterSpacing: "-0.02em" }}>{value}</div>
      {/* One line under ordinary conditions (PROFILE-03). */}
      <div style={{ ...ty.caption, color: t.textSecondary, whiteSpace: "nowrap" }}>{label}</div>
    </div>
  );
}

function StatusTag({ t, tag }: { t: Th; tag: string }) {
  const on = tag === "Active";
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        height: 24,
        padding: "0 10px",
        borderRadius: 12,
        fontSize: 13,
        fontWeight: 600,
        background: on ? t.accentSoft : t.surfaceRaised,
        color: on ? t.accentText : t.textSecondary,
        boxShadow: on ? `inset 0 0 0 1px ${t.accentEdge}` : `inset 0 0 0 1px ${t.edge}`,
      }}
    >
      {tag}
    </span>
  );
}

function ViewAllRow({ t, label }: { t: Th; label: string }) {
  return (
    <a
      style={{ display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 52, borderTop: `1px solid ${t.edge}`, color: t.accentText, fontSize: 15, fontWeight: 500, textDecoration: "none" }}
    >
      {label}
      <ChevronRight size={18} strokeWidth={1.75} />
    </a>
  );
}

function YouScreen({ t, tab }: { t: Th; tab: "Blocks" | "Workouts" }) {
  const [on, setOn] = useState<"Highlights" | "Blocks" | "Workouts">(tab);
  return (
    <PhoneFrame t={t} title={`You · ${on}`}>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
        <Capsule t={t} label="Help"><CircleQuestionMark size={20} strokeWidth={1.75} /></Capsule>
        <Capsule t={t} label="Settings"><Settings size={20} strokeWidth={1.75} /></Capsule>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 4 }}>
        <Avatar t={t} />
        <div style={{ display: "flex", flex: 1 }}>
          <Stat t={t} value={86} label="Workouts" />
          <Stat t={t} value={6} label="Friends" />
          {/* RD-E-72: the label is "Goals"; the count is still goals reached. */}
          <Stat t={t} value={4} label="Goals" />
        </div>
      </div>
      <h1 style={{ ...ty.title2, margin: "12px 4px 0" }}>Sam Rivera</h1>
      <p style={{ ...ty.caption, color: t.textSecondary, margin: "2px 4px 0" }}>@sam_lifts</p>
      <p style={{ ...ty.body, margin: "8px 4px 16px" }}>Upper/lower, four days a week. Chasing a 225 bench.</p>
      <div role="tablist" style={{ display: "flex", gap: 4, borderBottom: `1px solid ${t.edge}`, marginBottom: 12 }}>
        {(["Highlights", "Blocks", "Workouts"] as const).map((s) => (
          <button
            key={s}
            role="tab"
            aria-selected={s === on}
            onClick={() => setOn(s)}
            style={{ flex: 1, height: 44, border: 0, background: "transparent", fontFamily: FONT, fontSize: 15, fontWeight: 500, color: s === on ? t.text : t.textSecondary, boxShadow: s === on ? `inset 0 -2px 0 ${t.text}` : "none" }}
          >
            {s}
          </button>
        ))}
      </div>
      {on === "Blocks" ? (
        <section aria-label="Blocks" style={card(t, { padding: "4px 16px" })}>
          {BLOCKS.map((b, i) => (
            <Row key={b.name} t={t} first={i === 0} title={b.name} sub={b.meta} right={<StatusTag t={t} tag={b.tag} />} />
          ))}
          {/* The three most recent, then the paginated Plan library. */}
          <ViewAllRow t={t} label="View all blocks" />
        </section>
      ) : on === "Workouts" ? (
        <section aria-label="Recent workouts" style={card(t, { padding: "4px 16px" })}>
          {ALL_WORKOUTS.slice(0, 4).map((w, i) => (
            <Row
              key={w.id}
              t={t}
              first={i === 0}
              title={w.session}
              sub={w.gym}
              right={
                <>
                  {MONTHS[w.m]} {w.d}
                  <br />
                  {w.sets} sets
                </>
              }
              chevron
            />
          ))}
          <ViewAllRow t={t} label="View workout history" />
        </section>
      ) : (
        <div style={card(t, { padding: 16 })}>
          <p style={{ ...ty.caption, color: t.textSecondary, margin: 0 }}>Highlights are unchanged (B).</p>
        </div>
      )}
      <p style={{ ...ty.caption, color: t.textSecondary, margin: "12px 4px 0" }}>
        Only you see Highlights, Blocks and Workouts. Friends see your name, username and bio.
      </p>
    </PhoneFrame>
  );
}

function YouGallery() {
  return (
    <Section id="you" title="4 · You: compact Blocks and Workouts" note="design.md §10.4 · RD-E-72. Blocks: three most recent, then View all blocks (Plan library, paginated). Workouts: four most recent, then View workout history. The stat reads Goals. Friend profiles are unchanged.">
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        <YouScreen t={T.light} tab="Blocks" />
        <YouScreen t={T.dark} tab="Workouts" />
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 5. Units setting and the kg editor (A4c design, Balanced)

type Unit = "lb" | "kg";

function UnitsWeb({ t, desktop }: { t: Th; desktop?: boolean }) {
  const [unit, setUnit] = useState<Unit>("kg");
  const tile = (u: Unit, label: string) => {
    const on = unit === u;
    return (
      <button
        role="radio"
        aria-checked={on}
        onClick={() => setUnit(u)}
        style={{
          flex: 1,
          minHeight: 52,
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "0 14px",
          borderRadius: 16,
          border: 0,
          fontFamily: FONT,
          fontSize: 15,
          fontWeight: 500,
          color: t.text,
          // Selection: accentSoft fill + 1px accentEdge ring; never light.
          background: on ? t.accentSoft : t.surfaceRaised,
          boxShadow: on ? `inset 0 0 0 1px ${t.accentEdge}` : `inset 0 0 0 1px ${t.edge}`,
          textAlign: "left",
        }}
      >
        <span
          aria-hidden
          style={{ width: 20, height: 20, borderRadius: 10, boxShadow: `inset 0 0 0 ${on ? 6 : 1.5}px ${on ? t.primary : t.inputEdge}`, background: t.surface }}
        />
        {label}
      </button>
    );
  };
  return (
    <section style={card(t, { padding: 16 })}>
      <p style={{ ...ty.label, color: t.textSecondary, margin: "0 0 8px" }}>App</p>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <Weight size={20} strokeWidth={1.75} color={t.textSecondary} />
        <h2 style={{ ...ty.bodyStrong, margin: 0 }}>Units</h2>
      </div>
      <div role="radiogroup" aria-label="Units" style={{ display: "flex", gap: 8, flexDirection: desktop ? "row" : "row" }}>
        {tile("lb", "Pounds (lb)")}
        {tile("kg", "Kilograms (kg)")}
      </div>
      <p style={{ ...ty.caption, color: t.textSecondary, margin: "10px 2px 0" }}>
        Weights show and are typed in this unit. Your logged sets don't change.
      </p>
      <p aria-live="polite" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }}>
        Units: {unit === "kg" ? "Kilograms" : "Pounds"}.
      </p>
    </section>
  );
}

function UnitsNative({ t }: { t: Th }) {
  const [unit, setUnit] = useState<Unit>("kg");
  return (
    <PhoneFrame t={t} title="iPhone · Settings → Units">
      <div style={{ display: "grid", gridTemplateColumns: "44px 1fr 44px", alignItems: "center", marginBottom: 16 }}>
        <Capsule t={t} label="Settings"><ChevronLeft size={22} strokeWidth={1.75} /></Capsule>
        <b style={{ textAlign: "center", fontSize: 17, fontWeight: 600 }}>Units</b>
        <span />
      </div>
      <div style={card(t, { padding: "0 16px" })}>
        {(["lb", "kg"] as const).map((u, i) => (
          <button
            key={u}
            onClick={() => setUnit(u)}
            aria-checked={unit === u}
            role="radio"
            style={{ display: "flex", alignItems: "center", width: "100%", minHeight: 52, border: 0, background: "transparent", borderTop: i ? `1px solid ${t.edge}` : "none", fontFamily: FONT, fontSize: 15, color: t.text, padding: 0 }}
          >
            <span style={{ flex: 1, textAlign: "left" }}>{u === "lb" ? "Pounds (lb)" : "Kilograms (kg)"}</span>
            {unit === u ? <Check size={20} strokeWidth={2.2} color={t.accentText} /> : null}
          </button>
        ))}
      </div>
      <p style={{ ...ty.caption, color: t.textSecondary, margin: "8px 16px 0" }}>
        Weights show and are typed in this unit. Your logged sets don't change.
      </p>
    </PhoneFrame>
  );
}

/** Numeral size by length so every value fits the half-width box (design.md §6.4). */
function numeralSize(value: string): number {
  const n = value.length;
  if (n <= 4) return 46;
  if (n === 5) return 40;
  if (n === 6) return 34;
  return 30;
}

function NumberBox({ t, value, unit, focused, label }: { t: Th; value: string; unit: string; focused: boolean; label: string }) {
  return (
    <div
      role="textbox"
      aria-label={label}
      tabIndex={0}
      style={{
        position: "relative",
        height: 62, // one box size, focused or not (UX-02)
        margin: "0 8px 6px",
        borderRadius: 14,
        display: "flex",
        alignItems: "center", // centred vertically
        justifyContent: "center",
        background: focused ? (t.scheme === "dark" ? t.surface : t.surfaceRaised) : "transparent",
        // Always 1.5 wide: only the colour changes, so nothing moves. Full-strength
        // ring for 3:1 (design.md §3.6), not accentEdge.
        boxShadow: `0 0 0 1.5px ${focused ? t.ring : "transparent"}`,
      }}
    >
      <span style={{ display: "inline-flex", alignItems: "baseline", gap: 5 }}>
        <span
          style={{
            fontSize: numeralSize(value),
            lineHeight: 1,
            fontWeight: 500,
            letterSpacing: "-0.04em",
            borderRadius: 8,
            // The selection tint never adds padding: focus moves nothing (UX-02).
            background: focused ? (t.scheme === "dark" ? "#3b82f659" : "#3b82f62e") : "transparent",
            ...NUM,
          }}
        >
          {value}
        </span>
        <span style={{ fontSize: 15, fontWeight: 500, color: t.textSecondary }}>{unit}</span>
      </span>
      {focused ? null : (
        <span aria-hidden style={{ position: "absolute", left: "22%", right: "22%", bottom: 3, height: 1, background: t.edgeStrong }} />
      )}
    </div>
  );
}

function Stepper({ t, step, chip }: { t: Th; step: string; chip?: boolean }) {
  return (
    <div
      style={{ display: "grid", gridTemplateColumns: "44px 1fr 44px", alignItems: "center", height: 44, borderRadius: 22, background: t.scheme === "dark" ? t.surfaceInset : t.surfaceRaised, boxShadow: `inset 0 0 0 1px ${t.edge}` }}
    >
      <button aria-label={`Minus ${step}`} style={{ width: 44, height: 44, border: 0, background: "transparent", color: t.text, display: "grid", placeItems: "center" }}>
        <Minus size={20} strokeWidth={1.75} />
      </button>
      {chip ? (
        <button
          aria-label={`Weight step ${step}, change step`}
          style={{ justifySelf: "center", display: "inline-flex", alignItems: "center", gap: 2, height: 32, padding: "0 7px 0 10px", borderRadius: 16, border: 0, background: t.scheme === "dark" ? t.surfaceStrong : t.surface, boxShadow: `inset 0 0 0 1px ${t.edgeStrong}`, fontFamily: FONT, fontSize: 13.5, fontWeight: 600, color: t.text, whiteSpace: "nowrap" }}
        >
          ± {step}
          <ChevronDown size={14} strokeWidth={2} color={t.textSecondary} />
        </button>
      ) : (
        <span style={{ justifySelf: "center", fontSize: 13.5, fontWeight: 500, color: t.textSecondary }}>± {step}</span>
      )}
      <button aria-label={`Plus ${step}`} style={{ width: 44, height: 44, border: 0, background: "transparent", color: t.text, display: "grid", placeItems: "center" }}>
        <Plus size={20} strokeWidth={1.75} />
      </button>
    </div>
  );
}

function KgEditor({ t, weight, focused, hint }: { t: Th; weight: string; focused: boolean; hint: string }) {
  return (
    <div
      aria-current="step"
      aria-label="Set 2, current"
      style={{
        position: "relative",
        margin: "2px 0",
        padding: 10,
        borderRadius: 20,
        background: t.scheme === "dark" ? t.surfaceRaised : t.surface,
        // The current set only: 1px accentEdge + 4px selectionHalo, no blurred shadow (OD-15).
        boxShadow: `0 0 0 1px ${t.accentEdge}, 0 0 0 4px ${t.selectionHalo}`,
      }}
    >
      <span aria-hidden style={{ position: "absolute", left: 24, right: 24, top: 0, height: 1, background: `linear-gradient(90deg, transparent, ${t.topLight}, transparent)` }} />
      <div style={{ display: "flex", justifyContent: "space-between", padding: "0 4px", fontSize: 13.5 }}>
        <b style={{ color: t.accentText, fontWeight: 600 }}>Set 2 · Now</b>
        <span style={{ color: t.textSecondary }}>{hint}</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 2 }}>
        <div>
          <NumberBox t={t} value={weight} unit="kg" focused={focused} label={`Set 2 weight in kilograms, ${weight}`} />
          <Stepper t={t} step="2.5 kg" chip />
        </div>
        <div>
          <NumberBox t={t} value="8" unit="reps" focused={false} label="Set 2 reps, 8" />
          <Stepper t={t} step="1 rep" />
        </div>
      </div>
    </div>
  );
}

function SetRow({ t, n, value, done }: { t: Th; n: number; value: string; done?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center", height: 44, padding: "0 12px", borderRadius: 16 }}>
      <span style={{ width: 56, fontSize: 13.5, fontWeight: 500, color: t.textSecondary }}>Set {n}</span>
      <span style={{ ...ty.setValue, flex: 1, color: done ? t.text : t.textSecondary, fontWeight: done ? 500 : 400 }}>
        {value}
        <small style={{ fontSize: 13.5, fontWeight: 400, color: t.textSecondary, margin: "0 2px 0 3px" }}>kg</small>× {done ? 8 : "–"}
      </span>
      {/* UX-03: an upcoming row has no trailing "Next". */}
      {done ? (
        <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 13.5, fontWeight: 500, color: t.text }}>
          <Check size={16} strokeWidth={2.2} color={t.accentText} />
          Done
        </span>
      ) : null}
    </div>
  );
}

function KgEditorFrame({ t }: { t: Th }) {
  const [focused, setFocused] = useState(false);
  const [long, setLong] = useState(false);
  const value = long ? "102.25" : "100";
  return (
    <PhoneFrame t={t} title={`Workout · kg editor${focused ? ", weight focused" : ""}`}>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <ChromeButton onClick={() => setFocused((f) => !f)}>{focused ? "Blur weight" : "Focus weight"}</ChromeButton>
        <ChromeButton onClick={() => setLong((l) => !l)}>{long ? "Short value" : "Long value (102.25)"}</ChromeButton>
      </div>
      <article style={card(t, { padding: "16px 14px 10px", position: "relative" })}>
        <span aria-hidden style={{ position: "absolute", left: 28, right: 28, top: 0, height: 1, background: `linear-gradient(90deg, transparent, ${t.topLight}, transparent)` }} />
        <div style={{ padding: "0 4px" }}>
          <h2 style={{ ...ty.title2, margin: 0 }}>Barbell Bench Press</h2>
          <div style={{ ...ty.caption, color: t.textSecondary, marginTop: 3 }}>
            Target <b style={{ color: t.text, fontWeight: 500 }}>3 × 6–8</b>
          </div>
        </div>
        <div style={{ marginTop: 10, padding: "12px 14px", borderRadius: 16, background: t.surfaceRaised, boxShadow: `inset 0 0 0 1px ${t.edge}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <span style={{ display: "inline-flex", alignItems: "center", height: 26, padding: "0 10px 0 8px", borderRadius: 13, background: t.progressFill, color: t.progressText, fontSize: 13, fontWeight: 600 }}>
              Progress
            </span>
            <span style={{ fontSize: 16, fontWeight: 600 }}>Try 102.5 kg today (+2.5 kg)</span>
          </div>
        </div>
        <p style={{ display: "flex", alignItems: "center", gap: 7, margin: "8px 4px 0", ...ty.caption, color: t.textSecondary }}>
          <RotateCcwClock size={15} strokeWidth={1.75} /> Last time 100 × 8, 8, 8 · Dec 3
        </p>
        <div style={{ marginTop: 6, display: "flex", flexDirection: "column", gap: 2 }}>
          <SetRow t={t} n={1} value="100" done />
          <KgEditor t={t} weight={value} focused={focused} hint={focused ? "Type a weight" : "Pre-filled from set 1"} />
          <SetRow t={t} n={3} value="100" />
        </div>
      </article>
      <button
        style={{ marginTop: 16, width: "100%", height: 56, borderRadius: 28, border: 0, background: t.primary, color: t.onAccent, fontFamily: FONT, fontSize: 17, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 9 }}
      >
        <Check size={20} strokeWidth={2.2} />
        Log set 2
        <span aria-hidden style={{ width: 1, height: 20, background: "#ffffff59" }} />
        <span style={{ fontWeight: 500 }}>{value} × 8</span>
      </button>
    </PhoneFrame>
  );
}

function EditSetSheet({ t }: { t: Th }) {
  return (
    <PhoneFrame t={t} title="History · Edit set (a set typed in lb, shown in kg)">
      <div style={card(t, { padding: 16 })}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h2 style={{ ...ty.headline, margin: 0 }}>Edit set 2</h2>
          <Capsule t={t} label="Close"><X size={20} strokeWidth={1.75} /></Capsule>
        </div>
        <label style={{ ...ty.label, color: t.textSecondary }}>Weight (kg)</label>
        <div style={{ marginTop: 4, height: 48, borderRadius: 12, boxShadow: `inset 0 0 0 1px ${t.inputEdge}`, display: "flex", alignItems: "center", padding: "0 14px", ...ty.body, ...NUM }}>
          102.06
        </div>
        <p style={{ fontSize: 13, color: t.textSecondary, margin: "6px 2px 12px" }}>Logged as 225 lb</p>
        <div style={{ display: "flex", gap: 12 }}>
          <div style={{ flex: 1 }}>
            <label style={{ ...ty.label, color: t.textSecondary }}>Reps</label>
            <div style={{ marginTop: 4, height: 48, borderRadius: 12, boxShadow: `inset 0 0 0 1px ${t.inputEdge}`, display: "flex", alignItems: "center", padding: "0 14px", ...ty.body, ...NUM }}>8</div>
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ ...ty.label, color: t.textSecondary }}>RIR</label>
            <div style={{ marginTop: 4, height: 48, borderRadius: 12, boxShadow: `inset 0 0 0 1px ${t.inputEdge}`, display: "flex", alignItems: "center", padding: "0 14px", ...ty.body, color: t.textSecondary }}>—</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
          <button style={{ flex: 1, height: 44, borderRadius: 22, border: 0, background: "transparent", boxShadow: `inset 0 0 0 1px ${t.edgeStrong}`, fontFamily: FONT, fontSize: 14, fontWeight: 500, color: t.text }}>Cancel</button>
          <button style={{ flex: 1, height: 44, borderRadius: 22, border: 0, background: t.primary, fontFamily: FONT, fontSize: 15, fontWeight: 600, color: t.onAccent }}>Save</button>
        </div>
      </div>
    </PhoneFrame>
  );
}

function UnitsGallery() {
  return (
    <Section id="units" title="5 · Settings → Units and the kg editor" note="A4c design Screens 1–4 in Balanced. Web tiles (selection = accentSoft + accentEdge), the iPhone checked list, the §6.4 editor in kg (one box size focused or not, centred numerals, size by length: 46 up to 4 characters, then 40, 34, 30), and Edit set's Logged as line.">
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        {THEMES.map((t) => (
          <PhoneFrame key={t.scheme} t={t} title="Web · Settings, App group">
            <UnitsWeb t={t} />
          </PhoneFrame>
        ))}
      </div>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap", marginTop: 24 }}>
        {THEMES.map((t) => (
          <DesktopFrame key={t.scheme} t={t} title="Web · Settings, App group" width={640}>
            <UnitsWeb t={t} desktop />
          </DesktopFrame>
        ))}
      </div>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap", marginTop: 24 }}>
        {THEMES.map((t) => (
          <UnitsNative key={t.scheme} t={t} />
        ))}
      </div>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap", marginTop: 24 }}>
        {THEMES.map((t) => (
          <KgEditorFrame key={t.scheme} t={t} />
        ))}
        <EditSetSheet t={T.light} />
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 6. Landing photo bands (design.md §9). Placeholders, never the photos.

const CHARCOAL = "#101114";

function PhotoPlaceholder({ file, tall }: { file: string; tall?: boolean }) {
  // A plain dark gradient standing in for the derived crop; right-weighted
  // like the masters, labelled with the master's filename.
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        inset: 0,
        background: tall
          ? "radial-gradient(70% 45% at 60% 72%, #3a3f4a, #1a1c22 60%, #0c0d10)"
          : "radial-gradient(45% 70% at 74% 55%, #3a3f4a, #1a1c22 60%, #0c0d10)",
      }}
    >
      <span style={{ position: "absolute", right: 12, bottom: 10, fontSize: 11, color: "#ffffff99", fontFamily: "ui-monospace, monospace" }}>
        {file} → band-{file.replace("photo-", "").replace("-master.jpg", "")}-{tall ? "tall" : "wide"}.webp
      </span>
    </div>
  );
}

function Band({
  file,
  tall,
  label,
  title,
  body,
  cta,
}: {
  file: string;
  tall?: boolean;
  label?: string;
  title: string;
  body?: string;
  cta?: boolean;
}) {
  const w = tall ? 390 : 960;
  const h = tall ? 585 : 540;
  return (
    <section style={{ position: "relative", width: w, height: h, overflow: "hidden", borderRadius: 12, fontFamily: FONT, color: "#ffffff" }}>
      <PhotoPlaceholder file={file} tall={tall} />
      {/* CSS scrims from the charcoal token; no backdrop blur (RD-E-31). */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          background: tall
            ? `linear-gradient(180deg, ${CHARCOAL}e6 0%, ${CHARCOAL}99 40%, ${CHARCOAL}00 70%)`
            : `linear-gradient(90deg, ${CHARCOAL}eb 0%, ${CHARCOAL}b3 40%, ${CHARCOAL}00 70%), linear-gradient(0deg, ${CHARCOAL}99 0%, ${CHARCOAL}00 33%)`,
        }}
      />
      <div
        style={{
          position: "relative",
          // Text-safe areas: the left 55% (wide), the top 60% (tall).
          width: tall ? "100%" : "55%",
          maxHeight: tall ? "60%" : "100%",
          padding: tall ? "40px 24px" : "0 56px",
          height: tall ? undefined : "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: tall ? "flex-start" : "center",
          gap: 12,
          boxSizing: "border-box",
        }}
      >
        {label ? <span style={{ fontSize: 14, fontWeight: 500, color: "#ffffffcc" }}>{label}</span> : null}
        <h2 style={{ margin: 0, fontSize: tall ? 30 : 40, lineHeight: tall ? "34px" : "44px", fontWeight: 500, letterSpacing: "-0.025em" }}>{title}</h2>
        {body ? <p style={{ margin: 0, fontSize: tall ? 15 : 17, lineHeight: 1.45, color: "#ffffffcc" }}>{body}</p> : null}
        {cta ? (
          <div style={{ display: "flex", gap: 10, marginTop: 8, flexWrap: "wrap" }}>
            <a style={{ display: "inline-flex", alignItems: "center", height: 52, padding: "0 24px", borderRadius: 26, background: T.dark.primary, color: "#ffffff", fontSize: 17, fontWeight: 600, textDecoration: "none" }}>Create a free account</a>
            <a style={{ display: "inline-flex", alignItems: "center", height: 52, padding: "0 20px", borderRadius: 26, background: T.dark.glassSolid, boxShadow: "inset 0 0 0 1px #ffffff21", color: "#ffffff", fontSize: 15, fontWeight: 500, textDecoration: "none" }}>Sign in</a>
          </div>
        ) : null}
      </div>
    </section>
  );
}

const BANDS = [
  {
    file: "photo-boundary-master.jpg",
    label: "The boundary",
    title: "What GainPeak won't do.",
    body: "It won't write your program, coach you, or run ads. You build the plan; GainPeak keeps the record and makes the load call inside it.",
  },
  {
    file: "photo-effort-master.jpg",
    title: "The work is yours.",
    body: "Log every set. GainPeak reads it, lift by lift.",
  },
  {
    file: "photo-closing-master.jpg",
    label: "Get started",
    title: "Log the work. Get the call.",
    cta: true,
  },
];

function LandingGallery() {
  return (
    <Section id="bands" title="6 · Landing photo bands" note="design.md §9 · RD-E-30/31. Dark in both themes, decorative (alt=&quot;&quot;), CSS gradient scrims only, no blur, never upscaled (wide 1672 × 941, tall ≈ 627 × 941). Placement: boundary behind “What GainPeak won't do”; effort between “The call” and “Every set”; closing behind the final call to action. The effort copy is a proposal for E7's claim tests.">
      {BANDS.map((b) => (
        <div key={b.file} style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "flex-start", marginBottom: 24 }}>
          <figure style={{ margin: 0 }}>
            <figcaption style={{ fontSize: 12, color: "#6b7280", margin: "0 0 6px" }}>Wide (≥ 768 px), text in the left 55%</figcaption>
            <Band {...b} />
          </figure>
          <figure style={{ margin: 0 }}>
            <figcaption style={{ fontSize: 12, color: "#6b7280", margin: "0 0 6px" }}>Tall (phone), text in the top 60%</figcaption>
            <Band {...b} tall />
          </figure>
        </div>
      ))}
    </Section>
  );
}

// ---------------------------------------------------------------------------
// Preview chrome (outside the product frames)

function ChromeButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} style={{ height: 32, padding: "0 12px", borderRadius: 8, border: "1px solid #d1d5db", background: "#ffffff", color: "#111827", fontSize: 12, fontFamily: "system-ui, sans-serif" }}>
      {children}
    </button>
  );
}

function Section({ id, title, note, children }: { id: string; title: string; note: string; children: ReactNode }) {
  return (
    <section id={id} style={{ padding: "32px 0", borderTop: "1px solid #e5e7eb" }}>
      <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600, color: "#111827" }}>{title}</h2>
      <p style={{ margin: "4px 0 20px", fontSize: 13, color: "#4b5563", maxWidth: 880, lineHeight: 1.5 }}>{note}</p>
      {children}
    </section>
  );
}

const NAV = [
  ["pager", "Pagination"],
  ["history", "History filters"],
  ["exercise", "Exercise history"],
  ["you", "You"],
  ["units", "Units and kg editor"],
  ["bands", "Photo bands"],
];

export default function GainPeakPhaseEPreview() {
  return (
    <div style={{ fontFamily: "system-ui, sans-serif", background: "#f9fafb", padding: "24px 32px 64px", minWidth: 1100 }}>
      <header style={{ marginBottom: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Preview chrome only. The real symbol comes from gainpeak-symbol-master.svg (E1); it is never redrawn here. */}
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 600, color: "#111827", fontFamily: FONT }}>GainPeak 2.0 · phase E · new surfaces</h1>
        </div>
        <p style={{ margin: "6px 0 0", fontSize: 13, color: "#4b5563", maxWidth: 880, lineHeight: 1.5 }}>
          Balanced (r3a) in the GainPeak palette. Today and the active workout are specified by docs/design/round3/shots/r3a-*.png and design.md §5–§6, not here. Every frame is drawn in light and dark where the product has both.
        </p>
        <nav style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          {NAV.map(([id, label]) => (
            <a key={id} href={`#${id}`} style={{ fontSize: 12, color: "#1d4ed8" }}>
              {label}
            </a>
          ))}
        </nav>
      </header>
      <PaginationGallery />
      <HistoryGallery />
      <ExerciseGallery />
      <YouGallery />
      <UnitsGallery />
      <LandingGallery />
    </div>
  );
}
