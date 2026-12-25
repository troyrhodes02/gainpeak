import { useState } from "react";
import { icons } from "@overload/shared/design/icons";
import { View } from "react-native";
import type { AchievementDto } from "@overload/shared/contracts/profile";
import {
  achievementDateLine,
  achievementLabel,
  achievementTitle,
} from "@overload/shared/profile/achievements";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { GroupedList } from "../ui/GroupedList";
import { SectionLabel } from "../ui/SectionLabel";
import { useTheme } from "../ui/ThemeProvider";
import { useWeightUnit } from "../units/weight-unit";
import {
  ACHIEVEMENTS_SHOWN,
  achievementHref,
  achievementKey,
} from "./profile-model";
import { ProfileRow } from "./ProfileRow";

/**
 * ACHIEVEMENTS (Overload 2.0 B design §6.3; RD-B-8): quiet rows, newest
 * first, five shown and "Show all (N)" expanding the rest in place. Each row
 * has the medal tile (`achievement`), a title and a date line, and is read
 * as "100 workouts, reached Nov 20". A first workout opens its record, a
 * reached goal Goals history, a finished block the block; a workout
 * milestone opens nothing and has no chevron. Omitted when there are none.
 * No art, no progress toward the next one, no streak.
 */
export function Achievements({
  achievements,
  todayIso,
  onOpen,
}: {
  achievements: readonly AchievementDto[];
  todayIso: string;
  onOpen: (href: string) => void;
}) {
  const { spacing } = useTheme();
  // Weight Units: records in the account's unit.
  const unit = useWeightUnit();
  const [all, setAll] = useState(false);
  if (achievements.length === 0) return null;
  const more = achievements.length > ACHIEVEMENTS_SHOWN && !all;
  const shown = all ? achievements : achievements.slice(0, ACHIEVEMENTS_SHOWN);
  return (
    <View testID="achievements" style={{ gap: spacing.sm }}>
      <SectionLabel
        action={
          more
            ? {
                label: PROFILE_COPY.showAll(achievements.length),
                onPress: () => setAll(true),
              }
            : undefined
        }
      >
        {PROFILE_COPY.achievements}
      </SectionLabel>
      <GroupedList>
        {shown.map((a) => {
          const href = achievementHref(a);
          return (
            <ProfileRow
              key={achievementKey(a)}
              testID="achievement-row"
              iconTile={icons.achievement.sf}
              title={achievementTitle(a, unit)}
              subtitle={achievementDateLine(a, todayIso)}
              accessibilityLabel={achievementLabel(a, todayIso, unit)}
              onPress={href ? () => onOpen(href) : undefined}
            />
          );
        })}
      </GroupedList>
    </View>
  );
}
