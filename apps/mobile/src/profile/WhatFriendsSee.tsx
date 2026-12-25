import type { ComponentRef, Ref } from "react";
import { Text as RNText, View, type LayoutChangeEvent } from "react-native";
import type { ShowcaseDto } from "@overload/shared/contracts/visibility";
import { icons } from "@overload/shared/design/icons";
import { isShowcaseEmpty } from "@overload/shared/profile/showcase";
import { VISIBILITY_COPY } from "@overload/shared/profile/visibility-copy";
import { CallsFailedLine } from "../insights/CallsFailedLine";
import { SectionLabel } from "../ui/SectionLabel";
import { useTheme } from "../ui/ThemeProvider";
import { ProfileNote } from "./Notes";
import { ShowcaseSection, ShowcaseSkeleton } from "./ShowcaseSection";

/** The card's read, as You resolved it (RD-C-90 decides `shown: {}`). */
export type WhatFriendsSeeRead =
  | { state: "shown"; showcase: ShowcaseDto }
  | { state: "loading" }
  | { state: "failed"; retrying: boolean; onRetry: () => void };

/**
 * WHAT FRIENDS SEE on your own profile (Overload 2.0 C, spec §11; design
 * §6.3; RD-C-21, RD-C-28): exactly what an accepted friend receives from
 * you, from `GET /me/showcase` and the same `ShowcaseSection` as a friend's
 * profile, without the shown-because note. "Change" opens Profile & privacy
 * at Shown to friends. Nothing shown (every category Only me, or nothing to
 * show: the same answer, RD-C-10) is one note with its link; a failed read
 * is its own line with Retry, never that note (A6 fail closed).
 */
export function WhatFriendsSee({
  read,
  onChange,
  headerRef,
  onLayout,
}: {
  read: WhatFriendsSeeRead;
  /** Opens Profile & privacy at Shown to friends. */
  onChange: () => void;
  /** The label's host text, for moving VoiceOver focus to the card. */
  headerRef?: Ref<ComponentRef<typeof RNText>>;
  onLayout?: (e: LayoutChangeEvent) => void;
}) {
  const { spacing } = useTheme();
  return (
    <View
      testID="what-friends-see"
      onLayout={onLayout}
      style={{ gap: spacing.sm }}
    >
      <SectionLabel
        headerRef={headerRef}
        action={{ label: VISIBILITY_COPY.change, onPress: onChange }}
      >
        {VISIBILITY_COPY.whatFriendsSee}
      </SectionLabel>
      {read.state === "loading" ? (
        <ShowcaseSkeleton />
      ) : read.state === "failed" ? (
        <CallsFailedLine
          testID="what-friends-see-failed"
          message={VISIBILITY_COPY.previewLoadFailed}
          retrying={read.retrying}
          onRetry={read.onRetry}
        />
      ) : isShowcaseEmpty(read.showcase) ? (
        <ProfileNote
          testID="nothing-shown"
          icon={icons.ownerOnly.sf}
          strong={VISIBILITY_COPY.nothingShown.strong}
          rest={VISIBILITY_COPY.nothingShown.rest}
          action={{
            label: VISIBILITY_COPY.chooseWhatFriendsSee,
            onPress: onChange,
          }}
        />
      ) : (
        <ShowcaseSection showcase={read.showcase} />
      )}
    </View>
  );
}
