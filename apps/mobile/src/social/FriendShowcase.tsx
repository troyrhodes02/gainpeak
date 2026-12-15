import { View } from "react-native";
import type { ShowcaseDto } from "@overload/shared/contracts/visibility";
import { isShowcaseEmpty } from "@overload/shared/profile/showcase";
import { VISIBILITY_COPY } from "@overload/shared/profile/visibility-copy";
import { CallsFailedLine } from "../insights/CallsFailedLine";
import { ShownBecauseNote } from "../profile/Notes";
import { ShowcaseSection, ShowcaseSkeleton } from "../profile/ShowcaseSection";
import { SectionLabel } from "../ui/SectionLabel";
import { useTheme } from "../ui/ThemeProvider";

/** A friend's showcase as the screen read it. */
export type FriendShowcaseRead =
  | { state: "shown"; showcase: ShowcaseDto }
  | { state: "loading" }
  | { state: "failed"; retrying: boolean; onRetry: () => void };

/** Whether the section draws anything (so the screen draws the privacy line instead). */
export function drawsFriendShowcase(read: FriendShowcaseRead): boolean {
  return read.state !== "shown" || !isShowcaseEmpty(read.showcase);
}

/**
 * SHOWN BY {NAME} on a friend's profile (Overload 2.0 C, spec §11; design
 * §6.2, §8; RD-C-27, RD-C-82; `p3s-friend-*` with `p3s-friendOptIn-*`'s
 * layout): above Between you, for an accepted friend only. It takes the
 * friend's name as written (or `@username`, RD-B-21) and the server's
 * `ShowcaseDto`, and nothing else about them. An empty answer (they show
 * nothing, or have nothing to show: the same `{}`, RD-C-10) draws nothing,
 * and the screen shows the privacy line in its place. While it loads, the
 * label and two tile shapes; a failed read is its own line with Retry,
 * never an empty-looking section. Between you and the controls are
 * unaffected.
 */
export function FriendShowcase({
  name,
  read,
}: {
  name: string;
  read: FriendShowcaseRead;
}) {
  const { spacing } = useTheme();
  if (!drawsFriendShowcase(read)) return null;
  return (
    <View testID="friend-showcase" style={{ gap: spacing.sm }}>
      <SectionLabel>{VISIBILITY_COPY.shownBy(name)}</SectionLabel>
      {read.state === "loading" ? (
        <ShowcaseSkeleton />
      ) : read.state === "failed" ? (
        <CallsFailedLine
          testID="friend-showcase-failed"
          message={VISIBILITY_COPY.friendLoadFailed(name)}
          retrying={read.retrying}
          onRetry={read.onRetry}
        />
      ) : (
        <>
          <ShowcaseSection showcase={read.showcase} />
          <ShownBecauseNote name={name} />
        </>
      )}
    </View>
  );
}
