import type { ShowcaseDto } from "@overload/shared/contracts/visibility";
import { VISIBILITY_COPY } from "@overload/shared/profile/visibility-copy";
import { SectionLabel } from "@/components/layered/section-label";
import {
  OwnerNote,
  PrivacyNote,
  RelationshipNote,
  ShownBecauseNote,
} from "@/components/profile/notes";
import { ShowcaseSection } from "@/components/profile/showcase-section";
import { WhatFriendsSee } from "@/components/profile/what-friends-see";
import { FriendShowcase } from "@/components/social/friend-showcase";
import {
  VisibilityLoadFailed,
  VisibilityRows,
  VisibilitySkeleton,
} from "@/components/social/visibility-rows";

/**
 * Overload 2.0 C (spec §10.3, §17; design §13): Shown to friends, a
 * friend's showcase and What friends see in the A1 gallery, from static
 * mock content (Sam Rivera, Jordan Lee), as `preview.tsx` draws them. No
 * account data, no data module and no action module: the live section
 * (`VisibilitySection`) carries the settings action, so the gallery draws
 * its view in each state (RD-B-77's rule). Every showcase here is a
 * `ShowcaseDto` exactly as the server projects it: library lift names, a
 * block's week and a count, never a weight, date or block name (OD-16).
 */
const ALL: ShowcaseDto = {
  recentBests: [
    { exerciseName: "Barbell Back Squat" },
    { exerciseName: "Barbell Bench Press" },
    { exerciseName: "Romanian Deadlift" },
    { exerciseName: "Seated Cable Row" },
  ],
  currentBlock: { week: 3, weeks: 8 },
  workoutCount: 142,
};
const MINE: ShowcaseDto = {
  recentBests: [
    { exerciseName: "Romanian Deadlift" },
    { exerciseName: "Barbell Bench Press" },
  ],
  currentBlock: { week: 4, weeks: 6 },
};

export function PrivacyGallery() {
  return (
    <section className="space-y-3">
      <SectionLabel>Shown to friends (C)</SectionLabel>
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="grid content-start gap-6">
          <VisibilityRows
            anchor={false}
            values={{
              recent_bests: "only_me",
              current_block: "only_me",
              workout_count: "only_me",
            }}
          />
          <VisibilityRows
            anchor={false}
            values={{
              recent_bests: "friends",
              current_block: "friends",
              workout_count: "friends",
            }}
            rows={{ recent_bests: "saved", workout_count: "saving" }}
            spoken={{
              recent_bests: VISIBILITY_COPY.savedSpoken(
                VISIBILITY_COPY.rows.recent_bests.title,
                "friends",
              ),
            }}
          />
          <VisibilityRows
            anchor={false}
            values={{
              recent_bests: "friends",
              current_block: "only_me",
              workout_count: "only_me",
            }}
            failed
          />
          <VisibilityLoadFailed anchor={false} />
          <VisibilitySkeleton anchor={false} />
        </div>
        <div className="grid content-start gap-6">
          <FriendShowcase
            name="Jordan Lee"
            read={{ state: "shown", showcase: ALL }}
          />
          <FriendShowcase name="Jordan Lee" read={{ state: "failed" }} />
          <div className="grid gap-2">
            <ShowcaseSection
              showcase={{ recentBests: [{ exerciseName: "Overhead Press" }] }}
            />
            <ShowcaseSection
              showcase={{ currentBlock: { week: 1, weeks: 6 } }}
            />
            <ShowcaseSection showcase={{ workoutCount: 1 }} />
          </div>
          <ShownBecauseNote name="@priya_lifts" />
          <PrivacyNote name="Priya" />
          <RelationshipNote kind="incoming" name="Tess Ng" />
          {/* Each owner note under the card it points at, as You draws them. */}
          <div className="grid gap-4">
            <WhatFriendsSee read={{ ok: true, value: MINE }} />
            <OwnerNote />
          </div>
          <div className="grid gap-3.5">
            <WhatFriendsSee read={{ ok: true, value: {} }} />
            <OwnerNote wide />
          </div>
          <WhatFriendsSee read={{ ok: false }} />
        </div>
      </div>
    </section>
  );
}
