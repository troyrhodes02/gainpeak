import { notFound, redirect } from "next/navigation";
import { requireAccount } from "@/lib/data/account";
import { listSendSources } from "@/lib/profile/send-sources";
import { PROFILE_COPY, personName } from "@overload/shared/profile/copy";
import { ReadFailedLine } from "@/components/profile/read-failed-line";
import { PeopleSubHeader } from "@/components/social/person-profile";
import { CancelSendLink, SendPicker } from "@/components/social/send-picker";
import { settle } from "../../../you/reads";
import { readPerson } from "../read-person";

export const metadata = { title: "Send a workout · Overload" };

/**
 * S1 Send a workout, on the web (Overload 2.0 B, spec §10.1; design §6.10;
 * RD-B-16, RD-B-42, RD-B-60): from 1024 px it sits in the Friends pane in
 * place of the profile, with Cancel back to it.
 *
 * The person is resolved through the shipped `getProfile` exactly as the
 * profile is: not found (missing, hidden, suspended, blocking) is the same
 * not-found state; a person you blocked goes back to their profile (which
 * offers Unblock); yourself opens You. Every other person gets the picker,
 * whatever their sharing choice, which this page never reads: a refusal
 * shows only after a confirmed send. The sources are the acting account's
 * own (`listSendSources`), and sending is `sendToPersonAction`.
 */
export default async function SendToPersonPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const account = await requireAccount();
  const { username } = await params;
  const [found, sources] = await Promise.all([
    readPerson(account, username),
    settle("sources", listSendSources(account)),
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
  const { person } = found;
  if (person.relationship === "self") redirect("/you");
  const profileHref = `/people/${encodeURIComponent(person.username)}`;
  if (person.relationship === "blocked") redirect(profileHref);
  if (!found.canonical) redirect(`${profileHref}/send`);
  const name = personName(person);

  return (
    <div data-testid="send-picker" className="grid gap-4">
      <PeopleSubHeader
        as="h1"
        title={PROFILE_COPY.sendToTitle(name)}
        back={null}
        wide="title"
        trailingWide
        trailing={
          <CancelSendLink
            username={person.username}
            profileHref={profileHref}
          />
        }
      />
      {sources.ok ? (
        <SendPicker
          username={person.username}
          name={name}
          sources={sources.value}
          profileHref={profileHref}
        />
      ) : (
        <ReadFailedLine
          message={PROFILE_COPY.sourcesFailed}
          testId="sources-failed"
        />
      )}
    </div>
  );
}
