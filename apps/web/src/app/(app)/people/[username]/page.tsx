import { notFound, redirect } from "next/navigation";
import { requireAccount } from "@/lib/data/account";
import { listInvitations } from "@/lib/social/invitations";
import { betweenYou } from "@overload/shared/profile/between-you";
import { PROFILE_COPY, personName } from "@overload/shared/profile/copy";
import { todayIso } from "@overload/shared/plan/calendar";
import { PrivacyNote, RelationshipNote } from "@/components/profile/notes";
import { ReadFailedLine } from "@/components/profile/read-failed-line";
import { BetweenYou } from "@/components/social/between-you";
import {
  FriendShowcase,
  drawsFriendShowcase,
} from "@/components/social/friend-showcase";
import {
  PeopleSubHeader,
  PersonSummary,
} from "@/components/social/person-profile";
import {
  PersonMenu,
  RelationshipControl,
} from "@/components/social/relationship-actions";
import { settle } from "../../you/reads";
import { readPersonShowcase, readPerson } from "./read-person";

export const metadata = { title: "Profile · Overload" };

/**
 * P1 A person's profile (Overload 2.0 B, spec §10.1; design §6.8, §6.9, §8,
 * §10; `p3s-friend-*`, `p3w-dFriends-*`, `p3s-states-*` frames 1–4).
 *
 * The person is the shipped `getProfile` answer (`resolvePerson`,
 * unchanged): exactly the username, display name, relationship and bio
 * reach the page (RD-B-2). Its sharing choice is never passed on or drawn:
 * Send a workout is enabled wherever it shows, and a refusal appears only
 * after a confirmed send (RD-B-42). Anyone the viewer may not see (missing,
 * hidden, suspended, or blocking the viewer) is `notFound()`: the one
 * not-found state beside the Friends list, the same words, markup and
 * status for all of them (27B RD-29). Yourself opens You.
 *
 * Between you is the viewer's own `listInvitations` answer filtered to this
 * username (RD-B-13), for a person found and not blocked; its read fails on
 * its own line inside the section.
 *
 * Overload 2.0 C (spec §10.1; design §6.2, §6.4; RD-C-27): for an accepted
 * friend only, the page also reads their showcase (`friendShowcase`, on the
 * server, through the profile service) and draws Shown by {name} above
 * Between you, with the shown-because note in place of the privacy line.
 * No other relationship asks for it, and not found and blocked are drawn
 * exactly as before. Only the projected `ShowcaseDto` reaches a component;
 * a friend who shows nothing and one with nothing to show answer the same
 * `{}`, and both get the privacy line.
 */
export default async function PersonPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const account = await requireAccount();
  const { username } = await params;
  const [found, invitations] = await Promise.all([
    readPerson(account, username),
    settle("invitations", listInvitations(account)),
  ]);
  if (found.state === "not_found") notFound();
  if (found.state === "failed") {
    return (
      <div className="grid gap-4">
        <PeopleSubHeader
          as="h1"
          title={PROFILE_COPY.profileTitle}
          wide="title"
        />
        <ReadFailedLine
          message={PROFILE_COPY.personFailed}
          testId="person-failed"
        />
      </div>
    );
  }
  const { person, bio } = found;
  if (person.relationship === "self") redirect("/you");
  if (!found.canonical) {
    redirect(`/people/${encodeURIComponent(person.username)}`);
  }
  const relationship = person.relationship;
  const name = personName(person);
  const blocked = relationship === "blocked";
  const showcase =
    relationship === "friends"
      ? await readPersonShowcase(account, person.username)
      : null;
  const showcaseDrawn = drawsFriendShowcase(showcase);

  const rows = blocked
    ? null
    : invitations.ok
      ? betweenYou(
          invitations.value,
          person.username,
          todayIso(account.timeZone),
          account.timeZone,
        )
      : null;
  // The phone header's "···" holds Block (or Unblock) in every state
  // (`p3s-friend-*`, `p3s-states-*`). The desktop pane draws no header
  // (`p3w-dFriends-*`): Friends ▾ and Requested ▾ already hold Block, and
  // Unblock is the blocked state's own button, so from 1024 px "···" shows
  // only for an incoming request or no relationship, where Block would
  // otherwise be out of reach (RD-B-85).
  const menuAtWide = relationship === "incoming" || relationship === "none";

  return (
    <div data-testid="person-profile" className="relative grid gap-5">
      <PeopleSubHeader
        title={`@${person.username}`}
        trailing={
          <PersonMenu username={person.username} relationship={relationship} />
        }
      />
      {menuAtWide ? (
        <PersonMenu
          username={person.username}
          relationship={relationship}
          className="absolute top-0 right-0 hidden lg:inline-flex"
        />
      ) : null}
      <PersonSummary person={person} bio={bio} />
      <RelationshipControl
        username={person.username}
        relationship={relationship}
        sendHref={`/people/${encodeURIComponent(person.username)}/send`}
      />
      {relationship === "incoming" ? (
        <RelationshipNote kind="incoming" name={name} />
      ) : null}
      {blocked ? <RelationshipNote kind="blocked" name={name} /> : null}
      {showcase ? <FriendShowcase name={name} read={showcase} /> : null}
      {blocked ? null : <BetweenYou rows={rows} />}
      {(relationship === "friends" && !showcaseDrawn) ||
      relationship === "outgoing" ||
      relationship === "none" ? (
        <PrivacyNote name={name} />
      ) : null}
    </div>
  );
}
