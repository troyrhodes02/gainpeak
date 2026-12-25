import { LOCK_COPY } from "@overload/shared/entitlements/copy";
import { Pressable, View } from "react-native";
import { icons } from "@overload/shared/design/icons";
import { haptic } from "./haptics";
import { Symbol } from "./Symbol";
import { Text } from "./Text";
import { tabRole, tabRowRole } from "./tab-roles";
import { useTheme } from "./ThemeProvider";

/**
 * A two-or-three-way switch, as iOS's segmented control (Pitch 21h design L1:
 * All / Favorites). Each segment is a tab with its selected state; on iOS
 * that is a button in a tab bar, because React Native gives `tab` and
 * `tablist` no iOS trait (A6 §10.2 item 5, RD-A6-30, RD-A6-117). VoiceOver
 * reaches each segment on its own and does not speak the group's `label`;
 * it is kept for Android, where TalkBack reads the tab list. Each segment's
 * touch area is its Pressable, 44 points tall: the track's 2-point padding
 * is the Pressable's own, around the 40-point face that is drawn, so the
 * control looks as before and every point of it answers a tap.
 *
 * Balanced (GainPeak design.md §7 rule 4): the track is the raised surface,
 * and the selected segment is the `accentSoft` fill with its label in
 * `accentText`, with no ring and no glow.
 */
/** The track's inset around the drawn segments. */
const TRACK_PADDING = 2;

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  busy = false,
}: {
  label: string;
  /**
   * `locked` (Overload 2.0 A4 RD-A4-9): a Pro segment the server withheld.
   * It shows a lock, reads "part of Pro", and can still be chosen, so the
   * card says what it holds instead of a number.
   */
  options: readonly {
    value: T;
    label: string;
    locked?: boolean;
    /**
     * What VoiceOver says for this segment, where the group's own label is
     * never spoken (Overload 2.0 C design §10: "New best sets, shown to:
     * Only me"). The visible label otherwise.
     */
    accessibilityLabel?: string;
  }[];
  value: T;
  onChange: (value: T) => void;
  /**
   * A save of this choice is in flight (Overload 2.0 C, design §6.1;
   * RD-C-54): every segment is disabled and busy, a press does nothing, and
   * the chosen segment's label dims to secondary text until it settles.
   */
  busy?: boolean;
}) {
  const { colors, radius, spacing, controlHeight } = useTheme();
  return (
    <View
      accessibilityRole={tabRowRole()}
      accessibilityLabel={label}
      style={{
        flexDirection: "row",
        backgroundColor: colors.secondary,
        borderRadius: radius.lg,
      }}
    >
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole={tabRole()}
            accessibilityLabel={
              o.locked
                ? `${o.label}${LOCK_COPY.spokenSuffix}`
                : (o.accessibilityLabel ?? o.label)
            }
            accessibilityState={
              busy
                ? { selected: on, disabled: true, busy: true }
                : { selected: on }
            }
            disabled={busy}
            onPress={() => {
              if (on || busy) return;
              void haptic.selection();
              onChange(o.value);
            }}
            style={{
              flex: 1,
              minHeight: controlHeight.touchMin,
              paddingVertical: TRACK_PADDING,
              paddingLeft: i === 0 ? TRACK_PADDING : 0,
              paddingRight: i === options.length - 1 ? TRACK_PADDING : 0,
            }}
          >
            <View
              testID={`segment-face-${o.value}`}
              style={{
                flexGrow: 1,
                minHeight: controlHeight.touchMin - 2 * TRACK_PADDING,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: spacing.xs,
                borderRadius: radius.md,
                paddingHorizontal: spacing.sm,
                // The Balanced selection: `accentSoft`, no ring (design.md
                // §7 rule 4).
                backgroundColor: on ? colors.segmentSelected : "transparent",
              }}
            >
              {o.locked ? (
                <Symbol
                  name={icons.locked.sf as never}
                  size={12}
                  color={on && !busy ? colors.accentText : colors.textSecondary}
                />
              ) : null}
              <Text
                size="sm"
                weight="medium"
                tone={on && !busy ? "primary" : "muted"}
              >
                {o.label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
