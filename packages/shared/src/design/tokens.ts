/**
 * GainPeak's design tokens as plain values: Round 3 Balanced (`r3a`) in the
 * GainPeak palette (Overload 2.0 phase E, OD-17 and OD-18;
 * docs/pitches/overload-2-0/o2-e-gainpeak/design.md §4), shared by the web
 * and the iPhone app. The web styles with Tailwind and shadcn/ui from
 * apps/web/src/app/globals.css; a test (apps/web/tests/unit/
 * design-tokens.test.ts) keeps that file and these values equal, and the
 * native theme maps them (apps/mobile/src/ui/theme.ts).
 *
 * Since Overload 2.0 A1 this file is NOT a native fingerprint input: the
 * splash colors app.config.ts reads live in ./splash.ts. Values only: no CSS,
 * no React, no platform style objects. Lengths are density-independent pixels
 * (CSS px on the web, points on iOS). `#RRGGBBAA` works on both clients.
 */

/**
 * The semantic color tokens of one appearance (globals.css custom
 * properties, kebab-cased). The shadcn/ui names stay, mapped onto the design
 * values (Overload 2.0 RD-3): design `text` is `foreground`, design `accent`
 * (the text-bearing blue, `#2563eb`) is `primary`, design `onAccent` is
 * `primaryForeground`. shadcn's own `accent` is the quiet hover surface.
 */
export type ColorTokens = {
  // shadcn/ui names
  background: string;
  foreground: string;
  card: string;
  cardForeground: string;
  popover: string;
  popoverForeground: string;
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  accentForeground: string;
  destructive: string;
  destructiveForeground: string;
  border: string;
  input: string;
  /** The focus outline: `brand` at full strength (design.md §4.1). */
  ring: string;
  /** Status: ready to go up (progress tag text). */
  progress: string;
  /** Status: deload, and a stalled lift (tag text). */
  deload: string;

  // Surfaces and text (design.md §4.1)
  canvas: string;
  surface: string;
  /** Equal to `surface` in Balanced: cards are flat (RD-E-13). */
  surfaceTop: string;
  surfaceRaised: string;
  surfaceInset: string;
  surfaceStrong: string;
  edge: string;
  edgeStrong: string;
  /** The card's 1 px ring (= `edge`, design.md §4.3 elevation.card). */
  cardRing: string;
  /** Input and control outlines: 3:1 against every surface (§4.5). */
  inputEdge: string;
  highlight: string;
  textSecondary: string;
  scrim: string;

  /**
   * GainPeak brand blue `#3b82f6` (RD-E-10): the symbol, rings, week
   * segments, chart lines and points, the current-exercise dot and the focus
   * ring. Never under text and never text (white on it is 3.68:1).
   */
  brand: string;

  // Accent and status (design.md §4.1)
  accentText: string;
  accentSoft: string;
  accentEdge: string;
  /** The current set's 4 px ring (brand at 10% dark / 7% light); nothing else. */
  selectionHalo: string;
  progressText: string;
  progressFill: string;
  deloadText: string;
  deloadFill: string;
  deloadSegment: string;
  recordText: string;
  recordFill: string;
  destructiveText: string;
  onDestructive: string;

  // Materials (design.md §3.4)
  glass: string;
  glassSolid: string;
  glassEdge: string;
  /** The 1 px line at the top of a hero card (§3.4), its centre colour. */
  topLight: string;
  /** The optional radial wash at the top of a tab root (§3.4). */
  canvasWash: string;
};

const darkBalanced = {
  canvas: "#101114",
  surface: "#181a1f",
  surfaceTop: "#181a1f",
  surfaceRaised: "#202228",
  surfaceInset: "#282b31",
  surfaceStrong: "#31343b",
  edge: "#ffffff14",
  edgeStrong: "#ffffff21",
  cardRing: "#ffffff14",
  inputEdge: "#707989",
  highlight: "#ffffff0f",
  text: "#f5f5f5",
  textSecondary: "#9aa3b2",
  scrim: "#000000a6",
  brand: "#3b82f6",
  accent: "#2563eb",
  accentText: "#60a5fa",
  accentSoft: "#3b82f629",
  accentEdge: "#3b82f68c",
  selectionHalo: "#3b82f61a",
  progressText: "#22c55e",
  progressFill: "#22c55e24",
  deloadText: "#f2bf66",
  deloadFill: "#3a2c10",
  deloadSegment: "#d99a2b",
  recordText: "#60a5fa",
  recordFill: "#3b82f629",
  destructive: "#e5484d",
  destructiveText: "#f07478",
  onDestructive: "#101114",
  glass: "#1c1e24b8",
  glassSolid: "#1c1e24",
  glassEdge: "#ffffff1a",
  topLight: "#3b82f68c",
  canvasWash: "#3b82f61a",
} as const;

