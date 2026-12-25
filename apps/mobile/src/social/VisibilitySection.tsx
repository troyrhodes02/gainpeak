import {
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type Ref,
} from "react";
import { Text as RNText, View, type LayoutChangeEvent } from "react-native";
import { icons } from "@overload/shared/design/icons";
import type { ProfileVisibilityValue } from "@overload/shared/enums";
import {
  SETTINGS_KEY,
  type ShowcaseCategory,
} from "@overload/shared/profile/showcase";
import { VISIBILITY_COPY } from "@overload/shared/profile/visibility-copy";
import { useMyVisibility, useSetVisibility } from "../api/visibility";
import { CallsFailedLine } from "../insights/CallsFailedLine";
import { ProfileNote } from "../profile/Notes";
import { readFailed } from "../profile/profile-model";
import { announce } from "../ui/announce";
import { Banner } from "../ui/Banner";
import { GroupedList } from "../ui/GroupedList";
import { haptic } from "../ui/haptics";
import { SegmentedControl } from "../ui/SegmentedControl";
import { Skeleton } from "../ui/Skeleton";
import { Surface } from "../ui/Surface";
import { Text } from "../ui/Text";
import { useTheme } from "../ui/ThemeProvider";

/** How long "Saved" stays under a row (design §6.1). */
export const SAVED_MS = 2000;

/**
 * SHOWN TO FRIENDS in Profile & privacy (Overload 2.0 C, spec §11; design
 * §6.1, §8, §10, §18; RD-C-25, RD-C-26, RD-C-54): one row per category,
 * each Only me | Friends, saved at once through `PUT
 * /me/visibility/{category}` and outside the form's Save. It draws a
 * control only from the server's stored values: while they load, the rows'
 * shapes; if the read fails, one line with Retry and no control, so nothing
 * can be turned on from a guessed state (A6 fail closed). A failed save puts
 * the segment back and shows the banner at the top of the section.
 */
export function VisibilitySection({
  headerRef,
  onLayout,
  onSeeWhatFriendsSee,
}: {
  /** The section label's host text, for moving VoiceOver focus to it. */
  headerRef?: Ref<ComponentRef<typeof RNText>>;
  onLayout?: (e: LayoutChangeEvent) => void;
  /** Goes back to You, at What friends see. */
  onSeeWhatFriendsSee: () => void;
}) {
  const { spacing } = useTheme();
  const query = useMyVisibility();
  const [failed, setFailed] = useState(false);
  const data = query.data;
  return (
    <View
      testID="visibility-section"
      onLayout={onLayout}
      style={{ gap: spacing.sm }}
    >
      <View style={{ gap: spacing.xs + 2 }}>
        <Text
          ref={headerRef}
          variant="label"
          tone="muted"
          accessibilityRole="header"
          style={{ paddingHorizontal: spacing.xs }}
        >
          {VISIBILITY_COPY.sectionLabel}
        </Text>
        {failed ? <Banner message={VISIBILITY_COPY.saveFailed} /> : null}
        {data ? (
          <GroupedList>
            {VISIBILITY_COPY.rowOrder.map((c) => (
              <VisibilityRow
                key={c}
                category={c}
                value={data[SETTINGS_KEY[c]]}
                onStart={() => setFailed(false)}
                onFailed={() => setFailed(true)}
              />
            ))}
          </GroupedList>
        ) : readFailed(query) ? (
          <Surface testID="visibility-failed">
            <CallsFailedLine
              testID="visibility-read-failed"
              message={VISIBILITY_COPY.loadFailed}
              retrying={query.isFetching}
              onRetry={() => void query.refetch()}
            />
          </Surface>
        ) : (
          <GroupedList>
            {VISIBILITY_COPY.rowOrder.map((c) => (
              <RowFrame key={c} category={c}>
                <Skeleton height={44} tone="inset" />
              </RowFrame>
            ))}
          </GroupedList>
        )}
      </View>
      <ProfileNote
        testID="visibility-footer"
        icon={icons.profilePrivacy.sf}
        strong={VISIBILITY_COPY.footer.strong}
        rest={VISIBILITY_COPY.footer.rest}
        action={{
          label: VISIBILITY_COPY.seeWhatFriendsSee,
          onPress: onSeeWhatFriendsSee,
        }}
      />
    </View>
  );
}

/**
 * One category (design §6.1): the title, the help that says exactly what a
 * friend would see, the save state, and the control on its own line, full
 * width. Its writes run in the category's mutation scope, and the control
 * is busy while one is in flight, so a row's writes can never overtake each
 * other (RD-C-54). Success: "Saved" for 2 s, the spoken sentence (RD-C-86)
 * and a light haptic; failure: a warning haptic and the section's banner.
 */
function VisibilityRow({
  category,
  value,
  onStart,
  onFailed,
}: {
  category: ShowcaseCategory;
  value: ProfileVisibilityValue;
  onStart: () => void;
  onFailed: () => void;
}) {
  const save = useSetVisibility(category);
  const [saved, setSaved] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const title = VISIBILITY_COPY.rows[category].title;
  const busy = save.isPending;

  const choose = (next: ProfileVisibilityValue) => {
    if (busy || next === value) return;
    if (timer.current) clearTimeout(timer.current);
    setSaved(false);
    onStart();
    save.mutate(next, {
      onSuccess: (stored) => {
        setSaved(true);
        void haptic.light();
        announce(
          VISIBILITY_COPY.savedSpoken(title, stored[SETTINGS_KEY[category]]),
        );
        timer.current = setTimeout(() => setSaved(false), SAVED_MS);
      },
      onError: () => {
        void haptic.warning();
        onFailed();
      },
    });
  };

  const status = busy
    ? VISIBILITY_COPY.saving
    : saved
      ? VISIBILITY_COPY.saved
      : null;
  return (
    <RowFrame category={category} status={status}>
      <SegmentedControl
        label={VISIBILITY_COPY.controlLabel(title)}
        options={[
          {
            value: "only_me",
            label: VISIBILITY_COPY.onlyMe,
            accessibilityLabel: `${VISIBILITY_COPY.controlLabel(title)}: ${VISIBILITY_COPY.onlyMe}`,
          },
          {
            value: "friends",
            label: VISIBILITY_COPY.friends,
            accessibilityLabel: `${VISIBILITY_COPY.controlLabel(title)}: ${VISIBILITY_COPY.friends}`,
          },
        ]}
        value={value}
        onChange={choose}
        busy={busy}
      />
    </RowFrame>
  );
}

/** A row's words and the place for its control (or the control's shape). */
function RowFrame({
  category,
  status,
  children,
}: {
  category: ShowcaseCategory;
  status?: string | null;
  children: React.ReactNode;
}) {
  const { spacing } = useTheme();
  const row = VISIBILITY_COPY.rows[category];
  return (
    <View
      testID={`visibility-row-${category}`}
      style={{
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md + 2,
        gap: spacing.sm + 2,
      }}
    >
      <View style={{ gap: spacing.xxs }}>
        <Text variant="bodyStrong">{row.title}</Text>
        <Text variant="caption" tone="muted">
          {row.help}
        </Text>
        {status ? (
          <Text
            testID={`visibility-status-${category}`}
            variant="caption"
            tone="muted"
          >
            {status}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}
