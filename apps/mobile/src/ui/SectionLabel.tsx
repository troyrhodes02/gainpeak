import type { ComponentRef, Ref } from "react";
import { Pressable, Text as RNText, View } from "react-native";
import { Text } from "./Text";

const SECTION_ROW_HEIGHT = 24;
/** The action's touch height (A6 RD-A6-32). */
export const SECTION_ACTION_HEIGHT = 44;
/** How far the action's touch area reaches left of its words. */
export const SECTION_ACTION_LEAD = 10;

/**
 * A Layered section label (Overload 2.0 design.md §5.1): the `label` role in
 * `textSecondary` ("STRENGTH BLOCK 2", "UP NEXT"), with an optional trailing
 * text link in the accent text color. The link's touch area is 44 points
 * tall (A6 RD-A6-32); negative margins keep the row its shipped height. It
 * reaches 10 points to the left of the words with its own padding, never a
 * `hitSlop` (which would reach past the row's right edge, where iOS takes no
 * touch); the words stay at the row's end.
 */
export function SectionLabel({
  children,
  action,
  headerRef,
}: {
  children: string;
  action?: { label: string; onPress: () => void };
  /** The label's host text, for moving VoiceOver focus to the section. */
  headerRef?: Ref<ComponentRef<typeof RNText>>;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        minHeight: SECTION_ROW_HEIGHT,
      }}
    >
      <Text
        variant="label"
        tone="muted"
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
            marginVertical: -(SECTION_ACTION_HEIGHT - SECTION_ROW_HEIGHT) / 2,
            justifyContent: "center",
          }}
        >
          <Text variant="callout" tone="primary">
            {action.label}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
