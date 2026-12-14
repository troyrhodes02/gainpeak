import { View } from "react-native";
import { icons } from "@overload/shared/design/icons";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { Symbol } from "../ui/Symbol";
import { Text } from "../ui/Text";
import { fontFamily } from "../ui/theme";
import { useTheme } from "../ui/ThemeProvider";

/**
 * A profile note (Overload 2.0 B design §4 "Notes"; contract `Note`): the
 * raised surface with a 1-point `edge`, the panel radius (16, as the shipped
 * iPhone notes: there is no 14-point token, RD-B-84), a leading map icon in
 * `textSecondary` hidden from VoiceOver, and `callout` words with the first
 * clause bold. A standing note is read where it sits and never announced
 * (design §10).
 */
export function ProfileNote({
  icon,
  strong,
  rest,
  testID,
}: {
  icon: string;
  strong?: string;
  rest: string;
  testID?: string;
}) {
  const { colors, radius, spacing } = useTheme();
  return (
    <View
      testID={testID}
      accessible
      accessibilityLabel={strong ? `${strong} ${rest}` : rest}
      style={{
        flexDirection: "row",
        alignItems: "flex-start",
        gap: spacing.sm + 2,
        paddingHorizontal: spacing.md + 2,
        paddingVertical: spacing.md,
        borderRadius: radius.panel,
        borderWidth: 1,
        borderColor: colors.edge,
        backgroundColor: colors.surfaceRaised,
      }}
    >
      <View style={{ paddingTop: 2 }}>
        <Symbol name={icon as never} size={16} color={colors.textSecondary} />
      </View>
      <Text variant="callout" tone="muted" style={{ flex: 1 }}>
        {strong ? (
          <Text
            variant="callout"
            style={{
              fontFamily: fontFamily.semibold,
              color: colors.foreground,
            }}
          >
            {`${strong} `}
          </Text>
        ) : null}
        {rest}
      </Text>
    </View>
  );
}

/**
 * The owner note under your profile (design §6.1 item 6; RD-B-18; social
 * rule 2): "Only you see Highlights, Blocks and Workouts. Friends see your
 * name, username and bio." with the eye-off icon (`ownerOnly`).
 */
export function OwnerNote() {
  return (
    <ProfileNote
      testID="owner-note"
      icon={icons.ownerOnly.sf}
      strong={PROFILE_COPY.ownerNote.strong}
      rest={PROFILE_COPY.ownerNote.rest}
    />
  );
}
