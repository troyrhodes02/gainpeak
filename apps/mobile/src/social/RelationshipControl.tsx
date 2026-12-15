import { useRef, useState } from "react";
import { ActionSheetIOS, Alert, Pressable, View } from "react-native";
import { icons } from "@overload/shared/design/icons";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import {
  SOCIAL_COPY,
  type RelationshipValue,
} from "@overload/shared/social/copy";
import { ApiError } from "../api/errors";
import { useRelationship, type RelationshipOp } from "../api/social";
import { Button, buttonAppearance } from "../ui/Button";
import { HeaderCapsule } from "../ui/HeaderCapsule";
import { haptic } from "../ui/haptics";
import { Symbol } from "../ui/Symbol";
import { Text } from "../ui/Text";
import { useLargeText } from "../ui/dynamic-type";
import { useTheme } from "../ui/ThemeProvider";
import { changeFailureMessage } from "../workout/messages";
import { focusBack, type FocusTarget } from "./PersonRow";

/** The relationship states a person's profile draws (design §6.9). */
export type ProfileRelationship = Exclude<RelationshipValue, "self">;

/** A confirmed write: Remove friend or Block, in the shipped words. */
type Confirmable = "end" | "block";

function confirmWords(op: Confirmable, username: string) {
  return op === "end"
    ? {
        title: SOCIAL_COPY.removeFriendTitle(username),
        body: SOCIAL_COPY.removeFriendBody,
        action: SOCIAL_COPY.removeFriend,
      }
    : {
        title: SOCIAL_COPY.blockTitle(username),
        body: SOCIAL_COPY.blockBody,
        action: "Block",
      };
}

/** A refusal in the server's words, or the shipped generic line. */
export function relationshipFailure(error: unknown): string {
  return error instanceof ApiError && error.code !== "internal_error"
    ? error.message
    : changeFailureMessage(error, "do that");
}

/**
 * The shipped relationship writes for one person (`useRelationship`), with
 * the confirmations of design §6.9 and §8: Remove friend and Block ask
 * first in the shipped words; Accept, Decline, Add, Cancel request and
 * Unblock don't. The bearer token decides who acts; the username only
 * selects the other person. A refusal is the shipped message (the screen's
 * Banner, which VoiceOver hears); success refreshes the profile, the lists
 * and the badge (every write invalidates `["social"]`). When a confirmation
 * closes, VoiceOver focus goes back to the control it came from (RD-B-94).
 */
export function usePersonActions(
  username: string,
  onFailure: (message: string | null) => void,
) {
  const rel = useRelationship();
  const run = (
    op: RelationshipOp,
    from?: React.RefObject<FocusTarget | null>,
  ) => {
    onFailure(null);
    rel
      .mutateAsync({ op, username })
      .then(() => void haptic.light())
      .catch((error: unknown) => {
        void haptic.warning();
        onFailure(relationshipFailure(error));
      })
      .finally(() => {
        if (from) focusBack(from);
      });
  };
  const confirm = (
    op: Confirmable,
    from: React.RefObject<FocusTarget | null>,
  ) => {
    const words = confirmWords(op, username);
    Alert.alert(words.title, words.body, [
      {
        text: PROFILE_COPY.cancel,
        style: "cancel",
        onPress: () => focusBack(from),
      },
      {
        text: words.action,
        style: "destructive",
        onPress: () => run(op, from),
      },
    ]);
  };
  return { run, confirm, busy: rel.isPending };
}

/**
 * "Friends ▾" and "Requested ▾" (design §6.9; `p3s-friend-*`,
 * `p3s-states-*` frame 2): a secondary button with its leading icon and the
 * menu glyph, opening an action sheet.
 */
function MenuButton({
  label,
  icon,
  hint,
  disabled,
  onPress,
  buttonRef,
}: {
  label: string;
  icon: string;
  hint: string;
  disabled: boolean;
  onPress: () => void;
  buttonRef: React.RefObject<FocusTarget | null>;
}) {
  const theme = useTheme();
  const { radius, spacing } = theme;
  return (
    <Pressable
      ref={buttonRef}
      testID="relationship-menu"
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => {
        const look = buttonAppearance(theme, "secondary", {
          pressed,
          disabled,
        });
        return {
          flex: 1,
          minHeight: theme.primaryButtonHeight,
          paddingHorizontal: spacing.md,
          borderRadius: radius.full,
          borderWidth: 1,
          borderColor: theme.colors.edgeStrong,
          backgroundColor: look.background,
          alignItems: "center",
          justifyContent: "center",
        };
      }}
    >
      {({ pressed }) => {
        const fg = buttonAppearance(theme, "secondary", {
          pressed,
          disabled,
        }).label;
        return (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.sm,
              maxWidth: "100%",
            }}
          >
            <Symbol name={icon as never} size={17} color={fg} />
            <Text weight="medium" style={{ color: fg, flexShrink: 1 }}>
              {label}
            </Text>
            <Symbol name={icons.menuOpen.sf as never} size={12} color={fg} />
          </View>
        );
      }}
    </Pressable>
  );
}

/**
 * A person's two controls (design §6.8 item 6, §6.9; `p3s-friend-*`,
 * `p3s-states-*` frames 1–3), two equal buttons:
 *
 * - Friends: "Friends ▾" (Remove friend, Block; both confirm) and Send a
 *   workout, primary.
 * - Their request: Accept (primary) and Decline replace both.
 * - Your request: "Requested ▾" (Cancel request, Block) and Send a workout,
 *   secondary.
 * - None: Add friend and Send a workout, secondary.
 * - You blocked them: Unblock, full width; no Send.
 *
 * Send a workout is always enabled where it is shown: nothing here knows
 * whether the person accepts workouts from you, and nothing reads it. The
 * shipped refusal appears only after a confirmed send (RD-B-42). It takes
 * only the username and the relationship (RD-B-61). At accessibility text
 * sizes the two buttons stack (design §10).
 */
