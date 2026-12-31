import { ScrollView } from "react-native";
import { router, Stack } from "expo-router";
import { Button } from "../ui/Button";
import { reportHref } from "../social/ReportScreen";
import { useTargetPreview } from "../api/sharing";
import { useTheme } from "../ui/ThemeProvider";
import { previewState } from "./PreviewStates";
import { SharedPreviewContent } from "./SharedPreviewContent";

/**
 * M3 Shared workout (Pitch 27 design §15): what someone sent — the kind in
 * words, the exercises in order with their sets (and rep ranges for a
 * template) — and ONE explicit next step for its kind. Opening it writes
 * nothing. An unknown code and an unavailable share say so plainly.
 */
export function SharedWorkoutScreen({ code }: { code: string }) {
  const { colors, spacing } = useTheme();
  const query = useTargetPreview({ code });
  const p = query.data?.status === "live" ? query.data : null;

  const body = (() => {
    const state = previewState(code, query);
    if (state || !p) return state;
    return (
      <>
        <SharedPreviewContent target={{ code }} p={p} />
        {/* Launch readiness (GAIN-377): a link someone else made. */}
        {!p.isOwn ? (
          <Button
            label="Report this"
            variant="text"
            onPress={() => router.push(reportHref("share_link", code))}
          />
        ) : null}
      </>
    );
  })();

  return (
    <>
      <Stack.Screen options={{ title: "Shared workout" }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
      >
        {body}
      </ScrollView>
    </>
  );
}
