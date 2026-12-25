import type { ShowcaseDto } from "@overload/shared/contracts/visibility";
import { isShowcaseEmpty } from "@overload/shared/profile/showcase";
import { VISIBILITY_COPY } from "@overload/shared/profile/visibility-copy";
import { SectionLabel } from "@/components/layered/section-label";
import { ShownBecauseNote } from "@/components/profile/notes";
import { ReadFailedLine } from "@/components/profile/read-failed-line";
import { ShowcaseSection } from "@/components/profile/showcase-section";

/** A friend's showcase as the page read it: the server's answer, or that it failed. */
export type FriendShowcaseRead =
  { state: "shown"; showcase: ShowcaseDto } | { state: "failed" };

/** Whether the section draws anything (so the page knows to draw the privacy line instead). */
export function drawsFriendShowcase(read: FriendShowcaseRead | null): boolean {
  if (!read) return false;
  return read.state === "failed" || !isShowcaseEmpty(read.showcase);
}

/**
 * SHOWN BY {NAME} on a friend's profile (Overload 2.0 C, spec §10.1,
 * §10.2; design §6.2; RD-C-27; `p3s-friend-*` with `p3s-friendOptIn-*`'s
 * layout): above Between you, for an accepted friend only. It takes the
 * friend's name as written (or `@username`, RD-B-21) and the server's
 * `ShowcaseDto`, and nothing else about them. An empty answer (they show
 * nothing, or nothing to show: the same `{}`, RD-C-10) draws nothing, and
 * the page shows the privacy line in its place. A failed read is its own
 * line with Retry, never an empty-looking section; Between you and the
 * controls are unaffected.
 */
export function FriendShowcase({
  name,
  read,
}: {
  name: string;
  read: FriendShowcaseRead;
}) {
  if (!drawsFriendShowcase(read)) return null;
  return (
    <section data-testid="friend-showcase" className="grid w-full gap-2">
      <div className="px-1">
        <SectionLabel>{VISIBILITY_COPY.shownBy(name)}</SectionLabel>
      </div>
      {read.state === "failed" ? (
        <ReadFailedLine
          message={VISIBILITY_COPY.friendLoadFailed(name)}
          testId="friend-showcase-failed"
          className="px-1"
        />
      ) : (
        <>
          <ShowcaseSection showcase={read.showcase} wideTiles />
          <ShownBecauseNote name={name} />
        </>
      )}
    </section>
  );
}
