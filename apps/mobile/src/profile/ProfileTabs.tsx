import { Pressable, View } from "react-native";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { useLargeText } from "../ui/dynamic-type";
import { haptic } from "../ui/haptics";
import { Symbol } from "../ui/Symbol";
import { Text } from "../ui/Text";
import { tabRole, tabRowRole } from "../ui/tab-roles";
import { useTheme } from "../ui/ThemeProvider";
import {
  PROFILE_TAB_ICON,
  PROFILE_TABS,
  type ProfileTab,
} from "./profile-model";

/**
 * Highlights · Blocks · Workouts (Overload 2.0 B design §4 "Tabs", §6.1
 * item 4, §10; RD-B-25; `p3s-me-*`): tabs with their map icons, each a
 * third of the width in a 46-point strip. Balanced (GainPeak E3, design.md
 * §7 rule 4): the selected tab is an `accentSoft` pill with its icon and
 * label in `accentText`, no underline and no ring; the others
 * `textSecondary`; a hairline `edge` under the strip.
 *
 * Roles (A6 RD-A6-117): on iOS a tab is a button with `selected` inside a
 * `tabbar`, because React Native 0.88 gives `tab` and `tablist` no iOS trait;
 * Android keeps `tab` and `tablist`. The choice is screen state, kept across
 * a push and pop. No slide: the change is instant, which is also Reduce
 * Motion's look.
 *
 * At accessibility text sizes (`useLargeText`, A6 RD-A6-31) each tab stacks
 * its icon above its label, and the label wraps rather than truncate
 * (design §10; RD-B-115): "Highlights" at the largest size takes two lines
 * in a third of the width instead of "Highli…".
 */
export function ProfileTabs({
  value,
  onChange,
}: {
  value: ProfileTab;
  onChange: (tab: ProfileTab) => void;
}) {
  const { colors, radius, spacing } = useTheme();
  const large = useLargeText();
  return (
    <View
      testID="profile-tabs"
      accessibilityRole={tabRowRole()}
      accessibilityLabel={PROFILE_COPY.tabsLabel}
      style={{
        flexDirection: "row",
        borderBottomWidth: 1,
        borderBottomColor: colors.edge,
      }}
    >
      {PROFILE_TABS.map((tab) => {
        const on = tab === value;
        const label = PROFILE_COPY.tabs[tab];
        return (
          <Pressable
            key={tab}
            testID={`profile-tab-${tab}`}
            accessibilityRole={tabRole()}
            accessibilityLabel={label}
            accessibilityState={{ selected: on }}
            onPress={() => {
              if (on) return;
              void haptic.selection();
              onChange(tab);
            }}
            style={{
              flex: 1,
              minHeight: 46,
              paddingVertical: 1,
              alignItems: "stretch",
              justifyContent: "center",
            }}
          >
            <View
              style={{
                flexGrow: 1,
                minHeight: 44,
                borderRadius: radius.full,
                paddingHorizontal: spacing.xs,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: on ? colors.accentSoft : "transparent",
              }}
            >
              <View
                testID="profile-tab-content"
                style={{
                  flexDirection: large ? "column" : "row",
                  alignItems: "center",
                  gap: large ? spacing.xxs : spacing.sm,
                  paddingVertical: large ? spacing.sm : 0,
                  maxWidth: "100%",
                }}
              >
                <Symbol
                  name={PROFILE_TAB_ICON[tab] as never}
                  size={17}
                  color={on ? colors.primaryText : colors.textSecondary}
                />
                <Text
                  variant="bodyStrong"
                  align="center"
                  style={{
                    color: on ? colors.primaryText : colors.textSecondary,
                    flexShrink: 1,
                  }}
                >
                  {label}
                </Text>
              </View>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