const lightBalanced = {
  canvas: "#f5f5f5",
  surface: "#ffffff",
  surfaceTop: "#ffffff",
  surfaceRaised: "#f7f7f8",
  surfaceInset: "#efeff1",
  surfaceStrong: "#e4e4e7",
  edge: "#10111414",
  edgeStrong: "#1011141f",
  cardRing: "#10111414",
  inputEdge: "#808999",
  highlight: "#ffffffff",
  text: "#101114",
  textSecondary: "#566074",
  scrim: "#10111466",
  brand: "#3b82f6",
  accent: "#2563eb",
  accentText: "#1d4ed8",
  accentSoft: "#3b82f614",
  accentEdge: "#3b82f680",
  selectionHalo: "#3b82f612",
  progressText: "#166534",
  progressFill: "#22c55e1f",
  deloadText: "#8a5a0b",
  deloadFill: "#fcf1da",
  deloadSegment: "#d99a2b",
  recordText: "#1d4ed8",
  recordFill: "#3b82f614",
  destructive: "#b42318",
  destructiveText: "#b42318",
  onDestructive: "#ffffff",
  glass: "#ffffffb8",
  glassSolid: "#ffffff",
  glassEdge: "#10111417",
  topLight: "#3b82f64d",
  canvasWash: "#3b82f617",
} as const;

type Balanced = { [K in keyof typeof darkBalanced]: string };

/** The shadcn/ui names, mapped onto one appearance's Balanced values. */
function withShadcnNames(l: Balanced, popover: string): ColorTokens {
  const { text, accent, destructive, ...balanced } = l;
  return {
    background: l.canvas,
    foreground: text,
    card: l.surface,
    cardForeground: text,
    popover,
    popoverForeground: text,
    primary: accent,
    primaryForeground: "#ffffff",
    secondary: l.surfaceRaised,
    secondaryForeground: text,
    muted: l.surfaceRaised,
    mutedForeground: l.textSecondary,
    accent: l.surfaceInset,
    accentForeground: text,
    destructive,
    destructiveForeground: l.onDestructive,
    border: l.edgeStrong,
    input: l.inputEdge,
    ring: l.brand,
    progress: l.progressText,
    deload: l.deloadText,
    ...balanced,
  };
}

export const colors: {
  readonly light: ColorTokens;
  readonly dark: ColorTokens;
} = {
  light: withShadcnNames(lightBalanced, lightBalanced.surface),
  dark: withShadcnNames(darkBalanced, darkBalanced.surfaceRaised),
};

/**
 * Corner radii (design.md §4.3). `sm`–`xl` are the web's `--radius` (lg, 12)
 * and its steps, used by the shadcn/ui primitives; the named radii are the
 * Balanced component shapes: `card` 24 (`--r`), `panel` 16 (`--r2`: inner
 * panels and set rows), `editor` 20 (the current set), `field` 14 (the
 * set-entry number box). Pills use `full`.
 */
export const radius = {
  sm: 8,
  md: 10,
  lg: 12,
  xl: 16,
  control: 12,
  field: 14,
  panel: 16,
  editor: 20,
  card: 24,
  sheet: 28,
  full: 9999,
} as const;

/** The 4-point spacing scale (design.md §3.3). */
export const space = [2, 4, 8, 12, 16, 20, 24, 32, 48] as const;

/** A card's inner padding and the gap between cards (`--pad` / `--gap`, §4.3). */
export const cardSpacing = { padding: 16, gap: 12 } as const;

/**
 * Geist (RD-2, P0-4): 400, 500 and 600, plus 300 for the Today greeting only
 * (design.md §3.2). `sizes` are the general scale the existing screens use,
 * as [font size, line height]; `typeScale` holds the Balanced roles.
 */
