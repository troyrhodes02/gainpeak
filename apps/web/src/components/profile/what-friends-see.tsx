import { EyeOff } from "lucide-react";
import type { ShowcaseDto } from "@overload/shared/contracts/visibility";
import { isShowcaseEmpty } from "@overload/shared/profile/showcase";
import { VISIBILITY_COPY } from "@overload/shared/profile/visibility-copy";
import { SectionLabel } from "@/components/layered/section-label";
import { ProfileNote } from "@/components/profile/notes";
import { ReadFailedLine } from "@/components/profile/read-failed-line";
import {
  ShowcaseSection,
  ShowcaseSkeleton,
} from "@/components/profile/showcase-section";
import { SHOWN_TO_FRIENDS_HREF } from "@/components/profile/showcase-links";

/** The preview's read: its value, or that it failed (You's `settle`). */
export type ShowcaseRead = { ok: true; value: ShowcaseDto } | { ok: false };

/**
 * WHAT FRIENDS SEE on your own profile (Overload 2.0 C, spec §10.1, §10.2;
 * design §6.3; RD-C-21, RD-C-28): exactly what an accepted friend receives,
 * from the same projection (`getMyShowcase`) and the same `ShowcaseSection`,
 * without the shown-because note. "Change" opens Shown to friends. Nothing
 * shown (every category Only me, or nothing to show: the same answer,
 * RD-C-10) is one note with its link; a failed read is its own line with
 * Retry, never that note.
 */
export function WhatFriendsSee({
  read,
  id,
}: {
  read: ShowcaseRead;
  /** The anchor "See what friends see" lands on (one instance only). */
  id?: string;
}) {
  return (
    <section
      id={id}
      data-testid="what-friends-see"
      className="grid scroll-mt-6 gap-2"
    >
      <div className="px-1">
        <SectionLabel
          action={{
            label: VISIBILITY_COPY.change,
            href: SHOWN_TO_FRIENDS_HREF,
          }}
        >
          {VISIBILITY_COPY.whatFriendsSee}
        </SectionLabel>
      </div>
      {!read.ok ? (
        <ReadFailedLine
          message={VISIBILITY_COPY.previewLoadFailed}
          testId="what-friends-see-failed"
          className="px-1"
        />
      ) : isShowcaseEmpty(read.value) ? (
        <ProfileNote
          icon={EyeOff}
          strong={VISIBILITY_COPY.nothingShown.strong}
          rest={VISIBILITY_COPY.nothingShown.rest}
          action={{
            label: VISIBILITY_COPY.chooseWhatFriendsSee,
            href: SHOWN_TO_FRIENDS_HREF,
          }}
          testId="nothing-shown"
        />
      ) : (
        <ShowcaseSection showcase={read.value} />
      )}
    </section>
  );
}

/** The card while its read is in flight (design §8): the label and two tiles. */
export function WhatFriendsSeeSkeleton() {
  return (
    <section className="grid gap-2">
      <div className="px-1">
        <SectionLabel>{VISIBILITY_COPY.whatFriendsSee}</SectionLabel>
      </div>
      <ShowcaseSkeleton />
    </section>
  );
}
