import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Stack, router } from "expo-router";
import type { PersonDto } from "@overload/shared/contracts/social";
import { icons } from "@overload/shared/design/icons";
import { PROFILE_COPY, personName } from "@overload/shared/profile/copy";
import {
  SOCIAL_COPY,
  type RelationshipValue,
} from "@overload/shared/social/copy";
import { SETTINGS_COPY } from "@overload/shared/settings/rows";
import { PEOPLE_QUERY_MIN } from "@overload/shared/social/limits";
import { normalizeUsernameQuery } from "@overload/shared/social/validate";
import { ApiError } from "../api/errors";
import { useMe } from "../api/queries";
import { useMySocial, usePeopleSearch, useRelationship } from "../api/social";
import { ProfileNote } from "../profile/Notes";
import { Banner } from "../ui/Banner";
import { GroupedList } from "../ui/GroupedList";
import { haptic } from "../ui/haptics";
import { Text } from "../ui/Text";
import { useAnnounce } from "../ui/announce";
import { useTheme } from "../ui/ThemeProvider";
import {
  PERSON_ROW_INSET,
  PersonRow,
  Pill,
  RowTag,
  SearchBox,
} from "./PersonRow";
import { relationshipFailure } from "./RelationshipControl";
import { personHref, resultTag, SOCIAL_HREF } from "./social-model";

/**
 * F2 Find people (Pitch 27B N3; Overload 2.0 B design §6.7, §6.11;
 * `p3s-states-*` frame 6; RD-B-59, RD-B-89): the shipped username search on
 * its own screen, its rules unchanged (a prefix, 3+ characters, 10
 * results, discoverable accounts only, never anyone blocked either way).
 * Results show the relationship: a "Friends" or "Requested" tag, or Add,
 * the shipped friend request, after which the row shows the answer's
 * relationship without searching again. The hint is RD-B-59's two
 * sentences. Without a username, a note says to choose one; hidden from
 * search, a note says so (your own settings only).
 */
export function FindPeopleScreen() {
  const { colors, spacing } = useTheme();
  const [q, setQ] = useState("");
  const query = normalizeUsernameQuery(q);
  const search = usePeopleSearch(query);
  const ready = query.length >= PEOPLE_QUERY_MIN;
  const results = ready ? (search.data?.results ?? []) : [];
  const me = useMe(true);
  const social = useMySocial();
  const noUsername = me.data ? me.data.profile.username === "" : false;
  // Pitch 27C RD-15: private by default, so say how to be found.
  const hidden = !noUsername && social.data ? !social.data.discoverable : false;
  // The answer of an Add on this screen, shown until the search re-reads
  // (every relationship write invalidates it): only for the results it was
  // made on, so a later change elsewhere (a request cancelled on the
  // profile) shows as soon as the refetched results land (RD-B-127).
  const [changed, setChanged] = useState<{
    at: number;
    rel: Record<string, RelationshipValue>;
  }>({ at: 0, rel: {} });
  const answered =
    changed.at === search.dataUpdatedAt ? changed.rel : undefined;
  const [failure, setFailure] = useState<string | null>(null);
  const hint = `${PROFILE_COPY.findOnlyDiscoverable} ${SOCIAL_COPY.searchHint}`;
  const searchError =
    search.error instanceof ApiError ? search.error.message : null;
  const none =
    ready && !search.isFetching && search.data && results.length === 0;
  useAnnounce(none ? SOCIAL_COPY.noResults : null, { settleMs: 600 });

  return (
    <>
      <Stack.Screen options={{ title: SOCIAL_COPY.findPeople }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
      >
        {noUsername ? (
          <ProfileNote
            testID="choose-username"
            icon={icons.accountDetails.sf}
            rest={PROFILE_COPY.chooseUsername}
            action={{
              label: SETTINGS_COPY.accountTitle,
              onPress: () => router.push(SOCIAL_HREF.accountDetails),
            }}
          />
        ) : hidden ? (
          <ProfileNote
            testID="hidden-notice"
            icon={icons.ownerOnly.sf}
            rest={SOCIAL_COPY.hiddenNotice}
            action={{
              label: SOCIAL_COPY.turnOnDiscovery,
              onPress: () => router.push(SOCIAL_HREF.profilePrivacy),
            }}
          />
        ) : null}
        <SearchBox
          label={SOCIAL_COPY.findPeople}
          placeholder={SOCIAL_COPY.searchPlaceholder}
          value={q}
          onChangeText={setQ}
          hint={hint}
          autoFocus
        />
        {failure ? <Banner message={failure} /> : null}
        {searchError ? <Banner message={searchError} /> : null}
        {results.length > 0 ? (
          <GroupedList header={PROFILE_COPY.results}>
            {results.map((p) => (
              <ResultRow
                key={p.username}
                person={{
                  ...p,
                  relationship: answered?.[p.username] ?? p.relationship,
                }}
                dividerInset={PERSON_ROW_INSET}
                onChanged={(rel) => {
                  // The results the Add was pressed on.
                  const at = search.dataUpdatedAt;
                  setChanged((c) => ({
                    at,
                    rel: { ...(c.at === at ? c.rel : {}), [p.username]: rel },
                  }));
                }}
                onFailure={setFailure}
              />
            ))}
          </GroupedList>
        ) : none ? (
          <Text
            testID="no-results"
            variant="callout"
            tone="muted"
            style={{ paddingHorizontal: spacing.xs }}
          >
            {SOCIAL_COPY.noResults}
          </Text>
        ) : null}
        <Text
          testID="find-hint"
          variant="caption"
          tone="muted"
          style={{ paddingHorizontal: spacing.xs }}
          // The field already speaks it as its hint.
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {hint}
        </Text>
      </ScrollView>
    </>
  );
}

function ResultRow({
  person,
  onChanged,
  onFailure,
}: {
  person: PersonDto;
  dividerInset?: number;
  onChanged: (rel: RelationshipValue) => void;
  onFailure: (m: string | null) => void;
}) {
  const rel = useRelationship();
  const tag = resultTag(person.relationship);
  const name = personName(person);
  return (
    <PersonRow
      testID={`result-${person.username}`}
      person={person}
      subtitle={`@${person.username}`}
      onPress={() => router.push(personHref(person.username))}
      trailing={
        person.relationship === "none" ? (
          <View style={{ paddingRight: 4 }}>
            <Pill
              label={PROFILE_COPY.add}
              icon={icons.addFriend.sf}
              accessibilityLabel={PROFILE_COPY.addLabel(name)}
              disabled={rel.isPending}
              onPress={() => {
                onFailure(null);
                rel
                  .mutateAsync({ op: "request", username: person.username })
                  .then((r) => {
                    void haptic.light();
                    onChanged(r.person.relationship);
                  })
                  .catch((error: unknown) => {
                    void haptic.warning();
                    onFailure(relationshipFailure(error));
                  });
              }}
            />
          </View>
        ) : tag ? (
          <RowTag label={tag} />
        ) : null
      }
    />
  );
}
