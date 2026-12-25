import { Image, View } from "react-native";
import { Text } from "../ui/Text";
import { useTheme } from "../ui/ThemeProvider";
import { TourAnchor } from "../tour/anchors";
import { longDateLabel, splitGreeting } from "@overload/shared/today/today";
import { GAINPEAK_MARK, markSize } from "../ui/brand";

/**
 * Today's first two rows (Overload 2.0 A3; GainPeak design.md §5,
 * r3a-today-*): the compact mark and the long date (14 / 500, secondary) in
 * a 28-point brand row, then 6 points below, the greeting in the `greeting`
 * role (24 / 300), its second clause in the secondary text color. The
 * greeting is the screen's header for VoiceOver; the tour's "today-header"
 * points at it.
 */
export function TodayHeader({
  greeting,
  today,
}: {
  greeting: string | undefined;
  /** The account's calendar date (IsoDate), or undefined while loading. */
  today: string | undefined;
}) {
  const { spacing } = useTheme();
  const [lead, rest] = splitGreeting(greeting ?? "");
  return (
    <View style={{ gap: 6, paddingHorizontal: spacing.xs }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.sm + 2,
          minHeight: 28,
        }}
      >
        <Image
          source={GAINPEAK_MARK}
          accessible
          accessibilityRole="image"
          accessibilityLabel="GainPeak"
          // GainPeak design.md §8: 14 tall (about 25 wide), sized by height.
          style={markSize(14)}
          resizeMode="contain"
        />
        {today ? (
          <Text size="sm" weight="medium" tone="muted">
            {longDateLabel(today)}
          </Text>
        ) : null}
      </View>
      <TourAnchor name="today-header" style={{ alignSelf: "flex-start" }}>
        <Text variant="greeting" accessibilityRole="header">
          {greeting ? lead : "Today"}
          {greeting && rest ? (
            <Text variant="greeting" tone="muted">{` ${rest}`}</Text>
          ) : null}
        </Text>
      </TourAnchor>
    </View>
  );
}