export function RelationshipControl({
  username,
  relationship,
  onSend,
  onFailure,
}: {
  username: string;
  relationship: ProfileRelationship;
  onSend: () => void;
  onFailure: (message: string | null) => void;
}) {
  const { spacing } = useTheme();
  const large = useLargeText();
  const { run, confirm, busy } = usePersonActions(username, onFailure);
  const menuRef = useRef<FocusTarget | null>(null);
  const sendRef = useRef<FocusTarget | null>(null);

  const openMenu = (kind: "friends" | "requested") => {
    const first =
      kind === "friends" ? SOCIAL_COPY.removeFriend : SOCIAL_COPY.cancelRequest;
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: `@${username}`,
        options: [first, SOCIAL_COPY.block(username), PROFILE_COPY.cancel],
        destructiveButtonIndex: 1,
        cancelButtonIndex: 2,
      },
      (index) => {
        if (index === 0) {
          if (kind === "friends") confirm("end", menuRef);
          else run("end", menuRef);
          return;
        }
        if (index === 1) {
          confirm("block", menuRef);
          return;
        }
        focusBack(menuRef);
      },
    );
  };

  const send = (primary: boolean) => (
    <Button
      ref={sendRef}
      testID="send-a-workout"
      label={SOCIAL_COPY.sendWorkout}
      icon={icons.send.sf as never}
      variant={primary ? "primary" : "secondary"}
      numberOfLines={2}
      onPress={onSend}
      style={{ flex: large ? undefined : 1 }}
    />
  );
  const half = { flex: large ? undefined : 1 } as const;

  let controls: React.ReactNode;
  if (relationship === "friends") {
    controls = (
      <>
        <MenuButton
          label={PROFILE_COPY.friendsMenu}
          icon={icons.friends.sf}
          hint={`${SOCIAL_COPY.removeFriend} or block`}
          disabled={busy}
          onPress={() => openMenu("friends")}
          buttonRef={menuRef}
        />
        {send(true)}
      </>
    );
  } else if (relationship === "incoming") {
    controls = (
      <>
        <Button
          label={SOCIAL_COPY.accept}
          icon={icons.addFriend.sf as never}
          disabled={busy}
          onPress={() => run("accept")}
          style={half}
        />
        <Button
          label={SOCIAL_COPY.decline}
          variant="secondary"
          disabled={busy}
          onPress={() => run("decline")}
          style={half}
        />
      </>
    );
  } else if (relationship === "outgoing") {
    controls = (
      <>
        <MenuButton
          label={PROFILE_COPY.requestedMenu}
          icon={icons.requested.sf}
          hint={`${SOCIAL_COPY.cancelRequest} or block`}
          disabled={busy}
          onPress={() => openMenu("requested")}
          buttonRef={menuRef}
        />
        {send(false)}
      </>
    );
  } else if (relationship === "blocked") {
    controls = (
      <Button
        label={SOCIAL_COPY.unblock}
        variant="secondary"
        disabled={busy}
        onPress={() => run("unblock")}
        style={{ flex: 1 }}
      />
    );
  } else {
    controls = (
      <>
        <Button
          label={SOCIAL_COPY.addFriend}
          icon={icons.addFriend.sf as never}
          variant="secondary"
          disabled={busy}
          onPress={() => run("request")}
          style={half}
        />
        {send(false)}
      </>
    );
  }

  return (
    <View
      testID="relationship-control"
      style={{
        flexDirection: large ? "column" : "row",
        alignItems: large ? "stretch" : "center",
        gap: spacing.sm + 2,
      }}
    >
      {controls}
    </View>
  );
}

/**
 * The profile header's "···" (design §6.8 item 1, §6.9; RD-B-85): Block in
 * every resolved state but blocked (confirmed in the shipped words), and
 * Unblock when you blocked them. A 44-point capsule named "More actions".
 */
export function PersonMenu({
  username,
  relationship,
  onFailure,
}: {
  username: string;
  relationship: ProfileRelationship;
  onFailure: (message: string | null) => void;
}) {
  const { run, confirm, busy } = usePersonActions(username, onFailure);
  const ref = useRef<FocusTarget | null>(null);
  const [open, setOpen] = useState(false);
  return (
    <HeaderCapsule
      ref={ref}
      testID="person-menu"
      icon={icons.moreActions.sf as never}
      label={PROFILE_COPY.moreActions}
      showLabel={false}
      onPress={() => {
        if (busy || open) return;
        setOpen(true);
        const blocked = relationship === "blocked";
        const label = blocked
          ? SOCIAL_COPY.unblock
          : SOCIAL_COPY.block(username);
        ActionSheetIOS.showActionSheetWithOptions(
          {
            title: `@${username}`,
            options: [label, PROFILE_COPY.cancel],
            destructiveButtonIndex: blocked ? undefined : 0,
            cancelButtonIndex: 1,
          },
          (index) => {
            setOpen(false);
            if (index !== 0) {
              focusBack(ref);
              return;
            }
            if (blocked) run("unblock", ref);
            else confirm("block", ref);
          },
        );
      }}
    />
  );
}
