import { View } from "react-native";
import { Symbol } from "./Symbol";
import { useTheme } from "./ThemeProvider";

/**
 * The neutral profile placeholder (Overload 2.0 design.md §5.1): a person
 * glyph in a raised circle with an edge ring. There are no photo avatars
 * (OD-9). Decorative: the name beside it is what's read.
 *
 * `ring="accent"` is your own avatar on your profile (Overload 2.0 B design
 * §4, RD-B-19): a 1.5-point `accentEdge` ring, a ring and never a glow
 * (OD-15). Sizes 28 (the compact bar) and 96 (a friend's profile) are B's.
 */
export function PlaceholderAvatar({
  size = 40,
  ring = "edge",
}: {
  size?: 28 | 36 | 40 | 88 | 96 | 112;
  ring?: "edge" | "accent";
}) {
  const { colors } = useTheme();
  const accent = ring === "accent";
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={accent ? "avatar-accent" : undefined}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.surfaceRaised,
        borderWidth: accent ? 1.5 : 1,
        borderColor: accent ? colors.accentEdge : colors.edgeStrong,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Symbol
        name="person.fill"
        size={size * 0.45}
        color={colors.textSecondary}
      />
    </View>
  );
}
