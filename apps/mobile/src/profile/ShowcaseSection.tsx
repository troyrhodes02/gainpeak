import { View } from "react-native";
import type { ShowcaseDto } from "@overload/shared/contracts/visibility";
import { icons } from "@overload/shared/design/icons";
import { VISIBILITY_COPY } from "@overload/shared/profile/visibility-copy";
import { useLargeText } from "../ui/dynamic-type";
import { GroupedList, ListRow } from "../ui/GroupedList";
import { Skeleton } from "../ui/Skeleton";
import { Surface } from "../ui/Surface";
import { Symbol } from "../ui/Symbol";
import { Text } from "../ui/Text";
import { fontFamily } from "../ui/theme";
import { useTheme } from "../ui/ThemeProvider";
import { inRows } from "./profile-model";

/**
 * The showcase (Overload 2.0 C, spec §7.3, §11; design §4, §6.2, §6.3, §10;
 * `p3s-friendOptIn-*`'s layout, cut as design §14 records): exactly the
 * server's `ShowcaseDto` and nothing else, drawn the same way for a friend
 * and for your own preview (design principle 4). It reads only the DTO's
 * keys, each named here: `recentBests[].exerciseName`, `workoutCount` and
 * `currentBlock.week` / `.weeks` (README OD-16). No weight, reps, date, gym,
 * block name or link is ever drawn: the tiles show "New best set" and the
 * lift's name, the rows a week and a count, and nothing opens (the friend's
 * pages are theirs alone). A category the DTO omits is simply not drawn, so
 * a category that is off and one with nothing to show look the same, to the
 * eye and to VoiceOver (RD-C-10). The caller decides when there is nothing
 * at all (`isShowcaseEmpty`) and draws no section then.
 *
 * Tiles: two columns, one at accessibility text sizes (design §9). Each
 * tile and row is one element read as one sentence (design §10, RD-C-86);
 * the glyphs and the window caption are hidden from VoiceOver (the tile's
 * sentence already says "in the 30 days before today").
 */
export function ShowcaseSection({ showcase }: { showcase: ShowcaseDto }) {
  const { spacing } = useTheme();
  const bests = showcase.recentBests ?? [];
  const block = showcase.currentBlock;
  const count = showcase.workoutCount;
  const columns = useLargeText() ? 1 : 2;
  return (
    <View testID="showcase" style={{ gap: spacing.sm + 2 }}>
      {bests.length > 0 ? (
        <View testID="showcase-bests" style={{ gap: spacing.sm }}>
          {inRows(bests, columns).map((row, r) => (
            <View key={r} style={{ flexDirection: "row", gap: spacing.sm + 2 }}>
              {row.map((b, i) =>
                b ? (
                  <BestTile key={b.exerciseName} name={b.exerciseName} />
                ) : (
                  <View key={`empty-${i}`} style={{ flex: 1 }} />
                ),
              )}
            </View>
          ))}
          <Text
            variant="caption"
            tone="muted"
            accessibilityElementsHidden
            importantForAccessibility="no"
            style={{ paddingHorizontal: spacing.xs }}
          >
            {VISIBILITY_COPY.bestsWindow}
          </Text>
        </View>
      ) : null}
      {block !== undefined || count !== undefined ? (
        <GroupedList>
          {block !== undefined ? (
            <ListRow
              key="block"
              iconTile={icons.blocks.sf}
              title={VISIBILITY_COPY.blockWeek(block.week, block.weeks)}
              subtitle={VISIBILITY_COPY.currentBlock}
              accessibilityLabel={VISIBILITY_COPY.blockSpoken(
                block.week,
                block.weeks,
              )}
            />
          ) : null}
          {count !== undefined ? (
            <ListRow
              key="count"
              iconTile={icons.workouts.sf}
              title={VISIBILITY_COPY.workoutCount(count)}
              subtitle={VISIBILITY_COPY.finishedBeforeToday}
              accessibilityLabel={VISIBILITY_COPY.countSpoken(count)}
            />
          ) : null}
        </GroupedList>
      ) : null}
    </View>
  );
}

/**
 * A new best tile (design §4): the panel radius, "New best set" with the
 * trophy in `recordText` (blue, never gold), and the lift's name in
 * `headline`, two lines at most (the whole name is in the label). No
 * number, no date. One element: "New best set: Romanian Deadlift, in the 30
 * days before today".
 */
function BestTile({ name }: { name: string }) {
  const { colors, radius, spacing } = useTheme();
  return (
    <Surface
      testID="showcase-best"
      radius={radius.panel}
      accessible
      accessibilityLabel={VISIBILITY_COPY.bestSpoken(name)}
      style={{
        flex: 1,
        minHeight: 84,
        paddingHorizontal: spacing.md + 2,
        paddingVertical: spacing.md,
        gap: spacing.xs + 2,
      }}
    >
      <View
        style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs }}
      >
        <Symbol
          name={icons.newBestSet.sf as never}
          size={14}
          color={colors.recordText}
        />
        <Text
          variant="caption"
          style={{ fontFamily: fontFamily.semibold, color: colors.recordText }}
        >
          {VISIBILITY_COPY.newBestSet}
        </Text>
      </View>
      <Text variant="headline" numberOfLines={2}>
        {name}
      </Text>
    </Surface>
  );
}

/** The section's shape while it loads (design §6.2, §8): two tiles. */
export function ShowcaseSkeleton() {
  const { spacing } = useTheme();
  return (
    <View
      testID="showcase-loading"
      accessibilityLabel="Loading"
      style={{ flexDirection: "row", gap: spacing.sm + 2 }}
    >
      <View style={{ flex: 1 }}>
        <Skeleton height={84} />
      </View>
      <View style={{ flex: 1 }}>
        <Skeleton height={84} />
      </View>
    </View>
  );
}
