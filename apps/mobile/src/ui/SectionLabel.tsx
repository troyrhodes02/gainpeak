import type { ComponentRef, Ref } from "react";
import { Pressable, Text as RNText, View } from "react-native";
import { Text } from "./Text";

const SECTION_ROW_HEIGHT = 24;
/** The Balanced section header's row (17 / 22 text). */
const SECTION_TITLE_ROW_HEIGHT = 28;
/** The action's touch height (A6 RD-A6-32). */
export const SECTION_ACTION_HEIGHT = 44;
/** How far the action's touch area reaches left of its words. */
export const SECTION_ACTION_LEAD = 10;

/**
 * A Balanced section header (GainPeak design.md §3.2, §7 rule 2). On a screen
 * it is the `sectionTitle` role (17 / 500, sentence case, `text`: "Goals",
 * "Recent"), with an optional trailing link at 14 / 500 in `accentText`.
 * Inside a card it is `variant="label"`: the 12.5 / 500 sentence-case label
 * in `textSecondary` ("Trend", "4 exercises"). Never uppercase. The link's touch area is 44 points
 * tall (A6 RD-A6-32); negative margins keep the row its shipped height. It
 * reaches 10 points to the left of the words with its own padding, never a
 * `hitSlop` (which would reach past the row's right edge, where iOS takes no
 * touch); the words stay at the row's end.
 */
export function SectionLabel({
  children,
  action,
  headerRef,
  variant = "title",
}: {
  children: string;
  /** `title` on a screen (default); `label` inside a card or sheet. */
  variant?: "title" | "label";
  action?: { label: string; onPress: () => void };
  /** The label's host text, for moving VoiceOver focus to the section. */
  headerRef?: Ref<ComponentRef<typeof RNText>>;
}) {
  const rowHeight =
    variant === "title" ? SECTION_TITLE_ROW_HEIGHT : SECTION_ROW_HEIGHT;
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        minHeight: rowHeight,
      }}
    >
      <Text
        variant={variant === "title" ? "sectionTitle" : "label"}
        tone={variant === "title" ? "default" : "muted"}
        style={{ flexShrink: 1 }}
        accessibilityRole="header"
        ref={headerRef}
      >
        {children}
      </Text>
      {action ? (
        <Pressable
          testID="section-label-action"
          accessibilityRole="button"
          onPress={action.onPress}
          style={{
            minHeight: SECTION_ACTION_HEIGHT,
            paddingLeft: SECTION_ACTION_LEAD,
            marginVertical: -(SECTION_ACTION_HEIGHT - rowHeight) / 2,
            justifyContent: "center",
          }}
        >
          <Text size="sm" weight="medium" tone="primary">
            {action.label}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
