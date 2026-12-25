import { Pressable } from "react-native";
import { icons } from "@overload/shared/design/icons";
import { Symbol } from "../ui/Symbol";
import { Text } from "../ui/Text";
import { useTheme } from "../ui/ThemeProvider";

/**
 * The quiet last row of You's compact sections (GainPeak 2.0 E5b; design.md
 * §10.4, preview.tsx §4 `ViewAllRow`): a full-width row inside the card,
 * under a hairline, its words in the action color with a chevron — **View
 * all blocks ›**, **View workout history ›**. A 52-point target.
 */
export function ViewAllRow({
  label,
  hint,
  onPress,
  testID,
  divider = true,
}: {
  label: string;
  hint: string;
  onPress: () => void;
  testID?: string;
  /** Its own hairline above; false inside a GroupedList, which draws one. */
  divider?: boolean;
}) {
  const { colors, spacing } = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 52,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: spacing.sm,
        paddingHorizontal: spacing.lg,
        borderTopWidth: divider ? 1 : 0,
        borderTopColor: colors.edge,
        backgroundColor: pressed ? colors.surfaceRaised : "transparent",
      })}
    >
      <Text weight="medium" tone="primary">
        {label}
      </Text>
      <Symbol
        name={icons.disclosure.sf as never}
        size={14}
        color={colors.primaryText}
      />
    </Pressable>
  );
}
