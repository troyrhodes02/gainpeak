import { Stack } from "expo-router";
import { diagnosticsAvailable } from "../../../diagnostics/availability";
import { useTour } from "../../../tour/TourProvider";
import { stackScreenOptions } from "../../../ui/stackOptions";
import { useTheme } from "../../../ui/ThemeProvider";

/**
 * A4 review: a deep link into Settings or Help still has You underneath, so
 * Back reaches it and a tour started from Help (which goes back to You
 * first, A5 RD-A5-16) always can.
 */
export const unstable_settings = { initialRouteName: "index" };

export default function TabStack() {
  const theme = useTheme();
  // GainPeak 2.0 E6 (RD-E-85): with Reduce Motion on, a tour reopening the
  // Help screens it started from shows them with no push animation.
  const { quietStack } = useTour();
  return (
    <Stack
      screenOptions={{
        ...stackScreenOptions(theme),
        ...(quietStack ? { animation: "none" as const } : {}),
      }}
    >
      {/* Developer builds only: a deep link elsewhere lands on More. */}
      <Stack.Protected guard={diagnosticsAvailable()} redirectTo="/more">
        <Stack.Screen name="diagnostics" />
      </Stack.Protected>
    </Stack>
  );
}