export const font = {
  family: "Geist",
  weights: { light: 300, regular: 400, medium: 500, semibold: 600 },
  sizes: {
    xs: [12, 16],
    sm: [14, 20],
    base: [16, 24],
    lg: [18, 28],
    xl: [20, 28],
    "2xl": [24, 32],
  },
  /** Every number uses tabular figures. */
  tabularNumerals: true,
} as const;

export type TypeRole = {
  size: number;
  lineHeight: number;
  weight: 300 | 400 | 500 | 600;
  /** Letter spacing in em. */
  tracking: number;
  uppercase?: true;
};

/**
 * The Balanced type roles (design.md §4.2). Quieter than Layered: titles at
 * 500, section titles in sentence case, labels no longer uppercase. The
 * source's 450 set-entry numerals render at 500 on both clients (no static
 * 450 face on iPhone), and `display` steps down by length (RD-E-40, E2).
 */
export const typeScale = {
  display: { size: 46, lineHeight: 52, weight: 500, tracking: -0.04 },
  title1: { size: 30, lineHeight: 34, weight: 500, tracking: -0.025 },
  title2: { size: 23, lineHeight: 28, weight: 500, tracking: -0.022 },
  greeting: { size: 24, lineHeight: 30, weight: 300, tracking: -0.025 },
  sectionTitle: { size: 17, lineHeight: 22, weight: 500, tracking: -0.01 },
  headline: { size: 17, lineHeight: 22, weight: 600, tracking: -0.005 },
  setValue: { size: 18, lineHeight: 22, weight: 500, tracking: -0.01 },
  body: { size: 15, lineHeight: 20, weight: 400, tracking: -0.005 },
  bodyStrong: { size: 15, lineHeight: 20, weight: 500, tracking: -0.01 },
  callout: { size: 14, lineHeight: 20, weight: 400, tracking: 0 },
  caption: { size: 13.5, lineHeight: 18, weight: 400, tracking: 0 },
  label: { size: 12.5, lineHeight: 16, weight: 500, tracking: 0 },
  tab: { size: 12, lineHeight: 14, weight: 500, tracking: 0 },
} as const satisfies Record<string, TypeRole>;

export type TypeRoleName = keyof typeof typeScale;

/**
 * Control heights (design.md §3.5, §4.3): sm 36 (with a 44 hit area), md 44
 * (secondary and quiet buttons), lg 48 (inputs, the desktop primary), xl 52
 * (the primary button), Log set 56 (50 when pinned above the keyboard), and
 * the minimum touch target.
 */
export const controlHeight = {
  sm: 36,
  md: 44,
  lg: 48,
  xl: 52,
  logSet: 56,
  logSetKeyboard: 50,
  touchMin: 44,
} as const;

/** A shadow as plain values: offset, blur, spread, and a token-free color. */
export type Shadow = {
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: string;
};

/**
 * Elevation (design.md §4.3, from `r3.js` lines 104, 122, 134–135). The web
 * composes these into box-shadows (with the 1 px `cardRing` and, in dark,
 * the inset `highlight` drawn from the color tokens); the iPhone uses the
 * last, largest shadow only.
 *
 * Neutral shadows only: no colored glow (owner decision OD-15, OVE-347).
 * A primary button is a solid accent fill, and the current set or today's
 * cell is marked by its fill and accent edge, never by light. Don't add a
 * glow level back: iOS has no shadow spread, so a tucked web glow becomes a
 * full halo on the iPhone.
 */
export const elevation: {
  readonly light: Record<"card" | "float", Shadow[]>;
  readonly dark: Record<"card" | "float", Shadow[]>;
} = {
  dark: {
    card: [{ x: 0, y: 18, blur: 40, spread: -22, color: "#000000d9" }],
    float: [{ x: 0, y: 16, blur: 36, spread: -18, color: "#00000099" }],
  },
  light: {
    card: [
      { x: 0, y: 1, blur: 2, spread: 0, color: "#1011140a" },
      { x: 0, y: 14, blur: 32, spread: -20, color: "#1011144d" },
    ],
    float: [{ x: 0, y: 12, blur: 30, spread: -18, color: "#1011144d" }],
  },
};

/**
 * The one in-app chart (exercise trend): token names, not colors. The line,
 * area and last point are `brand` in both themes (design.md §3.8, RD-E-10).
 */
export const chart = {
  grid: "edgeStrong",
  axis: "textSecondary",
  axisFontSize: 12,
  series: "brand",
  secondarySeries: "textSecondary",
} as const satisfies Record<string, keyof ColorTokens | number>;
