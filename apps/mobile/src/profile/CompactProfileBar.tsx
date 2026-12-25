import { useEffect, useState } from "react";
import { icons } from "@overload/shared/design/icons";
import { Animated, Easing, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { motion } from "@overload/shared/design/motion";
import { PlaceholderAvatar } from "../ui/Avatar";
import { Text } from "../ui/Text";
import { useTheme } from "../ui/ThemeProvider";
import { HeaderButton } from "./ProfileHeader";

/** The bar's height under the status bar (`p3s-meWorkouts-*`). */
export const COMPACT_BAR_HEIGHT = 56;

/**
 * The compact bar (Overload 2.0 B design §6.1 "Scrolled", §10; RD-B-27;
 * `p3s-meWorkouts-*`; iPhone only): once your header scrolls under the top,
 * a 28-point avatar with its accent ring and your name, centred, and the
 * gear on the right. Floating chrome, so it sits on `glassSolid` with the
 * glass edge: the app adds no blur (RD-4), which is also the Reduce
 * Transparency look. It fades in and out with the `standard` preset, and
 * appears and goes at once under Reduce Motion. While hidden it takes no
 * touches and VoiceOver skips it (the header row's own buttons are there).
 */
export function CompactProfileBar({
  visible,
  name,
  reduceMotion,
  onSettings,
}: {
  visible: boolean;
  name: string;
  reduceMotion: boolean;
  onSettings: () => void;
}) {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const [opacity] = useState(() => new Animated.Value(visible ? 1 : 0));
  useEffect(() => {
    if (reduceMotion) {
      opacity.stopAnimation();
      opacity.setValue(visible ? 1 : 0);
      return;
    }
    Animated.timing(opacity, {
      toValue: visible ? 1 : 0,
      duration: motion.standard.durationMs,
      easing: Easing.bezier(...motion.standard.easing),
      useNativeDriver: true,
    }).start();
  }, [visible, reduceMotion, opacity]);
  return (
    <Animated.View
      testID="compact-profile-bar"
      pointerEvents={visible ? "box-none" : "none"}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? "auto" : "no-hide-descendants"}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        opacity,
        paddingTop: insets.top,
        backgroundColor: colors.glassSolid,
        borderBottomWidth: 1,
        borderBottomColor: colors.glassEdge,
      }}
    >
      <View
        style={{
          height: COMPACT_BAR_HEIGHT,
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: spacing.lg,
          gap: spacing.sm,
        }}
      >
        <View style={{ width: 44 }} />
        <View
          accessible
          accessibilityRole="header"
          accessibilityLabel={name}
          style={{
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: spacing.sm,
          }}
        >
          <PlaceholderAvatar size={28} ring="accent" />
          <Text variant="headline" numberOfLines={1} style={{ flexShrink: 1 }}>
            {name}
          </Text>
        </View>
        <HeaderButton
          symbol={icons.settings.sf}
          label="Settings"
          onPress={onSettings}
        />
      </View>
    </Animated.View>
  );
}
