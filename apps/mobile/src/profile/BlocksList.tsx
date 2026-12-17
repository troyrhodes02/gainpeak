import { View } from "react-native";
import { icons } from "@overload/shared/design/icons";
import type { MesocycleSummaryDto } from "@overload/shared/contracts/plan";
import { blockMetaLine } from "@overload/shared/profile/blocks";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { Button } from "../ui/Button";
import { GroupedList } from "../ui/GroupedList";
import { Text } from "../ui/Text";
import { useTheme } from "../ui/ThemeProvider";
import { NeutralTag, ProfileRow } from "./ProfileRow";
import { ViewAllRow } from "./ViewAllRow";

/** A block's status tag (design §6.4). */
function blockTag(block: MesocycleSummaryDto): string {
  return PROFILE_COPY.blockTags[
    block.status === "active"
      ? "active"
      : block.status === "draft"
        ? "draft"
        : "archived"
  ];
}

/**
 * The Blocks tab (Overload 2.0 B design §6.4; RD-B-48): one grouped card in
 * `orderBlocks` order, each row the layers tile, the name, its meta line
 * ("Week 4 of 6 · Upper/lower · 4 sessions", "4 weeks · not started", "Oct 5
 * – Nov 15 · 6 weeks · 22 workouts"), a neutral tag and a chevron, opening
 * the block in the You stack. `blockWorkouts` is the summary's finished
 * workouts per block; null when the summary failed, so an archived line
 * leaves its count out rather than show a zero. Empty: "No blocks yet." with
 * Build a block.
 *
 * GainPeak 2.0 E5b (PROFILE-01; design.md §10.4; RD-E-72, RD-E-78): at most
 * three blocks (the active one, then the most recently changed, from `GET
 * /me/profile-recent`), then a quiet **View all blocks ›** row (`onViewAll`)
 * to the Plan Library, which pages them all.
 */
export function BlocksList({
  blocks,
  todayIso,
  blockWorkouts,
  onOpen,
  onBuild,
  onViewAll,
}: {
  blocks: readonly MesocycleSummaryDto[];
  todayIso: string;
  blockWorkouts: Record<string, number> | null;
  onOpen: (block: MesocycleSummaryDto) => void;
  onBuild: () => void;
  onViewAll?: () => void;
}) {
  const { spacing } = useTheme();
  if (blocks.length === 0) {
    return (
      <View
        testID="blocks-empty"
        style={{
          alignItems: "center",
          gap: spacing.md + 2,
          paddingVertical: spacing.xl,
          paddingHorizontal: spacing.sm,
        }}
      >
        <Text variant="callout" tone="muted" align="center">
          {PROFILE_COPY.blocksEmpty}
        </Text>
        <Button label={PROFILE_COPY.buildBlock} size="md" onPress={onBuild} />
      </View>
    );
  }
  return (
    <GroupedList>
      {blocks.map((b) => {
        const meta = blockMetaLine(
          b,
          todayIso,
          blockWorkouts === null ? undefined : (blockWorkouts[b.id] ?? 0),
        );
        const tag = blockTag(b);
        return (
          <ProfileRow
            key={b.id}
            testID="block-row"
            iconTile={icons.blocks.sf}
            title={b.name}
            subtitle={meta}
            trailing={<NeutralTag label={tag} />}
            accessibilityLabel={`${b.name}, ${tag}, ${meta}`}
            onPress={() => onOpen(b)}
          />
        );
      })}
      {onViewAll ? (
        <ViewAllRow
          testID="view-all-blocks"
          label={PROFILE_COPY.viewAllBlocks}
          hint="Opens the Plan Library"
          onPress={onViewAll}
          divider={false}
        />
      ) : null}
    </GroupedList>
  );
}
