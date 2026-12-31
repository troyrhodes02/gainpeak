import { Text as RNText } from "react-native";
import { router } from "expo-router";
import { SAFETY_LEARN_MORE, SAFETY_LINE } from "@overload/shared/legal/safety";
import { Text } from "../ui/Text";
import { useTheme } from "../ui/ThemeProvider";
import { HELP_HOME } from "./help-model";

/**
 * The training-safety line on a page (Launch readiness GAIN-379; design §8):
 * once under a page's calls, never on set rows or as a banner. "Learn more"
 * opens the how-calls-work article.
 */
export function SafetyNote() {
  const { colors } = useTheme();
  return (
    <Text testID="safety-note" size="sm" tone="muted">
      {SAFETY_LINE}{" "}
      <RNText
        accessibilityRole="link"
        onPress={() => router.push(`${HELP_HOME}/how-calls-work`)}
        style={{ color: colors.primaryText }}
        suppressHighlighting
      >
        {SAFETY_LEARN_MORE}
      </RNText>
    </Text>
  );
}
