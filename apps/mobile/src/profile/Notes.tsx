import { Pressable, View } from "react-native";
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
  action,
  testID,
}: {
  icon: string;
  strong?: string;
  rest: string;
  /**
   * One text link under the words (Overload 2.0 B design §6.6: "Change in
   * Profile & privacy"), its own 44-point button for VoiceOver.
   */
  action?: { label: string; onPress: () => void };
  testID?: string;
}) {
  const { colors, radius, spacing } = useTheme();
  const words = strong ? `${strong} ${rest}` : rest;
  return (
    <View
      testID={testID}
      // With a link, the note is a container so VoiceOver reaches the link;
      // the words stay one element.
      accessible={!action}
      accessibilityLabel={action ? undefined : words}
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
      <View style={{ flex: 1 }}>
        <Text
          variant="callout"
          tone="muted"
          accessible={!!action}
          accessibilityLabel={action ? words : undefined}
        >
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
        {action ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={action.label}
            onPress={action.onPress}
            style={{
              minHeight: 44,
              justifyContent: "center",
              alignSelf: "flex-start",
              marginVertical: -spacing.sm,
            }}
          >
            <Text
              variant="callout"
              tone="primary"
              style={{ fontFamily: fontFamily.semibold }}
            >
              {action.label}
            </Text>
          </Pressable>
        ) : null}
      </View>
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

/**
 * The privacy line on a person's profile (design §6.8 item 8; `p3s-friend-*`):
 * "**Jordan Lee's training stays private.** Friends see a name, username
 * and bio. …", the name as they typed it or `@username` (RD-B-21), with the
 * lock. Nothing about their settings (RD-B-14).
 */
export function PrivacyNote({ name }: { name: string }) {
  const line = PROFILE_COPY.privacyLine(name);
  return (
    <ProfileNote
      testID="privacy-note"
      icon={icons.private.sf}
      strong={line.strong}
      rest={line.rest}
    />
  );
}

/**
 * A relationship's own note (design §6.9; RD-B-14): their request
 * ("{Name} wants to be friends. Accepting shares nothing about your
 * training."), or your block ("**You blocked this account.** {Name} can't
 * find you, …"). Neither says anything about the other person's settings.
 */
export function RelationshipNote({
  kind,
  name,
}: {
  kind: "incoming" | "blocked";
  name: string;
}) {
  if (kind === "incoming") {
    return (
      <ProfileNote
        testID="incoming-note"
        icon={icons.addFriend.sf}
        rest={PROFILE_COPY.incomingNote(name)}
      />
    );
  }
  const note = PROFILE_COPY.blockedNote(name);
  return (
    <ProfileNote
      testID="blocked-note"
      icon={icons.blockedPerson.sf}
      strong={note.strong}
      rest={note.rest}
    />
  );
}
