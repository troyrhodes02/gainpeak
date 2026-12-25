import { Pressable, View } from "react-native";
import type { LoggedExerciseListItemDto } from "@overload/shared/contracts/exercise-history";
import { highlightTileWords } from "@overload/shared/profile/highlights";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { useLargeText } from "../ui/dynamic-type";
import { Surface } from "../ui/Surface";
import { Text } from "../ui/Text";
import { fontFamily } from "../ui/theme";
import { useTheme } from "../ui/ThemeProvider";
import { useWeightUnit } from "../units/weight-unit";
import { inRows } from "./profile-model";

/**
 * A Highlights tile (Overload 2.0 B design §4 "Highlight tile", §6.3, §10;
 * `p3s-me-*`; RD-B-6, RD-B-46): the lift (one line, the whole name in the
 * label), its best set ("180 × 8", "BW × 15") in `title1`, "Best set · Dec 3"
 * with "New · " in `accentText` for a new best set, and a machine's gym on a
 * second meta line (your own gym on your own profile, which only you see).
 * One button for VoiceOver, read as one sentence; it opens the lift's
 * exercise page. It shows the summary's Free values only: no call, no lock,
 * no Pro note (RD-B-43).
 */
export function HighlightTile({
  item,
  todayIso,
  onPress,
}: {
  item: LoggedExerciseListItemDto;
  todayIso: string;
  onPress: () => void;
}) {
  const { colors, spacing } = useTheme();
  const unit = useWeightUnit();
  const words = highlightTileWords(item, todayIso, unit);
  if (!words) return null;
  return (
    <Pressable
      testID="highlight-tile"
      accessibilityRole="button"
      accessibilityLabel={words.a11y}
      onPress={onPress}
      style={{ flex: 1 }}
    >
      {({ pressed }) => (
        <Surface
          style={{
            flex: 1,
            minHeight: 96,
            paddingHorizontal: spacing.md + 2,
            paddingVertical: spacing.md,
            gap: spacing.xs + 2,
            // Pressed: the raised surface in place of the card's fill.
            ...(pressed ? { backgroundColor: colors.surfaceRaised } : null),
          }}
        >
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {item.name}
          </Text>
          <Text variant="title1">{words.value}</Text>
          <Text variant="caption" tone="muted">
            {words.isNew ? (
              <Text
                variant="caption"
                style={{
                  fontFamily: fontFamily.semibold,
                  color: colors.accentText,
                }}
              >
                {`${PROFILE_COPY.newLabel} · `}
              </Text>
            ) : null}
            {words.meta}
          </Text>
          {words.gymLine ? (
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {words.gymLine}
            </Text>
          ) : null}
        </Surface>
      )}
    </Pressable>
  );
}

/**
 * The tiles: two columns, one at accessibility text sizes (design §6.3, §9).
 * Every tile in a row takes an equal share; a short last row keeps its
 * tiles' width.
 */
export function HighlightTiles({
  items,
  todayIso,
  onOpen,
}: {
  items: readonly LoggedExerciseListItemDto[];
  todayIso: string;
  onOpen: (item: LoggedExerciseListItemDto) => void;
}) {
  const { spacing } = useTheme();
  const columns = useLargeText() ? 1 : 2;
  return (
    <View testID="highlight-tiles" style={{ gap: spacing.sm + 2 }}>
      {inRows(items, columns).map((row, r) => (
        <View key={r} style={{ flexDirection: "row", gap: spacing.sm + 2 }}>
          {row.map((item, i) =>
            item ? (
              <HighlightTile
                key={item.exerciseId}
                item={item}
                todayIso={todayIso}
                onPress={() => onOpen(item)}
              />
            ) : (
              <View key={`empty-${i}`} style={{ flex: 1 }} />
            ),
          )}
        </View>
      ))}
    </View>
  );
}
