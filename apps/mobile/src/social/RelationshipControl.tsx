import { useCallback, useEffect, useRef, useState } from "react";
import { ActionSheetIOS, Alert, Pressable, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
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
import { reportHref } from "./ReportScreen";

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
        // No shared word for the action (RD-B-131): the web's and the
        // shipped invitation screen's literal.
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
 * and the badge (every write invalidates `["social"]`).
 *
 * Focus (RD-B-94, RD-B-123, RD-B-129): when a confirmation is cancelled or
 * a write is refused, VoiceOver goes back to the control it came from; when
 * a write succeeds, `takeReplaced()` answers true once, so the profile's
 * control can move focus to the button that replaced the one pressed. One instance is shared
 * by everything on a profile (the "···" menu and the main control), so
 * `busy` disables all of them while any write runs.
 */
export function usePersonActions(
  username: string,
  onFailure: (message: string | null) => void,
) {
  const rel = useRelationship();
  const replaced = useRef(false);
  const run = (
    op: RelationshipOp,
    from?: React.RefObject<FocusTarget | null>,
  ): Promise<boolean> => {
    onFailure(null);
    return rel
      .mutateAsync({ op, username })
      .then(() => {
        void haptic.light();
        replaced.current = true;
        return true;
      })
      .catch((error: unknown) => {
        void haptic.warning();
        onFailure(relationshipFailure(error));
        if (from) focusBack(from);
        return false;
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
        onPress: () => void run(op, from),
      },
    ]);
  };
  /** The write in flight, for its button's spinner. */
  const pending: RelationshipOp | null = rel.isPending
    ? (rel.variables?.op ?? null)
    : null;
  /** True once after a successful write (then false until the next). */
  const takeReplaced = useCallback(() => {
    const was = replaced.current;
    replaced.current = false;
    return was;
  }, []);
  return { run, confirm, busy: rel.isPending, pending, takeReplaced };
}

export type PersonActions = ReturnType<typeof usePersonActions>;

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
  large,
}: {
  label: string;
  icon: string;
  hint: string;
  disabled: boolean;
  onPress: () => void;
  buttonRef: React.RefObject<FocusTarget | null>;
  /** Accessibility text sizes: the controls stack, so no flex share. */
  large: boolean;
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
          flex: large ? undefined : 1,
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
  actions,
  onSend,
}: {
  username: string;
  relationship: ProfileRelationship;
  /** The profile's one write state, shared with the "···" menu. */
  actions: PersonActions;
  onSend: () => void;
}) {
  const { spacing } = useTheme();
  const large = useLargeText();
  const { run, confirm, busy, pending, takeReplaced } = actions;
  // The first control of every state: where focus lands after a write
  // replaces the button that was pressed (RD-B-129).
  const leadRef = useRef<FocusTarget | null>(null);
  const sendRef = useRef<FocusTarget | null>(null);
  const sending = useRef(false);

  useEffect(() => {
    if (takeReplaced()) focusBack(leadRef);
  }, [relationship, takeReplaced]);

  // Back from the send sheet (× or a swipe, or Done after sending):
  // VoiceOver returns to Send a workout (RD-B-123, RD-B-128).
  useFocusEffect(
    useCallback(() => {
      if (!sending.current) return;
      sending.current = false;
      focusBack(sendRef);
    }, []),
  );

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
          if (kind === "friends") confirm("end", leadRef);
          else void run("end", leadRef);
          return;
        }
        if (index === 1) {
          confirm("block", leadRef);
          return;
        }
        focusBack(leadRef);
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
      onPress={() => {
        sending.current = true;
        onSend();
      }}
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
          buttonRef={leadRef}
          large={large}
        />
        {send(true)}
      </>
    );
  } else if (relationship === "incoming") {
    controls = (
      <>
        <Button
          ref={leadRef}
          label={SOCIAL_COPY.accept}
          icon={icons.addFriend.sf as never}
          disabled={busy}
          loading={pending === "accept"}
          onPress={() => void run("accept", leadRef)}
          style={half}
        />
        <Button
          label={SOCIAL_COPY.decline}
          variant="secondary"
          disabled={busy}
          loading={pending === "decline"}
          onPress={() => void run("decline", leadRef)}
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
          buttonRef={leadRef}
          large={large}
        />
        {send(false)}
      </>
    );
  } else if (relationship === "blocked") {
    controls = (
      <Button
        ref={leadRef}
        testID="unblock"
        label={SOCIAL_COPY.unblock}
        variant="secondary"
        disabled={busy}
        loading={pending === "unblock"}
        onPress={() => void run("unblock", leadRef)}
        style={half}
      />
    );
  } else {
    controls = (
      <>
        <Button
          ref={leadRef}
          label={SOCIAL_COPY.addFriend}
          icon={icons.addFriend.sf as never}
          variant="secondary"
          disabled={busy}
          loading={pending === "request"}
          onPress={() => void run("request", leadRef)}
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
 * It shares the profile's write state, so it waits while any write runs.
 */
export function PersonMenu({
  username,
  relationship,
  actions,
}: {
  username: string;
  relationship: ProfileRelationship;
  actions: PersonActions;
}) {
  const { run, confirm, busy } = actions;
  const ref = useRef<FocusTarget | null>(null);
  const [open, setOpen] = useState(false);
  return (
    <HeaderCapsule
      ref={ref}
      testID="person-menu"
      icon={icons.moreActions.sf as never}
      label={PROFILE_COPY.moreActions}
      showLabel={false}
      disabled={busy}
      onPress={() => {
        if (busy || open) return;
        setOpen(true);
        const blocked = relationship === "blocked";
        const label = blocked
          ? SOCIAL_COPY.unblock
          : SOCIAL_COPY.block(username);
        // Launch readiness (GAIN-377): Report, after Block (design §6).
        const report = `Report @${username}`;
        ActionSheetIOS.showActionSheetWithOptions(
          {
            title: `@${username}`,
            options: [label, report, PROFILE_COPY.cancel],
            destructiveButtonIndex: blocked ? undefined : 0,
            cancelButtonIndex: 2,
          },
          (index) => {
            setOpen(false);
            if (index === 1) {
              router.push(reportHref("profile", username, username));
              return;
            }
            if (index !== 0) {
              focusBack(ref);
              return;
            }
            if (blocked) void run("unblock", ref);
            else confirm("block", ref);
          },
        );
      }}
    />
  );
}
