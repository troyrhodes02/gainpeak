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
 * item 4, §10; RD-B-25; `p3s-me-*`): underline tabs with their map icons,
 * each a third of the width and 46 points tall. The selected tab is `text`
 * with a 2-point `accent` underline; the others `textSecondary`; a hairline
 * `edge` under the strip.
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
  const { colors, spacing } = useTheme();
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
              paddingHorizontal: spacing.xs,
              alignItems: "center",
              justifyContent: "center",
              // The underline sits on the strip's hairline.
              marginBottom: -1,
              borderBottomWidth: 2,
              borderBottomColor: on ? colors.primary : "transparent",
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
                color={on ? colors.foreground : colors.textSecondary}
              />
              <Text
                variant="bodyStrong"
                align="center"
                style={{
                  color: on ? colors.foreground : colors.textSecondary,
                  flexShrink: 1,
                }}
              >
                {label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
