import type { PersonDto } from "@overload/shared/contracts/social";
import type { BetweenYouRow } from "@overload/shared/profile/between-you";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { SectionLabel } from "@/components/layered/section-label";
import { PrivacyNote, RelationshipNote } from "@/components/profile/notes";
import { BetweenYou } from "@/components/social/between-you";
import { FriendsEmpty } from "@/components/social/friends-empty";
import { PeopleList, PersonRow } from "@/components/social/person-row";
import {
  PersonNotFound,
  PersonSummary,
} from "@/components/social/person-profile";

/**
 * Overload 2.0 B PR 4 (design §13, spec §17): Friends and a person's profile
 * in the A1 gallery, from static mock content (Jordan Lee, Tess Ng, Nina),
 * as `p3s-friends-*`, `p3s-friend-*`, `p3w-dFriends-*` and `p3s-states-*`
 * draw them. No account data, no data module and no action module: the
 * parts that write (Accept, Cancel, the relationship control, the send
 * picker) carry the shipped server actions, so they are reviewed on the
 * signed-in pages and covered by the component tests (RD-B-77's rule).
 */
const JORDAN: PersonDto = {
  username: "jordan_lee",
  displayName: "Jordan Lee",
  relationship: "friends",
};
const FRIENDS: PersonDto[] = [
  JORDAN,
  { username: "priya_lifts", displayName: "Priya", relationship: "friends" },
  { username: "marcus_b", displayName: "Marcus B.", relationship: "friends" },
];

const BETWEEN: BetweenYouRow[] = [
  {
    id: "gallery-between-1",
    direction: "in",
    kind: "block",
    title: "Hypertrophy Base",
    subtitle: "Training block from Jordan Lee · waiting for you",
    action: "open",
  },
  {
    id: "gallery-between-2",
    direction: "in",
    kind: "template",
    title: "Push Day",
    subtitle: "Workout from Jordan Lee · added Nov 30",
    action: "view",
  },
  {
    id: "gallery-between-3",
    direction: "out",
    kind: "structure",
    title: "Upper B",
    subtitle: "You sent the workout structure · Dec 4 · waiting",
    action: null,
  },
];

export function FriendsGallery() {
  return (
    <section className="space-y-3">
      <SectionLabel>Friends and a person&apos;s profile (B)</SectionLabel>
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="grid content-start gap-5">
          <PeopleList
            title={PROFILE_COPY.withCount(
              PROFILE_COPY.friendsSection,
              FRIENDS.length,
            )}
          >
            {FRIENDS.map((p, i) => (
              <PersonRow
                key={p.username}
                person={p}
                subtitle={`@${p.username}`}
                selected={i === 0}
              />
            ))}
          </PeopleList>
          <PeopleList title={PROFILE_COPY.sentSection}>
            <PersonRow
              person={{
                username: "nina_lifts",
                displayName: "Nina",
                relationship: "outgoing",
              }}
              subtitle={PROFILE_COPY.sentSubtitle("nina_lifts")}
              href={null}
            />
          </PeopleList>
          <FriendsEmpty hidden />
          <PersonNotFound headingLevel={3} />
        </div>
        <div className="grid content-start gap-5">
          <PersonSummary
            person={JORDAN}
            bio="Powerlifting, three days a week. Squat first, always."
            headingLevel={3}
          />
          <BetweenYou rows={BETWEEN} />
          <BetweenYou rows={[]} />
          <PrivacyNote name="Jordan Lee" />
          <PersonSummary
            person={{
              username: "tess_squats",
              displayName: "Tess Ng",
              relationship: "incoming",
            }}
            bio="Squats, mostly."
            headingLevel={3}
          />
          <RelationshipNote kind="incoming" name="Tess Ng" />
        </div>
      </div>
    </section>
  );
}
