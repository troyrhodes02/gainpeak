import { Pressable, View } from "react-native";
import { icons } from "@overload/shared/design/icons";
import type { ProfileCountsDto } from "@overload/shared/contracts/profile";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { SOCIAL_COPY } from "@overload/shared/social/copy";
import { YOU_COPY } from "@overload/shared/social/you";
import { CallsFailedLine } from "../insights/CallsFailedLine";
import { TourAnchor } from "../tour/anchors";
import { PlaceholderAvatar } from "../ui/Avatar";
import { Button } from "../ui/Button";
import { useLargeText } from "../ui/dynamic-type";
import { Skeleton } from "../ui/Skeleton";
import { Symbol } from "../ui/Symbol";
import { Text } from "../ui/Text";
import { useTheme } from "../ui/ThemeProvider";

/** Your own fields, as `GET /me` and `GET /me/social` give them. */
export type OwnFields = {
  username: string | null;
  /** Null when not set, or while `GET /me/social` is unknown. */
  displayName: string | null;
  bio: string | null;
  /** Null while `GET /me/social` is unknown: no lock and no "Private profile". */
  discoverable: boolean | null;
};

/** The name line: the display name, `@username`, or "Your profile". */
export function profileName(me: OwnFields): string {
  return (
    me.displayName ??
    (me.username ? `@${me.username}` : PROFILE_COPY.noUsernameName)
  );
}

/**
 * The handle line under the name (design §6.1 item 2; RD-B-17, RD-B-116):
 * "@sam_lifts · Private profile" under a display name, "@sam_lifts" when
 * findable. When the name already is the handle, it is never repeated:
 * "Private profile" alone when hidden from search, nothing when findable.
 * Null with no username (the "Choose a username" link takes the place).
 */
export function handleLineOf(
  me: OwnFields,
): { text: string; spoken: string } | null {
  if (me.username === null) return null;
  const hidden = me.discoverable === false;
  if (me.displayName === null) {
    return hidden
      ? {
          text: PROFILE_COPY.privateProfile,
          spoken: PROFILE_COPY.privateProfileLabel,
        }
      : null;
  }
  return {
    text: PROFILE_COPY.handleLine(me.username, hidden),
    spoken: hidden
      ? `@${me.username}, ${PROFILE_COPY.privateProfileLabel}`
      : `@${me.username}`,
  };
}

/**
 * The header row (design §6.1 item 1; `p3s-me-*`): `@sam_lifts` in
 * `headline` with a lock when hidden from search, or "You" with no username;
 * then the "?" (Help) and the gear (Settings), 44-point round buttons. The
 * handle is the screen's heading (design §10) and carries the tour's
 * `more-header` anchor (spec §11.2).
 */
export function ProfileHandleRow({
  username,
  hidden,
  onHelp,
  onSettings,
}: {
  username: string | null;
  hidden: boolean;
  onHelp: () => void;
  onSettings: () => void;
}) {
  const { colors, spacing } = useTheme();
  const locked = username !== null && hidden;
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: spacing.sm,
      }}
    >
      <View style={{ flex: 1 }}>
        <TourAnchor name="more-header" style={{ alignSelf: "flex-start" }}>
          <View
            accessible
            accessibilityRole="header"
            accessibilityLabel={
              username
                ? locked
                  ? `@${username}, ${PROFILE_COPY.privateProfileLabel}`
                  : `@${username}`
                : YOU_COPY.title
            }
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.xs + 2,
              minHeight: 44,
            }}
          >
            <Text
              variant="headline"
              numberOfLines={1}
              style={{ flexShrink: 1 }}
            >
              {username ? `@${username}` : YOU_COPY.title}
            </Text>
            {locked ? (
              <Symbol
                name={icons.private.sf as never}
                size={12}
                color={colors.textSecondary}
              />
            ) : null}
          </View>
        </TourAnchor>
      </View>
      {/* A5: the tours' Help & guides step points here. */}
      <TourAnchor name="more-help">
        <HeaderButton symbol={icons.help.sf} label="Help" onPress={onHelp} />
      </TourAnchor>
      {/* A4 RD-A4-29: the tour's Settings step points here. */}
      <TourAnchor name="more-settings">
        <HeaderButton
          symbol={icons.settings.sf}
          label="Settings"
          onPress={onSettings}
        />
      </TourAnchor>
    </View>
  );
}

/**
 * A round header button (Help, Settings): 44 points, labelled (A2 design.md
 * §5). The target is the button itself, never a hit slop past its parent's
 * bounds (A6: a hit slop outside the parent is dead).
 */
export function HeaderButton({
  symbol,
  label,
  onPress,
}: {
  symbol: string;
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: pressed ? colors.surfaceInset : colors.surface,
        borderWidth: 1,
        borderColor: colors.edgeStrong,
      })}
    >
      <Symbol name={symbol as never} size={20} color={colors.textSecondary} />
    </Pressable>
  );
}

const COUNT_KEYS = ["workouts", "friends", "goalsReached"] as const;
export type CountKey = (typeof COUNT_KEYS)[number];

/**
 * The three counts (design §6.1, §10): each one button read as "86
 * workouts", the number in `title2` (tabular) over its `caption` label,
 * evenly across the space beside the avatar. Counts are links: Workouts
 * opens the Workouts tab, Friends opens Friends, Goals opens Goals history.
 *
 * GainPeak 2.0 E5b (PROFILE-03; RD-E-82): the third label is **Goals** (the
 * count is still goals reached, and VoiceOver still says "goals reached"),
 * and each label keeps to one line; at accessibility text sizes it may wrap
 * rather than shrink.
 */
