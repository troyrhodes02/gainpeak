import { useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { Stack, router } from "expo-router";
import { CARD_COPY } from "@overload/shared/cards/copy";
import { progressCardHref } from "../cards/card-model";
import { GroupedList, ListRow } from "../ui/GroupedList";
import { checkLoggedReps } from "@overload/shared/logging/reps";
import { checkWeight } from "@overload/shared/logging/weight";
import type { WeightInput } from "@overload/shared/contracts/units";
import type { WeightUnit } from "@overload/shared/units/weight-unit";
import { unitLabel, unitSpokenName } from "@overload/shared/units/format";
import { ApiError } from "../api/errors";
import { useEditSet, useLoggedWorkout, useWorkout } from "../api/training";
import { longDateLabel } from "../today/date";
import { Banner } from "../ui/Banner";
import { Button } from "../ui/Button";
import { haptic } from "../ui/haptics";
import { LoadErrorState } from "../ui/LoadErrorState";
import { SkeletonCard } from "../ui/Skeleton";
import { StateView } from "../ui/StateView";
import { Text } from "../ui/Text";
import { TextField, type TextInputHandle } from "../ui/TextField";
import { fontFamily, textSize } from "../ui/theme";
import { useModalClose } from "../ui/use-modal-close";
import { useTheme } from "../ui/ThemeProvider";
import { useWeightUnit } from "../units/weight-unit";
import { parseRepsText, parseWeightText } from "./card-model";
import {
  editSetBody,
  editSetChanged,
  editSetPrefill,
  enteredWeight,
  findEditableSet,
  loggedAsLine,
  weightUntouched,
  type EditableSet,
} from "./edit-set-model";
import { changeFailureMessage } from "./messages";
import { RirPicker } from "./RirPicker";
import { headerActions } from "../ui/stackOptions";

/**
 * E1 Edit set (Pitch 21f design §6, §15; RD-9, RD-10, RD-13): correct one
 * saved set's weight, reps, and RIR. It opens on the server's stored values
 * and becomes real only on the server's answer. The set's exercise, gym,
 * number, and date can't be changed here, and no set is created or removed.
 *
 * Cancel and Save are in the header, so the keyboard can never cover them.
 */
export function EditSetScreen({
  loggedSessionId,
  loggedSetId,
  from,
}: {
  loggedSessionId: string;
  loggedSetId: string;
  /** Which read holds the stored values: the workout, or its History record. */
  from: "workout" | "history";
}) {
  const { spacing } = useTheme();
  // The opening screen already holds the stored values: read its cache, and
  // fetch only when there is nothing cached (a cold deep link).
  const workout = useWorkout(loggedSessionId, {
    enabled: from === "workout",
    refetchOnMount: false,
  });
  const record = useLoggedWorkout(loggedSessionId, {
    enabled: from === "history",
    refetchOnMount: false,
  });
  const close = useModalClose();
  const query = from === "workout" ? workout : record;
  const source =
    from === "workout" ? workout.data?.workout : record.data?.detail;
  // The stored values the sheet opened on: taken from the first answer that
  // holds the set (state adjusted during render), so a refetch behind the
  // sheet never rewrites what the lifter is typing over.
  const [original, setOriginal] = useState<EditableSet | null>(null);
  if (original === null && source) {
    const found = findEditableSet(source, loggedSetId);
    if (found) setOriginal(found);
  }

  const cancel = (
    <Button
      label="Cancel"
      variant="text"
      accessibilityHint="Closes without changing the set"
      onPress={close}
    />
  );

  if (!original) {
    return (
      <>
        <Stack.Screen
          options={{ title: "Edit set", ...headerActions({ left: cancel }) }}
        />
        <View style={{ padding: spacing.lg }}>
          {!source ? (
            query.isError ? (
              <LoadErrorState
                error={query.error}
                subject="This set"
                request={
                  from === "workout"
                    ? `GET /workouts/${loggedSessionId}`
                    : `GET /history/${loggedSessionId}`
                }
                byId
                onRetry={() => void query.refetch()}
                retrying={query.isFetching}
              />
            ) : (
              <SkeletonCard rows={3} />
            )
          ) : (
            <StateView
              title="This set isn't available."
              message="It may have changed on another device. Go back and open it again."
              action={{ label: "Close", onPress: close }}
            />
          )}
        </View>
      </>
    );
  }
  return (
    <EditSetForm
      loggedSessionId={loggedSessionId}
      original={original}
      cancel={cancel}
      close={close}
      // Pitch 28 R1 (design §16.2, RD-36): a finished workout's set, opened
      // from History, can become a card. Never an in-progress one.
      cardable={from === "history" && record.data?.detail.finished === true}
    />
  );
}

type Field = "weight" | "reps";

function EditSetForm({
  loggedSessionId,
  original,
  cancel,
  close,
  cardable,
}: {
  loggedSessionId: string;
  original: EditableSet;
  cancel: React.ReactElement;
  /** Shows "Share as card" (a finished workout's set, from History). */
  cardable: boolean;
  /** Goes back once, and only while this modal is still open. */
  close: () => void;
}) {
  const { colors, spacing } = useTheme();
  const editSet = useEditSet();
  const needsWeight = original.requiresExternalWeight;
  // Weight Units (A4c design Screen 4): the box is in the account's unit as
  // the sheet opened, kept for its life, so a unit change from the web
  // mid-edit never reads the box's number in the other unit (RD-E-117).
  const liveUnit = useWeightUnit();
  const [unit] = useState<WeightUnit>(liveUnit);
  const [weight, setWeight] = useState(() => editSetPrefill(original, unit));
  const [reps, setReps] = useState(String(original.reps));
  const [rir, setRir] = useState<number | null>(original.rir);
  const [fieldError, setFieldError] = useState<{
    field: Field;
    message: string;
  } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const weightRef = useRef<TextInputHandle>(null);
  const repsRef = useRef<TextInputHandle>(null);
  const saving = useRef(false);

  const changed = editSetChanged(
    original,
    { weightText: weight, reps: parseRepsText(reps), rir },
    unit,
  );
  const loggedAs = needsWeight ? loggedAsLine(original, weight, unit) : null;

  function fail(field: Field, message: string) {
    setFieldError({ field, message });
    void haptic.warning();
    (field === "weight" ? weightRef : repsRef).current?.focus();
  }

  async function save() {
    // A synchronous guard: a second tap before the re-render sends nothing.
    if (saving.current) return;
    let typed: WeightInput | null = null;
    if (needsWeight) {
      if (
        original.weightLbs !== null &&
        weightUntouched(original, weight, unit)
      ) {
        // Left as shown: sent back exactly as it was entered (RD-E-104), so
        // the set stays as stored and only reps or RIR change.
        typed = enteredWeight({ ...original, weightLbs: original.weightLbs });
      } else {
        // The server's own rules, in the box's unit, run first so nothing
        // invalid is sent (A4c §12).
        const checked = checkWeight(parseWeightText(weight), unit);
        if (!checked.ok) return fail("weight", checked.message);
        typed = { value: checked.value, unit };
      }
    }
    const checkedReps = checkLoggedReps(parseRepsText(reps));
    if (!checkedReps.ok) return fail("reps", checkedReps.message);
    saving.current = true;
    setFieldError(null);
    setFailure(null);
    try {
      await editSet.mutateAsync({
        loggedSessionId,
        loggedSetId: original.loggedSetId,
        body: editSetBody(original, {
          weight: typed,
          reps: checkedReps.value,
          rir,
        }),
      });
      void haptic.light();
      close();
    } catch (error) {
      void haptic.warning();
      const details = error instanceof ApiError ? error.details : {};
      // A refused weight is reported under the field sent (RD-E-92).
      const weightError = details.weight ?? details.weightLbs;
      if (weightError) fail("weight", weightError);
      else if (details.reps) fail("reps", details.reps);
      else {
        setFailure(
          details.rir ??
            changeFailureMessage(
              error,
              "save",
              "Your correction is still here.",
            ),
        );
      }
    } finally {
      saving.current = false;
    }
  }

  const number = {
    ...textSize("xl"),
    fontFamily: fontFamily.semibold,
    fontVariant: ["tabular-nums" as const],
    minHeight: 52,
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: `Edit set ${original.setNumber}`,
          ...headerActions({
            left: cancel,
            right: (
              <Button
                label="Save"
                variant="text"
                loading={editSet.isPending}
                disabled={!changed}
                accessibilityHint="Saves this correction"
                onPress={() => void save()}
              />
            ),
          }),
        }}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
      >
        <View style={{ gap: spacing.xxs }}>
          <Text weight="medium" accessibilityRole="header">
            {original.exerciseName}
          </Text>
          {original.dateIso ? (
            <Text size="sm" tone="muted">
              {longDateLabel(original.dateIso)}
            </Text>
          ) : null}
        </View>

        {failure ? <Banner message={failure} /> : null}

        {needsWeight ? (
          <TextField
            ref={weightRef}
            label={`Weight (${unitLabel(unit)})`}
            accessibilityLabel={`Weight in ${unitSpokenName(unit)}`}
            hint={loggedAs ?? undefined}
            value={weight}
            keyboardType="decimal-pad"
            selectTextOnFocus
            editable={!editSet.isPending}
            error={fieldError?.field === "weight" ? fieldError.message : null}
            onChangeText={(t) => {
              setWeight(t);
              if (fieldError?.field === "weight") setFieldError(null);
            }}
            style={number}
          />
        ) : (
          <Text size="sm" tone="muted">
            Bodyweight — reps only.
          </Text>
        )}

        <TextField
          ref={repsRef}
          label="Reps"
          value={reps}
          keyboardType="number-pad"
          selectTextOnFocus
          editable={!editSet.isPending}
          error={fieldError?.field === "reps" ? fieldError.message : null}
          onChangeText={(t) => {
            setReps(t);
            if (fieldError?.field === "reps") setFieldError(null);
          }}
          style={number}
        />

        <View style={{ gap: spacing.sm }}>
          <Text size="sm" weight="medium">
            RIR (optional)
          </Text>
          <RirPicker
            setNumber={original.setNumber}
            value={rir}
            showLabel={false}
            disabled={editSet.isPending}
            onChange={setRir}
          />
          <Text size="xs" tone="muted">
            {rir === null
              ? "Not recorded."
              : "Tap the selected value to clear."}
          </Text>
        </View>

        <Text size="xs" tone="muted">
          This corrects the record. It doesn&apos;t move the set to another
          exercise, gym, or day.
        </Text>

        {cardable ? (
          <GroupedList>
            <ListRow
              icon="square.and.arrow.up"
              title={CARD_COPY.shareAsCard}
              accessory="chevron"
              accessibilityHint={CARD_COPY.shareAsCardHint}
              onPress={() =>
                router.push(progressCardHref("set", original.loggedSetId))
              }
            />
          </GroupedList>
        ) : null}
      </ScrollView>
    </>
  );
}
