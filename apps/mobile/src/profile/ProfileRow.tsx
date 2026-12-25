import { Pressable, View } from "react-native";
import { icons } from "@overload/shared/design/icons";
import { TourAnchor } from "../tour/anchors";
import { IconTile } from "../ui/GroupedList";
import { Symbol } from "../ui/Symbol";
import { Text } from "../ui/Text";
import { useTheme } from "../ui/ThemeProvider";

/**
 * A profile row (Overload 2.0 B design §4, §6.1, §6.3, §6.4; contract `Row`):
 * the 36-point icon tile, the title in `bodyStrong`, the subtitle in
 * `caption`, then a trailing part (a badge, a tag) and the chevron for a row
 * that opens something. At least 60 points tall (design §6.1 item 3). One
 * element for VoiceOver, read as `accessibilityLabel`. Inside a
 * `GroupedList`, whose dividers start after the tile (`iconTile`).
 */
export function ProfileRow({
  iconTile,
  title,
  subtitle,
  trailing,
  onPress,
  accessibilityLabel,
  tourAnchor,
  testID,
}: {
  iconTile: string;
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
  /** The row opens something: a button with a chevron. */
  onPress?: () => void;
  accessibilityLabel: string;
  tourAnchor?: string;
  testID?: string;
}) {
  const { colors, spacing } = useTheme();
  const row = (
    <View
      style={{
        minHeight: 60,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.sm,
      }}
    >
      <View style={{ marginRight: spacing.xs }}>
        <IconTile name={iconTile} />
      </View>
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <Text variant="bodyStrong" numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="muted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing}
      {onPress ? (
        <Symbol
          name={icons.disclosure.sf as never}
          size={14}
          color={colors.mutedForeground}
        />
      ) : null}
    </View>
  );
  const content = tourAnchor ? (
    <TourAnchor name={tourAnchor}>{row}</TourAnchor>
  ) : (
    row
  );
  if (!onPress) {
    return (
      <View accessible accessibilityLabel={accessibilityLabel} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => ({
        backgroundColor: pressed ? colors.muted : "transparent",
      })}
    >
      {content}
    </Pressable>
  );
}

/**
 * A count badge (contract `Badge`): the accent fill with the label on it,
 * tabular, at least 20 points. Decorative: the row's label carries "2 new".
 */
export function CountBadge({ text }: { text: string }) {
  const { colors, radius, spacing } = useTheme();
  return (
    <View
      testID="count-badge"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        minWidth: 20,
        minHeight: 20,
        paddingHorizontal: spacing.xs + 2,
        borderRadius: radius.full,
        backgroundColor: colors.primary,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text size="xs" weight="semibold" tone="inverse">
        {text}
      </Text>
    </View>
  );
}

/** A neutral status tag (contract `Tag`): Active, Draft, Archived. */
export function NeutralTag({ label }: { label: string }) {
  const { colors, radius, spacing } = useTheme();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        minHeight: 24,
        paddingHorizontal: spacing.sm + 2,
        borderRadius: radius.full,
        borderWidth: 1,
        borderColor: colors.edgeStrong,
        backgroundColor: colors.surfaceRaised,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text size="xs" weight="semibold" tone="muted">
        {label}
      </Text>
    </View>
  );
}
