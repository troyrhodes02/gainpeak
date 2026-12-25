import { useId } from "react";
import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import type { SymbolViewProps } from "expo-symbols";
import { Symbol } from "./Symbol";
import { Text } from "./Text";
import { elevationStyle, tint } from "./theme";
import { useTheme } from "./ThemeProvider";

/** Style keys that place the card; they go on the outer (shadow) view. */
const OUTER_KEYS = new Set([
  "margin",
  "marginTop",
  "marginBottom",
  "marginLeft",
  "marginRight",
  "marginHorizontal",
  "marginVertical",
  "marginStart",
  "marginEnd",
  "flex",
  "flexGrow",
  "flexShrink",
  "flexBasis",
  "alignSelf",
  "width",
  "height",
  "minWidth",
  "maxWidth",
  "minHeight",
  "maxHeight",
  "position",
  "top",
  "bottom",
  "left",
  "right",
  "zIndex",
  "transform",
  "opacity",
]);

function splitStyle(style: StyleProp<ViewStyle>) {
  const flat = (StyleSheet.flatten(style) ?? {}) as Record<string, unknown>;
  const outer: Record<string, unknown> = {};
  const inner: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(flat))
    (OUTER_KEYS.has(k) ? outer : inner)[k] = v;
  return { outer: outer as ViewStyle, inner: inner as ViewStyle };
}

/**
 * The one card surface, in the Balanced shape (GainPeak design.md §3.4,
 * §4.3): a flat `surface` fill (no top gradient: `surfaceTop` equals
 * `surface`, RD-E-13), the 1 pt `cardRing` edge, the card radius (24) and
 * one soft neutral shadow (`elevation.card`, no glow: OD-15).
 * `tone="attention"` outlines a card that needs the lifter (a missed
 * workout); nothing else changes color. `hero` draws the thin `topLight`
 * line at the top centre, which Balanced keeps on exactly three things:
 * Today's workout card, the workout's exercise card and the current set.
 *
 * iOS clips a layer's shadow with its content, so an unpadded card (whose
 * rows reach the rounded edge) is two views: the outer one places the card
 * and casts the shadow, the inner one clips (A1 review).
 */
export function Surface({
  tone = "default",
  padded = true,
  hero = false,
  radius: cornerRadius,
  style,
  ...rest
}: ViewProps & {
  tone?: "default" | "attention";
  padded?: boolean;
  /** The `topLight` line (design.md §3.4): three surfaces only. */
  hero?: boolean;
  /**
   * The corner radius token (default `card`, 24). Overload 2.0 B's workout
   * tiles take `panel` (16).
   */
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const corner = cornerRadius ?? theme.radius.card;
  const { children, ...viewProps } = rest;
  const { outer, inner } = splitStyle(style);
  const face: ViewStyle = {
    backgroundColor: colors.surface,
    borderRadius: corner,
    borderWidth: 1,
    borderColor: tone === "attention" ? colors.attention : colors.cardRing,
    padding: padded ? spacing.lg : 0,
  };
  const line = hero ? <TopLight inset={28} /> : null;

  if (padded) {
    return (
      <View
        {...viewProps}
        style={[face, elevationStyle(theme, "card"), outer, inner]}
      >
        {line}
        {children}
      </View>
    );
  }
  return (
    <View
      {...viewProps}
      style={[
        {
          borderRadius: corner,
          backgroundColor: colors.surface,
          ...elevationStyle(theme, "card"),
        },
        outer,
      ]}
    >
      <View
        style={[
          face,
          { overflow: "hidden" },
          outer.height !== undefined || outer.flex !== undefined
            ? { flexGrow: 1 }
            : null,
          inner,
        ]}
      >
        {line}
        {children}
      </View>
    </View>
  );
}

/**
 * The Balanced hero light (`r3.js` line 133, `.cur::after` line 305): a 1 pt
 * line along the top edge, `inset` points in from each side, fading in from
 * transparent to `topLight` at the centre and out again. It sits on the
 * border, over the card's 1 pt ring. Drawn with react-native-svg (RD-4) in a
 * unit viewBox stretched to the line, so it never depends on a measured
 * width. Not light on the content: a line, never a glow (OD-15).
 */
export function TopLight({ inset }: { inset: number }) {
  const { colors } = useTheme();
  const id = `toplight-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <View
      pointerEvents="none"
      testID="top-light"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{
        position: "absolute",
        top: -1,
        left: inset,
        right: inset,
        height: 1,
      }}
    >
      <Svg
        style={StyleSheet.absoluteFill}
        viewBox="0 0 1 1"
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={colors.topLight} stopOpacity={0} />
            <Stop offset="0.5" stopColor={colors.topLight} />
            <Stop offset="1" stopColor={colors.topLight} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="1" height="1" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

export type ChipTone =
  | "primary"
  | "muted"
  | "attention"
  | "progress"
  /** A reactive Deload and a stalled lift (Pitch 21g), never a deload week. */
  | "deload";

/** A small status chip: "Ready", "Done", "Skipped" (always words, never color alone). */
export function Chip({
  label,
  tone = "muted",
  icon,
}: {
  label: string;
  tone?: ChipTone;
  /**
   * A leading SF Symbol from the icon map, in the label's color and hidden
   * from VoiceOver: the Progress tag's trend line (`r3.js` 150). Its tag is
   * 26 tall.
   */
  icon?: SymbolViewProps["name"];
}) {
  const { colors, spacing } = useTheme();
  // The status pairs (GainPeak design.md §3.8): every pair reads at AA in
  // both appearances (apps/web/tests/unit/layered-design-system.test.ts).
  // Balanced tags are 24 tall at 13 / 600 (`r3.js` 150, 179); the deload tag
  // keeps the source's faint amber edge (an edge, not light).
  const [fill, color] =
    tone === "primary"
      ? [colors.accentSoft, colors.accentText]
      : tone === "attention"
        ? [tint(colors.attention, 0.14), colors.attention]
        : tone === "progress"
          ? [colors.progressFill, colors.progressText]
          : tone === "deload"
            ? [colors.deloadFill, colors.deloadText]
            : [colors.surfaceRaised, colors.textSecondary];
  return (
    <View
      style={{
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        minHeight: icon ? 26 : 24,
        paddingLeft: icon ? spacing.sm : spacing.sm + 2,
        paddingRight: spacing.sm + 2,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: fill,
        ...(tone === "deload"
          ? { borderWidth: 1, borderColor: tint(colors.deloadSegment, 0.28) }
          : null),
      }}
    >
      {icon ? (
        <Symbol name={icon} size={13} weight="semibold" color={color} />
      ) : null}
      <Text
        size="xs"
        weight="semibold"
        style={{ color, fontSize: 13, lineHeight: 16 }}
      >
        {label}
      </Text>
    </View>
  );
}