export function ProfileCounts({
  counts,
  onPress,
}: {
  counts: ProfileCountsDto;
  onPress: (key: CountKey) => void;
}) {
  const { spacing } = useTheme();
  const large = useLargeText();
  return (
    <View
      testID="profile-counts"
      style={{ flex: 1, flexDirection: "row", gap: spacing.xs }}
    >
      {COUNT_KEYS.map((key) => (
        <Pressable
          key={key}
          testID={`profile-count-${key}`}
          accessibilityRole="button"
          accessibilityLabel={PROFILE_COPY.countLabel(key, counts[key])}
          onPress={() => onPress(key)}
          style={{
            flex: 1,
            minHeight: 44,
            alignItems: "center",
            justifyContent: "center",
            gap: 2,
          }}
        >
          <Text variant="title2" align="center">
            {counts[key]}
          </Text>
          <Text
            variant="caption"
            tone="muted"
            align="center"
            numberOfLines={large ? undefined : 1}
          >
            {PROFILE_COPY.counts[key]}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

/** The counts' loading shape: three blocks that hold their width. */
function CountsSkeleton() {
  const { spacing } = useTheme();
  return (
    <View
      testID="profile-counts-loading"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ flex: 1, flexDirection: "row", gap: spacing.xs }}
    >
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ flex: 1, alignItems: "center", gap: 6 }}>
          <Skeleton width={34} height={24} />
          <Skeleton width={60} height={12} />
        </View>
      ))}
    </View>
  );
}

/**
 * The ProfileHeader (design §6.1 item 2, §6.11; contract §5.2; `p3s-me-*`):
 * your avatar (88, the `accentEdge` ring) beside the three counts, then the
 * name in `title2`, the handle line ("@sam_lifts · Private profile",
 * omitted when the name already is the handle and the profile is
 * findable), or with no username "Choose a username so friends can find
 * you." to Account details; the bio; then Edit profile and Find friends.
 *
 * `counts` null and `countsFailed`: the counts' places stay empty (never
 * zeros) and one line under the name says so, with the summary's one Retry
 * (RD-B-32, RD-B-82). `counts` null otherwise: their skeleton. At
 * accessibility text sizes the counts wrap under the avatar.
 */
export function ProfileHeader({
  me,
  counts,
  countsFailed,
  countsRetrying,
  onRetryCounts,
  onCount,
  onEditProfile,
  onFindFriends,
  onChooseUsername,
  fieldsFailed,
}: {
  me: OwnFields;
  counts: ProfileCountsDto | null;
  countsFailed: boolean;
  countsRetrying: boolean;
  onRetryCounts: () => void;
  onCount: (key: CountKey) => void;
  onEditProfile: () => void;
  onFindFriends: () => void;
  onChooseUsername: () => void;
  /** Your own fields' line, when `GET /me/social` failed (design §8). */
  fieldsFailed?: React.ReactNode;
}) {
  const { spacing } = useTheme();
  const large = useLargeText();
  const handle = handleLineOf(me);
  const countsPart = counts ? (
    <ProfileCounts counts={counts} onPress={onCount} />
  ) : countsFailed ? null : (
    <CountsSkeleton />
  );
  return (
    <View testID="profile-header" style={{ gap: spacing.md }}>
      <View
        style={{
          flexDirection: large ? "column" : "row",
          alignItems: large ? "flex-start" : "center",
          gap: spacing.lg,
        }}
      >
        <PlaceholderAvatar size={88} ring="accent" />
        {countsPart ? (
          <View style={{ flex: large ? undefined : 1, alignSelf: "stretch" }}>
            {countsPart}
          </View>
        ) : null}
      </View>
      <View style={{ gap: 2 }}>
        <Text variant="title2">{profileName(me)}</Text>
        {handle ? (
          <Text
            testID="profile-handle-line"
            variant="callout"
            tone="muted"
            accessibilityLabel={handle.spoken}
          >
            {handle.text}
          </Text>
        ) : null}
        {me.username === null ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={PROFILE_COPY.chooseUsername}
            onPress={onChooseUsername}
            // A 44-point target around the one line (RD-B-83), as padding:
            // a hit slop past the parent's bounds would be dead (A6).
            style={{ minHeight: 44, justifyContent: "center" }}
          >
            <Text variant="callout" tone="primary" weight="medium">
              {PROFILE_COPY.chooseUsername}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {fieldsFailed}
      {countsFailed ? (
        <CallsFailedLine
          testID="counts-failed"
          message={PROFILE_COPY.countsFailed}
          retrying={countsRetrying}
          onRetry={onRetryCounts}
        />
      ) : null}
      {me.bio ? <Text variant="callout">{me.bio}</Text> : null}
      <View
        style={{
          flexDirection: large ? "column" : "row",
          gap: spacing.sm + 2,
        }}
      >
        <View style={{ flex: large ? undefined : 1 }}>
          <Button
            label={SOCIAL_COPY.editProfile}
            icon={icons.edit.sf as never}
            variant="secondary"
            size="md"
            onPress={onEditProfile}
          />
        </View>
        <View style={{ flex: large ? undefined : 1 }}>
          <Button
            label={PROFILE_COPY.findFriends}
            icon={icons.addFriend.sf as never}
            variant="secondary"
            size="md"
            onPress={onFindFriends}
          />
        </View>
      </View>
    </View>
  );
}
