import { View } from "react-native";
import type { WorkoutArchiveRowDto } from "@overload/shared/contracts/history";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { ArchiveRow } from "../history/WorkoutArchiveSection";
import { Button } from "../ui/Button";
import { Surface } from "../ui/Surface";
import { Text } from "../ui/Text";
import { useTheme } from "../ui/ThemeProvider";
import { ViewAllRow } from "./ViewAllRow";

/**
 * You → Workouts (GainPeak 2.0 E5b, PROFILE-02; design.md §10.4,
 * preview.tsx §4; RD-E-72, RD-E-78): the four most recent finished workouts
 * (`GET /me/profile-recent`) as rows — session, gym, date and sets, the same
 * row History's All workouts draws — each opening the workout in the You
 * stack, then a quiet **View workout history ›** row to History, which owns
 * the full archive with its pages and filters. The month grid and "Show
 * {month}" are gone. With nothing ever finished: "Finished workouts show
 * here." with Go to Today. Owner-only: a friend's profile never shows it.
 */
export function RecentWorkouts({
  workouts,
  todayIso,
  onOpenWorkout,
  onHistory,
  onToday,
}: {
  workouts: readonly WorkoutArchiveRowDto[];
  todayIso: string;
  onOpenWorkout: (loggedSessionId: string) => void;
  onHistory: () => void;
  onToday: () => void;
}) {
  if (workouts.length === 0) return <NeverFinished onToday={onToday} />;
  return (
    <Surface
      testID="workouts-panel"
      padded={false}
      accessibilityLabel={PROFILE_COPY.recentWorkouts}
    >
      {workouts.map((w, i) => (
        <ArchiveRow
          key={w.loggedSessionId}
          row={w}
          first={i === 0}
          today={todayIso}
          onPress={() => onOpenWorkout(w.loggedSessionId)}
        />
      ))}
      <ViewAllRow
        testID="view-workout-history"
        label={PROFILE_COPY.viewWorkoutHistory}
        hint="Opens History"
        onPress={onHistory}
      />
    </Surface>
  );
}

function NeverFinished({ onToday }: { onToday: () => void }) {
  const { spacing } = useTheme();
  return (
    <View
      testID="workouts-empty"
      style={{
        alignItems: "center",
        gap: spacing.md + 2,
        paddingVertical: spacing.xl,
        paddingHorizontal: spacing.sm,
      }}
    >
      <Text variant="callout" tone="muted" align="center">
        {PROFILE_COPY.workoutsEmpty}
      </Text>
      <Button label={PROFILE_COPY.goToToday} size="md" onPress={onToday} />
    </View>
  );
}
