import { ScrollView, type ScrollViewProps } from "react-native";
import { useTheme } from "./ThemeProvider";

/**
 * A keyboard-aware scroll view for account forms (design §8): the focused
 * field and the primary button stay reachable above the keyboard and above
 * the floating tab bar, and tapping outside a field dismisses it.
 *
 * It is the screen's root scroll view, like every other in-tab form
 * (New goal, Cardio, New exercise, the plan builder), so UIKit computes
 * one bottom inset from the safe area, the tab bar and the keyboard
 * together (GAIN-385):
 * - `contentInsetAdjustmentBehavior="automatic"` adds the home indicator,
 *   and the tab bar on tab stacks. No manual safe-area padding is added on
 *   top, which would count the home indicator twice.
 * - `automaticallyAdjustKeyboardInsets` adds the part of the keyboard that
 *   covers the scroll view. A KeyboardAvoidingView around a nested scroll
 *   view measured that overlap on its own and fell short, so the last
 *   control (Profile's Save) stayed half under the keyboard.
 */
export function FormScreen({
  children,
  contentContainerStyle,
  style,
  ...rest
}: ScrollViewProps & { children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      contentInsetAdjustmentBehavior="automatic"
      automaticallyAdjustKeyboardInsets
      style={[{ flex: 1, backgroundColor: theme.colors.background }, style]}
      contentContainerStyle={[
        { padding: theme.spacing.lg, gap: theme.spacing.lg },
        contentContainerStyle,
      ]}
      {...rest}
    >
      {children}
    </ScrollView>
  );
}
