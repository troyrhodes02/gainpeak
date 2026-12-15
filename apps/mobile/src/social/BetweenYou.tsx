import { Pressable, View } from "react-native";
import { icons } from "@overload/shared/design/icons";
import type { BetweenYouRow } from "@overload/shared/profile/between-you";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { CallsFailedLine } from "../insights/CallsFailedLine";
import { GroupedList, IconTile } from "../ui/GroupedList";
import { SectionLabel } from "../ui/SectionLabel";
import { SkeletonCard } from "../ui/Skeleton";
import { Symbol } from "../ui/Symbol";
import { Text } from "../ui/Text";
import { useTheme } from "../ui/ThemeProvider";
import { Pill } from "./PersonRow";
import { KIND_SYMBOL } from "./social-model";

/**
 * BETWEEN YOU (Overload 2.0 B design §6.8 item 7; `p3s-friend-*`; RD-B-13,
 * RD-B-15, RD-B-45, RD-B-49): the viewer's OWN invitations with this
 * person, from the shipped `GET /invitations` answer filtered by
 * `betweenYou`, newest first, at most ten. Their pending invitation has
 * Open; their accepted one opens with a chevron; your sends have nothing to
 * open (no outbox detail). "All in Shared ›" closes the section.
 *
 * `rows` is null while the inbox loads; `failed` is its own line with Retry
 * inside the section (design §8). The screen renders this only for a person
 * it resolved and has not blocked; never for not found (RD-B-13).
 */
export function BetweenYou({
  rows,
  failed,
  retrying,
  onRetry,
  onOpen,
  onAllShared,
}: {
  rows: BetweenYouRow[] | null;
  failed: boolean;
  retrying: boolean;
  onRetry: () => void;
  onOpen: (invitationId: string) => void;
  onAllShared: () => void;
}) {
  const { spacing } = useTheme();
  return (
    <View testID="between-you" style={{ gap: spacing.xs + 2 }}>
      <View style={{ paddingHorizontal: spacing.xs }}>
        <SectionLabel>{PROFILE_COPY.betweenYou}</SectionLabel>
      </View>
      {rows === null ? (
        failed ? (
          <CallsFailedLine
            testID="between-you-failed"
            message={PROFILE_COPY.betweenYouFailed}
            retrying={retrying}
            onRetry={onRetry}
          />
        ) : (
          <SkeletonCard rows={2} />
        )
      ) : rows.length === 0 ? (
        <Text
          testID="nothing-between"
          variant="callout"
          tone="muted"
          style={{ paddingHorizontal: spacing.xs }}
        >
          {PROFILE_COPY.nothingBetween}
        </Text>
      ) : (
        <>
          <GroupedList>
            {rows.map((r) => (
              <BetweenYouItem
                key={r.id}
                row={r}
                iconTile={
                  r.direction === "in" ? KIND_SYMBOL[r.kind] : icons.send.sf
                }
                onOpen={() => onOpen(r.id)}
              />
            ))}
          </GroupedList>
          <Pressable
            testID="all-in-shared"
            accessibilityRole="button"
            accessibilityLabel={PROFILE_COPY.allInShared}
            onPress={onAllShared}
            style={{
              alignSelf: "flex-end",
              minHeight: 44,
              justifyContent: "center",
              paddingHorizontal: spacing.xs,
              marginTop: -spacing.xs,
            }}
          >
            <Text variant="callout" tone="primary">
              {`${PROFILE_COPY.allInShared} ›`}
            </Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

function BetweenYouItem({
  row,
  iconTile,
  onOpen,
}: {
  row: BetweenYouRow;
  /** Read by GroupedList: the divider starts after the tile. */
  iconTile: string;
  onOpen: () => void;
}) {
  const { colors, spacing } = useTheme();
  const text = (
    <View style={{ flex: 1, gap: spacing.xxs }}>
      <Text variant="bodyStrong">{row.title}</Text>
      <Text variant="caption" tone="muted">
        {row.subtitle}
      </Text>
    </View>
  );
  const shell = {
    minHeight: 60,
    paddingLeft: spacing.lg,
    paddingVertical: spacing.sm,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing.md,
  };
  if (row.action === "view") {
    return (
      <Pressable
        testID="between-you-row"
        accessibilityRole="button"
        accessibilityLabel={`${row.title}, ${row.subtitle}`}
        onPress={onOpen}
        style={({ pressed }) => ({
          ...shell,
          paddingRight: spacing.lg,
          backgroundColor: pressed ? colors.muted : "transparent",
        })}
      >
        <IconTile name={iconTile} />
        {text}
        <Symbol
          name={icons.disclosure.sf as never}
          size={14}
          color={colors.mutedForeground}
        />
      </Pressable>
    );
  }
  return (
    <View
      testID="between-you-row"
      style={{
        ...shell,
        paddingRight: row.action === "open" ? spacing.sm : spacing.lg,
      }}
    >
      <View
        accessible
        accessibilityLabel={`${row.title}, ${row.subtitle}`}
        style={{
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.md,
        }}
      >
        <IconTile name={iconTile} />
        {text}
      </View>
      {row.action === "open" ? (
        <Pill
          label={PROFILE_COPY.open}
          accessibilityLabel={PROFILE_COPY.openLabel(row.title)}
          onPress={onOpen}
        />
      ) : null}
    </View>
  );
}
