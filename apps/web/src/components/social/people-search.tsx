"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { searchPeopleAction } from "@/app/(app)/shared/actions";
import type { PersonDto } from "@overload/shared/contracts/social";
import { PROFILE_COPY, personName } from "@overload/shared/profile/copy";
import { SOCIAL_COPY, relationshipHint } from "@overload/shared/social/copy";
import { PEOPLE_QUERY_MIN } from "@overload/shared/social/limits";
import { normalizeUsernameQuery } from "@overload/shared/social/validate";
import { PlaceholderAvatar } from "@/components/layered/avatar";
import { ROW_TITLE } from "@/components/layered/grouped-list";
import { Tag } from "@/components/layered/tag";
import { cn } from "@/lib/utils";
import { PeopleList, PERSON_SUBTITLE, PersonRow } from "./person-row";
import { RelationshipPill } from "./relationship-actions";
import { SearchField } from "./search-field";

/**
 * Find people (Pitch 27B W1, RD-21; Overload 2.0 B design §6.7,
 * `p3s-states-*` frame 6): a username prefix, searched on the server after a
 * short pause, with the shipped rules unchanged (3+ characters, 10 results,
 * discoverable accounts only, never anyone blocked either way). Results
 * show the relationship: a "Friends" (or "Requested") tag, or an Add pill
 * that sends the shipped friend request. `onPick` turns rows into buttons
 * (the Send in Overload picker); without it rows open the profile.
 */
export function PeopleSearch({
  onPick,
  id,
}: {
  onPick?: (p: PersonDto) => void;
  id?: string;
}) {
  const generated = useId();
  const statusId = `${id ?? generated}-status`;
  const hintId = `${id ?? generated}-hint`;
  const [q, setQ] = useState("");
  const [results, setResults] = useState<PersonDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const query = normalizeUsernameQuery(q);

  // A query too short to search shows no results (derived, not stored).
  const shown = query.length < PEOPLE_QUERY_MIN ? null : results;

  useEffect(() => {
    if (query.length < PEOPLE_QUERY_MIN) return;
    const t = setTimeout(() => {
      start(async () => {
        const r = await searchPeopleAction(query);
        if (r.ok) {
          setResults(r.data.results);
          setError(null);
        } else {
          setError(r.error.message);
        }
      });
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const setRelationship = (username: string, rel: PersonDto["relationship"]) =>
    setResults((rs) =>
      rs
        ? rs.map((p) =>
            p.username === username ? { ...p, relationship: rel } : p,
          )
        : rs,
    );

  const status = error
    ? error
    : query.length < PEOPLE_QUERY_MIN
      ? onPick
        ? SOCIAL_COPY.searchHint
        : ""
      : pending
        ? "Searching…"
        : shown && shown.length === 0
          ? SOCIAL_COPY.noResults
          : "";

  return (
    <div className="grid gap-3">
      {onPick ? (
        <p className="text-sm font-medium">{SOCIAL_COPY.findPeople}</p>
      ) : null}
      <SearchField
        label={SOCIAL_COPY.findPeople}
        placeholder={SOCIAL_COPY.searchPlaceholder}
        value={q}
        onChange={setQ}
        describedBy={onPick ? statusId : `${statusId} ${hintId}`}
        autoCapitalize="none"
      />
      <p
        id={statusId}
        aria-live="polite"
        className={cn(
          "px-1 text-sm leading-5 text-text-secondary",
          !status && "sr-only",
        )}
      >
        {status}
      </p>
      {shown && shown.length > 0 ? (
        onPick ? (
          <PeopleList label={SOCIAL_COPY.findPeople}>
            {shown.map((p) => (
              <li key={p.username}>
                <button
                  type="button"
                  onClick={() => onPick(p)}
                  className="flex min-h-[60px] w-full items-center gap-3 px-4 py-2 text-left hover:bg-surface-raised focus-visible:-outline-offset-2"
                >
                  <PlaceholderAvatar size={40} />
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className={cn(ROW_TITLE, "truncate")}>
                      {personName(p)}
                    </span>
                    <span className={PERSON_SUBTITLE}>@{p.username}</span>
                  </span>
                </button>
              </li>
            ))}
          </PeopleList>
        ) : (
          <PeopleList title={PROFILE_COPY.results}>
            {shown.map((p) => (
              <PersonRow
                key={p.username}
                person={p}
                subtitle={`@${p.username}`}
                trailing={
                  p.relationship === "none" ? (
                    <RelationshipPill
                      username={p.username}
                      op="request"
                      label={PROFILE_COPY.add}
                      ariaLabel={PROFILE_COPY.addLabel(personName(p))}
                      tone="soft"
                      icon="addFriend"
                      onDone={(rel) => setRelationship(p.username, rel)}
                    />
                  ) : (
                    <Tag>
                      {p.relationship === "outgoing"
                        ? PROFILE_COPY.requested
                        : relationshipHint(p.relationship)}
                    </Tag>
                  )
                }
              />
            ))}
          </PeopleList>
        )
      ) : null}
      {onPick ? null : (
        <p
          id={hintId}
          data-testid="find-hint"
          className="px-1 text-[13.5px] leading-[18px] text-text-secondary"
        >
          {PROFILE_COPY.findOnlyDiscoverable} {SOCIAL_COPY.searchHint}
        </p>
      )}
    </div>
  );
}
