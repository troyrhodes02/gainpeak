import { useEffect, useRef } from "react";
import { Pressable, View } from "react-native";
import { icons } from "@overload/shared/design/icons";
import {
  HISTORY_WEEK_PAGER_COPY,
  type HistoryWeekPagerLabel,
} from "@overload/shared/progression/logged-exercise-list";
import { announce } from "../ui/announce";
import { Button } from "../ui/Button";
import { useLargeText } from "../ui/dynamic-type";
import { haptic } from "../ui/haptics";
import { Symbol } from "../ui/Symbol";
import { Text } from "../ui/Text";
import { useTheme } from "../ui/ThemeProvider";

/**
 * The History week pager (Overload 2.0 phase F, UX-06; design.md §2, spec
 * RD-F-1..RD-F-8, preview.tsx), the native twin of the web's:
 * `‹  Week 3 of 6  ›` with the date range and block under the label, and a
 * compact This week under that when another week is shown. It replaces
 * Earlier week / Back to this week / Later week; the paging is unchanged
 * (the screen sets its `week` and reads `GET /history?week=`).
 *
 * - Previous week and Next week are 44 × 44 icon-only chevrons (the map's
 *   `pagePrevious` / `pageNext`) in `textSecondary`; at a bound (or while
 *   the next week loads) the chevron stays in place, disabled in
 *   `edgeStrong`, never faded, exactly as the list pager does (RD-E-70).
 * - The label is one VoiceOver header saying everything ("Week 3 of 6, This
 *   week, Dec 7 – 13, Strength Block"), and VoiceOver says it again once a
 *   new week is shown, since focus stays on the chevron (RD-F-5).
 * - A move gives the selection haptic (design system: paging).
 * - The detail line wraps to two lines (three at the largest text sizes)
 *   before it ends in an ellipsis; nothing animates, so Reduce Motion has
 *   nothing to change.
 */
export function WeekPager({
  label,
  onPrevious,
  onNext,
  onThisWeek,
  busy = false,
}: {
  label: HistoryWeekPagerLabel;
  /** The week before; null at the earliest week. */
  onPrevious: (() => void) | null;
  /** The week after; null at this week (or the last week allowed). */
  onNext: (() => void) | null;
  /** Back to this week; null when this week is shown. */
  onThisWeek: (() => void) | null;
  /** The next week is loading: the controls hold still. */
  busy?: boolean;
}) {
  const { spacing } = useTheme();
  const large = useLargeText();
  // Speak the week once a new one is shown (not on first render).
  const shown = useRef(label.spoken);
  useEffect(() => {
    if (shown.current === label.spoken) return;
    shown.current = label.spoken;
    announce(label.spoken);
  }, [label.spoken]);

  const go = (move: (() => void) | null) => () => {
    if (!move || busy) return;
    void haptic.selection();
    move();
  };

  return (
    <View testID="history-week-pager" style={{ gap: spacing.xxs }}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Chevron
          dir="prev"
          disabled={onPrevious === null || busy}
          onPress={go(onPrevious)}
        />
        <View
          accessible
          accessibilityRole="header"
          accessibilityLabel={label.spoken}
          testID="history-week-label"
          style={{
            flex: 1,
            minWidth: 0,
            alignItems: "center",
            paddingHorizontal: spacing.xs,
            gap: 2,
          }}
        >
          <Text variant="sectionTitle" align="center" numberOfLines={2}>
            {label.title}
          </Text>
          {label.detail ? (
            <Text
              variant="caption"
              tone="muted"
              align="center"
              numberOfLines={large ? 3 : 2}
              ellipsizeMode="tail"
            >
              {label.detail}
            </Text>
          ) : null}
        </View>
        <Chevron
          dir="next"
          disabled={onNext === null || busy}
          onPress={go(onNext)}
        />
      </View>
      {onThisWeek ? (
        <View style={{ alignItems: "center" }}>
          <Button
            label={HISTORY_WEEK_PAGER_COPY.thisWeek}
            accessibilityLabel={HISTORY_WEEK_PAGER_COPY.backToThisWeek}
            variant="text"
            size="md"
            disabled={busy}
            onPress={go(onThisWeek)}
            style={{ paddingHorizontal: spacing.md }}
            testID="history-week-this-week"
          />
        </View>
      ) : null}
    </View>
  );
}

function Chevron({
  dir,
  disabled,
  onPress,
}: {
  dir: "prev" | "next";
  disabled: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        dir === "prev"
          ? HISTORY_WEEK_PAGER_COPY.previousWeek
          : HISTORY_WEEK_PAGER_COPY.nextWeek
      }
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      testID={`history-week-${dir}`}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor:
          pressed && !disabled ? colors.surfaceRaised : "transparent",
      })}
    >
      <Symbol
        name={
          (dir === "prev" ? icons.pagePrevious.sf : icons.pageNext.sf) as never
        }
        size={20}
        color={disabled ? colors.edgeStrong : colors.textSecondary}
      />
    </Pressable>
  );
}
