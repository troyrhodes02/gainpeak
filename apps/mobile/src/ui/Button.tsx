import type { ComponentRef, Ref } from "react";
import {
  ActivityIndicator,
  Pressable,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import type { SymbolViewProps } from "expo-symbols";
import { Symbol } from "./Symbol";
import { Text } from "./Text";
import { fontFamily, mix, tint, type Theme } from "./theme";
import { useTheme } from "./ThemeProvider";

export type ButtonVariant =
  "primary" | "secondary" | "destructive" | "text" | "destructive-text";

export type ButtonProps = Omit<PressableProps, "children" | "style"> & {
  label: string;
  variant?: ButtonVariant;
  loading?: boolean;
  /** Primary account actions are 48 tall (design §3); others 44. */
  size?: "md" | "lg";
  /**
   * Caps the label's lines; a longer label ends in an ellipsis inside the
   * button's width. The accessibility label stays the whole `label`.
   */
  numberOfLines?: number;
  /**
   * A leading SF Symbol from the icon map, in the label's color and hidden
   * from VoiceOver (Overload 2.0 B: Edit profile, Find friends).
   */
  icon?: SymbolViewProps["name"];
  /**
   * The icon after the label instead of before it (GainPeak 2.0 E5a: Later
   * week's chevron points the way it goes, as on the web).
   */
  iconPlacement?: "leading" | "trailing";
  /**
   * A value after the label, past a thin separator at weight 500: Log set's
   * "185 × 8" (Balanced `.log`, `r3.js` 335–337). Not part of the spoken
   * label; pass it as `accessibilityValue` to have it read.
   */
  detail?: string;
  style?: StyleProp<ViewStyle>;
  /**
   * The button's host view, so VoiceOver focus can return to it when a
   * confirmation it opened closes (Overload 2.0 B, RD-B-94's iPhone form).
   */
  ref?: Ref<ComponentRef<typeof Pressable>>;
};

/**
 * The colors of one button state (dark-mode button contrast chore). Pure, so
 * a test measures every variant's label against its effective background in
 * both appearances. Pressing deepens the fill (or, for a text button, lays a
 * quiet accent wash behind a slightly stronger label) instead of fading the
 * whole button, so the label stays at AA while a finger is on it. Disabled
 * (and loading) is the Layered inactive look, as on the web (A1-16): a
 * filled button turns `surfaceInset` with a `textSecondary` label, a text
 * button keeps no fill with a `textSecondary` label. Never a fade, and the
 * pressed look never applies.
 */
export function buttonAppearance(
  theme: Theme,
  variant: ButtonVariant,
  state: { pressed?: boolean; disabled?: boolean } = {},
): { background: string; label: string; opacity: number } {
  const { colors } = theme;
  const pressed = !!state.pressed && !state.disabled;
  const opacity = 1;
  if (state.disabled) {
    return {
      background: isFilled(variant) ? colors.surfaceInset : "transparent",
      label: colors.textSecondary,
      opacity,
    };
  }
  switch (variant) {
    case "primary":
      return {
        background: pressed ? colors.primaryPressed : colors.primary,
        label: colors.primaryForeground,
        opacity,
      };
    case "destructive":
      // The irreversible action (delete account): a solid destructive fill.
      // Pressed moves the fill away from its label: deeper under the white
      // light-mode label, lighter under the near-black dark-mode one.
      return {
        background: pressed
          ? mix(colors.destructive, colors.foreground, 0.15)
          : colors.destructive,
        label: colors.destructiveForeground,
        opacity,
      };
    case "secondary":
      return {
        background: pressed ? colors.secondaryPressed : colors.secondary,
        label: colors.secondaryForeground,
        opacity,
      };
    case "text":
    case "destructive-text": {
      const label =
        variant === "text" ? colors.primaryText : colors.destructiveText;
      return {
        background: pressed ? tint(label, 0.08) : "transparent",
        // Toward the foreground: deeper in light, brighter in dark, so the
        // label gains contrast as the wash goes down behind it.
        label: pressed ? mix(label, colors.foreground, 0.2) : label,
        opacity,
      };
    }
  }
}

/** Primary, secondary and destructive are filled pills; the rest are text. */
function isFilled(variant: ButtonVariant): boolean {
  return (
    variant === "primary" ||
    variant === "secondary" ||
    variant === "destructive"
  );
}

/**
 * One button for the app: primary, secondary, and text variants, in the
 * Balanced shape (GainPeak design.md §3.5): a pill, the primary at 52 (17 /
 * 600) as a
 * solid accent fill with no glow or shadow (OD-15, OVE-347: iOS has no
 * shadow spread, so a glow reads as a halo), the secondary on a raised
 * surface with an edge.
 */
export function Button({
  label,
  variant = "primary",
  loading = false,
  size = "lg",
  numberOfLines,
  icon,
  iconPlacement = "leading",
  detail,
  disabled,
  style,
  ref,
  ...rest
}: ButtonProps) {
  const theme = useTheme();
  const { colors, radius } = theme;
  const isDisabled = disabled || loading;
  const filled = isFilled(variant);
  const height =
    size === "lg" && filled
      ? theme.primaryButtonHeight
      : theme.controlHeight.touchMin;
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!isDisabled, busy: loading }}
      disabled={isDisabled}
      hitSlop={filled ? undefined : 4}
      style={({ pressed }) => {
        const look = buttonAppearance(theme, variant, {
          pressed,
          disabled: !!isDisabled,
        });
        return [
          {
            minHeight: height,
            borderRadius: radius.full,
            backgroundColor: look.background,
            ...(variant === "secondary"
              ? { borderWidth: 1, borderColor: colors.edgeStrong }
              : null),
            paddingHorizontal: filled ? 20 : 4,
            alignItems: "center",
            justifyContent: "center",
            opacity: look.opacity,
          },
          style,
        ];
      }}
      {...rest}
    >
      {({ pressed }) => (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            maxWidth: "100%",
          }}
        >
          {loading ? (
            <ActivityIndicator
              size="small"
              // Loading is disabled, so the spinner takes the inactive label.
              color={buttonAppearance(theme, variant, { disabled: true }).label}
            />
          ) : null}
          {icon && !loading && iconPlacement === "leading" ? (
            <Symbol
              name={icon}
              size={17}
              color={
                buttonAppearance(theme, variant, {
                  pressed,
                  disabled: !!isDisabled,
                }).label
              }
            />
          ) : null}
          <Text
            // Balanced primary (`r3.js` 202): 17 / 600 on the 52-tall pill.
            variant={
              size === "lg" &&
              (variant === "primary" || variant === "destructive")
                ? "headline"
                : undefined
            }
            weight={
              variant === "primary" || variant === "destructive"
                ? "semibold"
                : "medium"
            }
            numberOfLines={numberOfLines}
            ellipsizeMode="tail"
            style={[
              {
                color: buttonAppearance(theme, variant, {
                  pressed,
                  disabled: !!isDisabled,
                }).label,
              },
              numberOfLines ? { flexShrink: 1 } : undefined,
            ]}
          >
            {label}
          </Text>
          {icon && !loading && iconPlacement === "trailing" ? (
            <Symbol
              name={icon}
              size={17}
              color={
                buttonAppearance(theme, variant, {
                  pressed,
                  disabled: !!isDisabled,
                }).label
              }
            />
          ) : null}
          {detail && !loading ? (
            <>
              <View
                testID="button-detail-separator"
                style={{
                  width: 1,
                  height: 20,
                  backgroundColor: tint(
                    buttonAppearance(theme, variant, {
                      pressed,
                      disabled: !!isDisabled,
                    }).label,
                    0.35,
                  ),
                }}
              />
              <Text
                variant={size === "lg" && filled ? "headline" : undefined}
                weight="medium"
                numberOfLines={1}
                style={{
                  color: buttonAppearance(theme, variant, {
                    pressed,
                    disabled: !!isDisabled,
                  }).label,
                  fontFamily: fontFamily.medium,
                }}
              >
                {detail}
              </Text>
            </>
          ) : null}
        </View>
      )}
    </Pressable>
  );
}
