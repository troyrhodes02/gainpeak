import { useCallback, useEffect, useRef } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Stack, router, useFocusEffect } from "expo-router";
import { icons } from "@overload/shared/design/icons";
import { PROFILE_COPY, personName } from "@overload/shared/profile/copy";
import { ApiError } from "../api/errors";
import { usePlanLibrary } from "../api/library";
import { useProfileMonths } from "../api/profile";
import { usePlan } from "../api/resources";
import { useProfile } from "../api/social";
import { CallsFailedLine } from "../insights/CallsFailedLine";
import { readFailed } from "../profile/profile-model";
import { GroupedList, IconTile } from "../ui/GroupedList";
import { HeaderCapsule } from "../ui/HeaderCapsule";
import { SkeletonCard } from "../ui/Skeleton";
import { Symbol } from "../ui/Symbol";
import { Text } from "../ui/Text";
import { useModalClose } from "../ui/use-modal-close";
import { useTheme } from "../ui/ThemeProvider";
import { headerActions } from "../ui/stackOptions";
import { focusBack, type FocusTarget } from "./PersonRow";
import { PersonNotFound } from "./PersonScreen";
import {
  hasSendSources,
  SEND_SECTIONS,
  sendSourcesOf,
  sourceKey,
  type SendSourceItem,
} from "./send-sources";
import { KIND_SYMBOL, sendConfirmHref } from "./social-model";

/**
 * S1 Send a workout (Overload 2.0 B, spec §11.1, §8.4; design §6.10;
 * RD-B-16, RD-B-42, RD-B-60, RD-B-119): a sheet over the person's profile
 * listing the lifter's OWN sources in three sections (this block's
 * workouts, recent workouts, blocks), read from the shipped `GET /plan`,
 * `GET /history/calendar` and `GET /mesocycles`. Choosing one opens the
 * shipped Send in Overload confirmation straight on this person
 * (`share-send?to=`), which sends through the shipped `POST /invitations`.
 *
 * Nothing here knows whether the person accepts workouts: the list is the
 * same for every person the lifter can open, and a refusal (not accepting,
 * the cap, the rate limit, not found) is the shipped message after Send is
 * confirmed. A person who can't be found gets the one not-found state; one
 * the lifter blocked (or the lifter themself) closes the sheet onto the
 * profile.
 * When the confirmation closes, VoiceOver focus returns to the row it came
 * from.
 */
export function SendPickerScreen({ username }: { username: string }) {
  const { colors, spacing } = useTheme();
  const close = useModalClose();
  const person = useProfile(username);
  const notFound =
    username === "" ||
    (person.error instanceof ApiError && person.error.code === "not_found");
  const p = person.data;
  const name = p ? personName(p) : `@${username}`;

  const plan = usePlan(null);
  const library = usePlanLibrary();
  const [thisMonth] = useProfileMonths([null]);
  const prev = thisMonth.data?.prevMonth ?? null;
  const [lastMonth] = useProfileMonths(prev ? [prev] : []);
  const reads = [plan, library, thisMonth, ...(prev ? [lastMonth] : [])];
  const failed = reads.some((r) => r !== undefined && readFailed(r));
  const sources =
    plan.data && library.data && thisMonth.data && (!prev || lastMonth?.data)
      ? sendSourcesOf({
          plan: plan.data,
          months: [thisMonth.data, lastMonth?.data],
          library: library.data,
        })
      : null;

  const rows = useRef(new Map<string, FocusTarget | null>());
  const chosen = useRef<string | null>(null);
  // Back from the confirmation: focus returns to the row (RD-B-94).
  useFocusEffect(
    useCallback(() => {
      const key = chosen.current;
      if (!key) return;
      chosen.current = null;
      focusBack({ current: rows.current.get(key) ?? null });
    }, []),
  );

  const header = (
    <Stack.Screen
      options={{
        title: PROFILE_COPY.sendToTitle(name),
        ...headerActions({
          right: (
            <HeaderCapsule
              testID="send-picker-close"
              icon={icons.close.sf as never}
              label={PROFILE_COPY.cancel}
              showLabel={false}
              onPress={close}
            />
          ),
        }),
      }}
    />
  );

  // Send is never offered for someone you blocked, or for yourself; a stale
  // link back here closes onto the profile underneath (design §6.9).
  const offLimits = p?.relationship === "blocked" || p?.relationship === "self";
  useEffect(() => {
    if (offLimits) close();
  }, [offLimits, close]);

  let body: React.ReactNode;
  if (notFound) {
    body = <PersonNotFound onSearchAgain={close} />;
  } else if (offLimits) {
    body = null;
  } else if (sources && p) {
    body = hasSendSources(sources) ? (
      SEND_SECTIONS.map(([key, title]) =>
        sources[key].length === 0 ? null : (
          <View key={key} testID={`send-section-${key}`}>
            <GroupedList header={title}>
              {sources[key].map((item) => (
                <SourceRow
                  key={sourceKey(item)}
                  item={item}
                  iconTile={KIND_SYMBOL[item.kind]}
                  rowRef={(el) => {
                    rows.current.set(sourceKey(item), el);
                  }}
                  onPress={() => {
                    chosen.current = sourceKey(item);
                    router.push(
                      sendConfirmHref(
                        item.kind,
                        item.sourceId,
                        item.title,
                        p.username,
                      ),
                    );
                  }}
                />
              ))}
            </GroupedList>
          </View>
        ),
      )
    ) : (
      <Text testID="nothing-to-send" variant="callout" tone="muted">
        {PROFILE_COPY.nothingToSend}
      </Text>
    );
  } else if (failed || readFailed(person)) {
    body = (
      <CallsFailedLine
        testID="sources-failed"
        message={
          readFailed(person)
            ? PROFILE_COPY.personFailed
            : PROFILE_COPY.sourcesFailed
        }
        retrying={reads.some((r) => r?.isFetching) || person.isFetching}
        onRetry={() => {
          if (readFailed(person)) void person.refetch();
          for (const r of reads) if (r && readFailed(r)) void r.refetch();
        }}
      />
    );
  } else {
    body = <SkeletonCard rows={4} />;
  }

  return (
    <>
      {header}
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{
          padding: spacing.lg,
          gap: spacing.lg,
          flexGrow: 1,
        }}
      >
        {body}
      </ScrollView>
    </>
  );
}

function SourceRow({
  item,
  onPress,
  rowRef,
}: {
  item: SendSourceItem;
  /** Read by GroupedList: the divider starts after the tile. */
  iconTile: string;
  onPress: () => void;
  rowRef: (el: FocusTarget | null) => void;
}) {
  const { colors, spacing } = useTheme();
  return (
    <Pressable
      ref={rowRef}
      testID={`send-source-${sourceKey(item)}`}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, ${item.subtitle}`}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 60,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.md,
        backgroundColor: pressed ? colors.muted : "transparent",
      })}
    >
      <IconTile name={KIND_SYMBOL[item.kind]} />
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <Text variant="bodyStrong">{item.title}</Text>
        <Text variant="caption" tone="muted">
          {item.subtitle}
        </Text>
      </View>
      <Symbol
        name={icons.disclosure.sf as never}
        size={14}
        color={colors.mutedForeground}
      />
    </Pressable>
  );
}
