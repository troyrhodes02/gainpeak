import { useEffect, useRef, useState, type RefObject } from "react";
import {
  Alert,
  Animated,
  InputAccessoryView,
  Keyboard,
  Pressable,
  TextInput,
  useWindowDimensions,
  View,
  type HostInstance,
  type TextInputInstance,
} from "react-native";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import type {
  ExerciseCardDto,
  WorkoutDto,
} from "@overload/shared/contracts/logging";
import { icons } from "@overload/shared/design/icons";
import type { CallHelpInput } from "@overload/shared/help/contextual";
import { checkLoggedReps } from "@overload/shared/logging/reps";
import { rirSpoken } from "@overload/shared/logging/rir";
import {
  formatWeight,
  offerValue,
  weightToSend,
} from "@overload/shared/logging/set-entry";
import { weightGuidance } from "@overload/shared/logging/weight-guidance";
import { checkWeight } from "@overload/shared/logging/weight";
import {
  readWeight,
  stepReps,
  stepSpoken,
  stepWeight,
  weightSteps,
  REPS_STEP_LABEL,
} from "@overload/shared/logging/increments";
import { unitLabel, unitSpokenName } from "@overload/shared/units/format";
import type { WeightUnit } from "@overload/shared/units/weight-unit";
import {
  exerciseRing,
  logSetSpoken,
  logSetValue,
  prefillHint,
  targetLine,
  type WorkoutActionKey,
} from "@overload/shared/logging/workout-nav";
import { ApiError } from "../api/errors";
import {
  invalidateTraining,
  useEditPlannedSets,
  useLogSet,
  useSetSkipped,
} from "../api/training";
import { announce, useAnnounce } from "../ui/announce";
import { useLargeText } from "../ui/dynamic-type";
import { Button } from "../ui/Button";
import { haptic } from "../ui/haptics";
import { Ring } from "../ui/Ring";
import { Symbol } from "../ui/Symbol";
import { Text } from "../ui/Text";
import { Surface, TopLight } from "../ui/Surface";
import { AddedTag } from "./AddedTag";
import { HelpButton } from "../help/HelpButton";
import { InsightBlock } from "../insights/InsightBlock";
import type { InsightView } from "./insight-model";
import { fontFamily, roleStyle } from "../ui/theme";
import {
  fittedSetEntryNumeralSize,
  setEntryFieldEm,
  setEntryNumeralEm,
  SET_ENTRY_BOX,
  SET_ENTRY_TEXT_SCALE_CAP,
} from "@overload/shared/design/set-entry";
import { useTheme } from "../ui/ThemeProvider";
import { useWeightUnit } from "../units/weight-unit";
import type { CardSwipe } from "./card-swipe";
import { ExerciseActionsRow } from "./ExerciseActionsRow";
import { fewerSetsConfirmation, showMoreActions } from "./exercise-actions";
import { RirPicker } from "./RirPicker";
import { StepChip } from "./StepChip";
import { loggedSetAnnouncement, setValueParts, setValueSpoken } from "./labels";
import { changeFailureMessage, needsRefresh } from "./messages";
import {
  addExerciseHref,
  changeExerciseHref,
  editSetHref,
  exerciseAboutHref,
  swapHref,
} from "./routes";
import {
  cardActiveSet,
  cardContext,
  cardMode,
  cardOffer,
  isOpenEnded,
  nextExtraSetNumber,
  parseRepsText,
  parseWeightText,
  savedWorkingSets,
} from "./card-model";

/**
 * One keypad bar per input, with an id unique to that input (OVE-213). React
 * Native's InputAccessoryView attaches its bar to the FIRST text input in the
 * window with its nativeID, once, when the bar mounts. A shared id left reps
 * and every later set's inputs with no bar, so Log set sat under the keyboard.
 * Each bar now mounts beside its own input, inside the set's keyed row.
 */
export function keypadBarId(
  loggedExerciseId: string,
  setNumber: number,
  field: "weight" | "reps",
): string {
  return `overload-set-entry-${loggedExerciseId}-${setNumber}-${field}`;
}

/**
 * The keypad bar's optional left action (Next on weight). The bar never
 * saves a set: Log set is its own pinned button (Pitch 25 OVE-274).
 */
type BarAction = { label: string; onPress: () => void };

/**
 * `rir` null: not chosen, so nothing is sent and none is recorded (never 0).
 * `weightUnit` is the unit a typed weight was typed in (Weight Units, A4c
 * §8.2): a typed weight is never read in another unit, so after a unit
 * change the box goes back to the offer instead (GainPeak RD-E-107).
 */
type Draft = {
  weight: string | null;
  weightUnit?: WeightUnit;
  reps: string;
  rir: number | null;
};

/**
 * Typed values the screen keeps per exercise while the workout is open, so
 * swiping or jumping away and back never loses them. Never stored.
 */
export type DraftStore = Map<string, Record<number, Draft>>;
const EMPTY: Draft = { weight: null, reps: "", rir: null };
type FieldError = { field: "weight" | "reps"; message: string };

/** The message for a save that never reached a server answer (RD-9). */
export function saveFailureMessage(error: ApiError): string {
  return changeFailureMessage(error, "save", "Your numbers are still here.");
}

/**
 * What the pinned Log set button shows for the card's current set (Overload
 * 2.0 A3 workout design §9.7). Null when the card has nothing to log: the
 * screen then shows its forward action instead.
 */
export type LogSetState = {
  setNumber: number;
  /** "185 × 8" once the editor holds a readable weight and reps, else null. */
  value: string | null;
  /** The value spoken after the label: "185 pounds for 8 reps". */
  spokenValue: string | null;
  saving: boolean;
  disabled: boolean;
};

/**
 * W1's logging card (Pitch 21e design §6, §15), in the Overload 2.0 Layered
 * workout design (A3 workout design §9.3–§9.5): the title, target and set
 * ring, the call panel, Last time, the set rows with the inline editor for the
 * current set, and the four actions under the card. A row turns logged only
 * when the server's 200 puts it in the workout (the cache merge in useLogSet),
 * so a failed save can never look saved. The weight box holds the offer
 * (cardOffer) until the lifter types or steps; reps are never offered. Drafts
 * live only in this component. Log set is the screen's pinned button: the
 * card reports its state with `onLogSetChange` and puts its save behind
 * `logSetRef`.
 */
export function ExerciseCard({
  card,
  workout,
  position,
  onPlannedSetsDone,
  activeRowRef,
  onActiveRowLayout,
  onKeyboardDismissed,
  insight,
  step,
  onStepChange,
  onLogSetChange,
  logSetRef,
  swipe,
  navigation,
  draftStore,
}: {
  card: ExerciseCardDto;
  workout: WorkoutDto;
  position: { index: number; total: number };
  /** Called when a saved set leaves nothing to log on this card. */
  onPlannedSetsDone?: () => void;
  /** The active set's row, which the screen keeps above the keyboard. */
  activeRowRef?: React.Ref<HostInstance>;
  /** The active row moved or changed size (a set saved, an error showed). */
  onActiveRowLayout?: () => void;
  /** The card put the keyboard away after a save (OVE-274). */
  onKeyboardDismissed?: () => void;
  /**
   * This card's call (Pitch 21g), shown only while the card is loggable. The
   * card never reads it for input: the weight box keeps its own offer.
   */
  insight?: {
    view: InsightView;
    expanded: boolean;
    onToggle: () => void;
    onRetry: () => void;
    /**
     * The CURRENT call's kind and suggested load (OVE-229), only while a call
     * is shown; null otherwise (loading, failed, locked, Free), so a stale or
     * withheld number can never be offered. `suggestedByUnit` is the same
     * suggestion in both units (Weight Units), when the server sent it.
     */
    guidance?: {
      callKind: string;
      suggestedLbs: number | null;
      suggestedByUnit?: { lb: number; kg: number } | null;
    } | null;
    /**
     * Overload 2.0 A5 CX1: the shown call as the help sheet explains it,
     * built from the gated call the server returned; null with no call.
     */
    help?: CallHelpInput | null;
  };
  /** The weight step for − and + (RD-A3-13: chosen per exercise, kept by the screen). */
  step?: number;
  onStepChange?: (step: number) => void;
  /** The pinned Log set's state for this card, or null with nothing to log. */
  onLogSetChange?: (state: LogSetState | null) => void;
  /** The pinned Log set calls this to save the current set. */
  logSetRef?: RefObject<(() => void) | null>;
  /** The card body's swipe (design §9.2). */
  swipe?: CardSwipe;
  /** VoiceOver's Previous and Next exercise actions (design §9.2). */
  navigation?: {
    previous: (() => void) | null;
    next: (() => void) | null;
  };
  /** Keeps this card's typed values while the lifter is on another card. */
  draftStore?: DraftStore;
}) {
  const { colors, radius, spacing, scheme } = useTheme();
  const large = useLargeText();
  const client = useQueryClient();
  // Weight Units (A4c design Screen 3): every weight on the card is typed,
  // stepped, offered and read in the account's unit, and every weight sent
  // carries its own unit (never interpreted by the preference on the server).
  const unit = useWeightUnit();
  const logSet = useLogSet();
  const setSkipped = useSetSkipped();
  const editPlanned = useEditPlannedSets();
  const [drafts, setDrafts] = useState<Record<number, Draft>>(
    () => draftStore?.get(card.loggedExerciseId) ?? {},
  );
  useEffect(() => {
    draftStore?.set(card.loggedExerciseId, drafts);
  }, [draftStore, card.loggedExerciseId, drafts]);
  /** The extra set the lifter asked for with Add set (Pitch 21f RD-11). */
  const [extraRow, setExtraRow] = useState<number | null>(null);
  /** Add set was just pressed: its new row takes focus once it has inputs. */
  const focusExtra = useRef(false);
  /** A swap, skip, or undo that failed or was refused (Pitch 21f). */
  const [changeError, setChangeError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<FieldError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // iOS ignores the live regions: each message is spoken as it appears (A6).
  useAnnounce(changeError);
  useAnnounce(fieldError?.message);
  useAnnounce(notice);
  /** The weight field has focus: the hint reads "Type a weight". */
  const [typingWeight, setTypingWeight] = useState(false);
  const weightRef = useRef<TextInputInstance>(null);
  const repsRef = useRef<TextInputInstance>(null);
  /** The set whose confirmed save closes the keyboard (OVE-274). */
  const focusAfter = useRef<number | null>(null);

  const mode = cardMode(card);
  const needsWeight = card.requiresExternalWeight;
  const weightStep = step ?? weightSteps(card.equipmentType, unit).suggested;
  // Pending only until the server's record holds that set number.
  const pendingExtra =
    extraRow !== null && !card.sets.some((s) => s.setNumber === extraRow)
      ? extraRow
      : null;
  const active = mode === "log" ? cardActiveSet(card, pendingExtra) : null;
  const rows =
    pendingExtra !== null
      ? [
          ...card.sets,
          {
            setNumber: pendingExtra,
            loggedSetId: null,
            weightLbs: null,
            reps: null,
            rir: null,
            saved: false,
            extra: true,
          },
        ]
      : card.sets;
  const offer = cardOffer(card, unit);
  const stored = active !== null ? (drafts[active] ?? EMPTY) : EMPTY;
  // A weight typed in another unit (before a unit change) is dropped, never
  // reinterpreted (A4c §8.2): the box shows the offer again.
  const draft: Draft =
    stored.weight !== null && (stored.weightUnit ?? "lb") !== unit
      ? { ...stored, weight: null, weightUnit: undefined }
      : stored;
  // An untouched box always shows the current offer; a typed one stays theirs.
  const weightText =
    draft.weight ?? (offer ? formatWeight(offerValue(offer)) : "");
  // The server's suggestion in this unit (gated: absent on Free). An older
  // server without per-unit numbers offers nothing in kilograms.
  const suggestedLbs = insight?.guidance?.suggestedLbs ?? null;
  const suggestedInUnit =
    suggestedLbs === null
      ? null
      : (insight?.guidance?.suggestedByUnit?.[unit] ??
        (unit === "lb" ? suggestedLbs : null));
  // How the box relates to the call (Pitch 21g OVE-229; the web card uses
  // the same rule): "last time's weight, not adjusted" under a change call,
  // and the server's number as a one-tap choice for the unsaved box.
  const guidance = weightGuidance({
    offer,
    typed: draft.weight,
    callKind: insight?.guidance?.callKind ?? null,
    suggestedLbs: suggestedInUnit === null ? null : suggestedLbs,
    suggested: suggestedInUnit,
    unit,
    externalLoad: needsWeight,
    anySaved: card.sets.some((s) => s.saved),
  });
  const showCaption =
    needsWeight && draft.weight === null && guidance.caption !== null;
  const saving = logSet.isPending;
  /** The exercise itself is changing: nothing else on the card may be sent. */
  const changing = setSkipped.isPending || editPlanned.isPending;
  const context = cardContext(card, workout, unit);
  const ring = exerciseRing(card);

  // The pinned Log set (design §9.7): what it shows for this card.
  const weightNow = needsWeight ? readWeight(weightText) : null;
  const value =
    active !== null ? logSetValue(weightNow, draft.reps, needsWeight) : null;
  const spokenValue =
    active !== null && value
      ? logSetSpoken(active, weightNow, draft.reps, needsWeight, unit).replace(
          `Log set ${active}, `,
          "",
        )
      : null;
  useEffect(() => {
    onLogSetChange?.(
      active === null
        ? null
        : {
            setNumber: active,
            value,
            spokenValue,
            saving,
            disabled: changing,
          },
    );
  }, [onLogSetChange, active, value, spokenValue, saving, changing]);
  useEffect(
    () => () => {
      onLogSetChange?.(null);
    },
    [onLogSetChange],
  );

  // After the lifter's own save, once the card SHOWS that set confirmed: the
  // keyboard closes and nothing is focused (Pitch 25 OVE-274). The next set
  // is ready on the card (its row is already there), but the lifter chooses
  // when to type — resting, scrolling, or moving to another exercise first.
  // After the last planned set the card hands over to Next/Finish.
  useEffect(() => {
    const n = focusAfter.current;
    if (n === null || saving) return;
    if (!card.sets.some((x) => x.setNumber === n && x.saved)) return;
    focusAfter.current = null;
    onKeyboardDismissed?.();
    Keyboard.dismiss();
    if (active === null) onPlannedSetsDone?.();
  }, [card.sets, saving, active, onPlannedSetsDone, onKeyboardDismissed]);

  // Add set: the new extra row's weight is offered ("same as set N"), so
  // focus goes to reps; with nothing to offer, to weight.
  useEffect(() => {
    if (!focusExtra.current || pendingExtra === null) return;
    if (active !== pendingExtra) return;
    focusExtra.current = false;
    const target = needsWeight && weightText === "" ? weightRef : repsRef;
    target.current?.focus();
  }, [pendingExtra, active, needsWeight, weightText]);

  function addExtraSet() {
    const next = nextExtraSetNumber(card);
    if (next === null) return;
    setNotice(null);
    focusExtra.current = true;
    setExtraRow(next);
  }

  function setDraft(n: number, patch: Partial<Draft>) {
    setDrafts((d) => ({
      ...d,
      [n]: {
        ...(d[n] ?? EMPTY),
        ...patch,
        // A typed weight remembers its unit (A4c §8.2).
        ...("weight" in patch ? { weightUnit: unit } : {}),
      },
    }));
  }

  function fail(error: FieldError) {
    setFieldError(error);
    void haptic.warning();
    (error.field === "weight" ? weightRef : repsRef).current?.focus();
  }

  function openSwap() {
    // Never while a set is on its way: the server allows a swap only before
    // the first set, and a swap that overtook a stalled save would leave that
    // set recorded against the substitute (review finding 2).
    if (saving || changing) return;
    Keyboard.dismiss();
    setChangeError(null);
    router.push(swapHref(workout.loggedSessionId, card.loggedExerciseId));
  }

  /**
   * Change exercise (OVE-319): the picker asks before the logged sets move.
   * Never while a set is on its way, so the set lands before the change.
   */
  function openChange() {
    if (saving || changing) return;
    Keyboard.dismiss();
    setChangeError(null);
    router.push(
      changeExerciseHref(workout.loggedSessionId, card.loggedExerciseId),
    );
  }

  /** Mark not done, or undo that. The card changes only on the server's 200. */
  async function markSkipped(skipped: boolean) {
    if (changing || saving) return;
    setChangeError(null);
    try {
      await setSkipped.mutateAsync({
        loggedSessionId: workout.loggedSessionId,
        loggedExerciseId: card.loggedExerciseId,
        skipped,
      });
      void haptic.light();
    } catch (error) {
      void haptic.warning();
      setChangeError(changeFailureMessage(error, "update this exercise"));
      // Refused because the workout moved on elsewhere: show its real state.
      if (needsRefresh(error)) {
        void invalidateTraining(client, workout.loggedSessionId);
      }
    }
  }

  /** The actions row (design §9.5, RD-A3-15). */
  function onAction(key: WorkoutActionKey) {
    if (saving || changing) return;
    if (key === "swap") openSwap();
    else if (key === "correct") openChange();
    // Didn't do, and on a Wing-It exercise with no sets "Remove": the same
    // "not done" mark (Pitch 25 RD-23 hides a removed Wing-It exercise).
    else if (key === "didntDo") void markSkipped(true);
    else if (key === "addExercise") {
      Keyboard.dismiss();
      router.push(addExerciseHref(workout.loggedSessionId));
    }
  }

  /** More: the rarer things to do to this exercise (RD-A3-15). */
  async function openMore() {
    if (saving || changing) return;
    // Never open a sheet over a half-covered screen.
    Keyboard.dismiss();
    const action = await showMoreActions(card, workout);
    if (action === "details")
      router.push(exerciseAboutHref(card.performedExerciseId));
    else if (action === "fewer_sets") askFewerSets();
  }

  /**
   * Count the sets already logged as this workout's plan (design P1, RD-12).
   * The one change here that can't be undone, so it asks first. The server
   * lowers this occurrence only and removes no set.
   */
  function askFewerSets() {
    const ask = fewerSetsConfirmation({
      name: card.performedExerciseName,
      plannedSets: card.plannedSets,
      savedWorkingSets: savedWorkingSets(card),
    });
    if (!ask) return;
    Alert.alert(ask.title, ask.message, [
      { text: "Cancel", style: "cancel" },
      {
        text: ask.confirm,
        onPress: () => void lowerPlannedSets(ask.plannedSets),
      },
    ]);
  }

  async function lowerPlannedSets(plannedSets: number) {
    if (changing || saving) return;
    setChangeError(null);
    try {
      await editPlanned.mutateAsync({
        loggedSessionId: workout.loggedSessionId,
        loggedExerciseId: card.loggedExerciseId,
        plannedSets,
      });
      void haptic.light();
    } catch (error) {
      void haptic.warning();
      setChangeError(changeFailureMessage(error, "change the planned sets"));
      if (needsRefresh(error)) {
        void invalidateTraining(client, workout.loggedSessionId);
      }
    }
  }

  async function confirm() {
    if (active === null || saving || changing) return;
    const n = active;
    let weight: number | null = null;
    if (needsWeight) {
      // The server's own rule, run first so nothing invalid is sent (RD-10),
      // in the unit the box is typed in (A4c §12).
      const checked = checkWeight(parseWeightText(weightText), unit);
      if (!checked.ok)
        return fail({ field: "weight", message: checked.message });
      weight = checked.value;
    }
    const reps = checkLoggedReps(parseRepsText(draft.reps));
    if (!reps.ok) return fail({ field: "reps", message: reps.message });
    setFieldError(null);
    setNotice(null);
    focusAfter.current = n;
    try {
      const saved = await logSet.mutateAsync({
        loggedSessionId: workout.loggedSessionId,
        loggedExerciseId: card.loggedExerciseId,
        setNumber: n,
        // An untouched RIR sends no `rir`: the server stores "not recorded",
        // never 0 (Pitch 21f RD-8). A bodyweight set sends no weight.
        // Weight Units (A4c RD-U8): the typed value with its own unit; a box
        // still reading the offer sends the offer exactly as it was entered
        // (GainPeak RD-E-112), so 180 lb shown as 81.65 kg stays 180 lb.
        body: {
          ...(needsWeight && weight !== null
            ? { weight: weightToSend(offer, weight, unit) }
            : {}),
          reps: reps.value,
          ...(draft.rir !== null ? { rir: draft.rir } : {}),
        },
      });
      setDrafts((d) => {
        const rest = { ...d };
        delete rest[n];
        return rest;
      });
      void haptic.light();
      // VoiceOver hears what was saved (A6 RD-A6-29), queued behind the
      // focus moving to the next set so neither cuts the other off
      // (RD-A6-119).
      announce(loggedSetAnnouncement(n, saved, unit));
    } catch (error) {
      focusAfter.current = null;
      void haptic.warning();
      const e =
        error instanceof ApiError
          ? error
          : new ApiError("unavailable", "Couldn't save.");
      const details = e.details;
      if (e.code === "conflict") {
        setNotice(`Set ${n} was already logged.`);
        void invalidateTraining(client, workout.loggedSessionId);
      } else if (
        e.code === "invalid_state_transition" ||
        e.code === "not_found"
      ) {
        setNotice(e.message);
        void invalidateTraining(client, workout.loggedSessionId);
      } else if (details.weight ?? details.weightLbs) {
        // A refused weight is reported under the field sent (RD-E-92).
        fail({
          field: "weight",
          message: details.weight ?? details.weightLbs,
        });
      } else if (details.reps) {
        fail({ field: "reps", message: details.reps });
      } else if (details.rir) {
        // Not reachable from the chips (an older build): never blame reps.
        setNotice(details.rir);
      } else if (details.setNumber) {
        // The extra-set limit or order: the server's sentence, on the card.
        setNotice(e.message);
      } else {
        setNotice(saveFailureMessage(e));
      }
    }
  }

  // The pinned Log set saves through the card's own confirm (design §9.7).
  useEffect(() => {
    if (!logSetRef) return;
    logSetRef.current = () => void confirm();
  });

  /** One tap of − or + on the weight (OD-13): nothing is saved. */
  function stepWeightBy(n: number, direction: 1 | -1) {
    const next = stepWeight(weightText, weightStep, direction, unit);
    if (next === null) return;
    setDraft(n, { weight: formatWeight(next) });
    if (fieldError?.field === "weight") setFieldError(null);
  }

  /** One tap of − or + on the reps; empty starts at the plan's bottom (RD-A3-11). */
  const repsStart = isOpenEnded(card) ? 1 : card.plannedRepRange.min;
  function stepRepsBy(n: number, direction: 1 | -1) {
    const next = stepReps(draft.reps, direction, repsStart);
    if (next === null) return;
    setDraft(n, { reps: String(next) });
    if (fieldError?.field === "reps") setFieldError(null);
  }

  // An upcoming row's offered value (`r3.js` 297, `.set.up`): "185 lb × –".
  const offeredRest =
    needsWeight && offer
      ? {
          lead: formatWeight(offerValue(offer)),
          unit: ` ${unitLabel(unit)}`,
          tail: " × –",
        }
      : { lead: "—", unit: "", tail: "" };

  const accessibilityActions = [
    ...(navigation?.previous
      ? [{ name: "previous", label: "Previous exercise" }]
      : []),
    ...(navigation?.next ? [{ name: "next", label: "Next exercise" }] : []),
  ];

  return (
    <View style={{ gap: spacing.sm }}>
      <Animated.View
        {...swipe?.panHandlers}
        onTouchEnd={swipe?.onTouchEnd}
        onTouchCancel={swipe?.onTouchEnd}
        style={swipe?.style}
      >
        {/* Balanced exercise card (`r3.js` 283–286, 617): the hero light
            on top; the name in title2 (23 / 500), the target at 13.5. */}
        <Surface hero style={{ gap: spacing.md }}>
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <View style={{ flex: 1, gap: spacing.xxs }}>
              {/* A3b (design §3): above the name, this workout only. */}
              {card.added ? <AddedTag /> : null}
              <Text
                variant="title2"
                tone={mode === "not_done" ? "muted" : "default"}
                accessibilityRole="header"
                accessibilityHint={`Exercise ${position.index + 1} of ${position.total}`}
                accessibilityActions={
                  accessibilityActions.length > 0
                    ? accessibilityActions
                    : undefined
                }
                onAccessibilityAction={(e) => {
                  if (e.nativeEvent.actionName === "previous")
                    navigation?.previous?.();
                  else if (e.nativeEvent.actionName === "next")
                    navigation?.next?.();
                }}
              >
                {card.performedExerciseName}
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.xs,
                }}
              >
                <Text variant="caption" tone="muted" style={{ flexShrink: 1 }}>
                  {isOpenEnded(card) ? "" : "Target "}
                  <Text
                    variant="caption"
                    style={{ fontFamily: fontFamily.medium }}
                  >
                    {targetLine(card)}
                  </Text>
                  {`${needsWeight ? "" : " · bodyweight, reps only"}${
                    card.isGymVariable && card.gymName
                      ? ` · ${card.gymName}`
                      : ""
                  }`}
                </Text>
                {/* A5 CX3: a machine or cable keeps its weight per gym. */}
                {card.isGymVariable && needsWeight ? (
                  <View style={{ marginVertical: -spacing.sm }}>
                    <HelpButton context="workout.gymWeight" place="workout" />
                  </View>
                ) : null}
              </View>
              {card.swapped ? (
                <Text size="xs" tone="muted">
                  Swapped from {card.plannedExerciseName}
                </Text>
              ) : null}
            </View>
            {ring && mode === "log" ? (
              <Ring
                value={ring.done / ring.planned}
                label={ring.value}
                sublabel={ring.of}
                accessibilityLabel={ring.ariaLabel}
                size={48}
                stroke={3.5}
              />
            ) : null}
            {mode !== "unavailable" ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`More for ${card.performedExerciseName}`}
                accessibilityState={{ disabled: changing || saving }}
                disabled={changing || saving}
                hitSlop={4}
                onPress={() => void openMore()}
                style={({ pressed }) => ({
                  width: 44,
                  height: 44,
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: changing || saving ? 0.5 : pressed ? 0.6 : 1,
                })}
              >
                <Symbol
                  name="ellipsis.circle"
                  size={24}
                  color={colors.mutedForeground}
                />
              </Pressable>
            ) : null}
          </View>

          {changeError ? (
            <Text
              size="sm"
              tone="destructive"
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
            >
              {changeError}
            </Text>
          ) : null}

          {mode === "not_done" ? (
            <View style={{ gap: spacing.md }}>
              <Text tone="muted">
                Not done today. It won&apos;t count toward progression.
              </Text>
              <Button
                label="Undo — I'll log it"
                variant="secondary"
                loading={changing}
                onPress={() => void markSkipped(false)}
              />
            </View>
          ) : mode === "unavailable" ? (
            <View style={{ gap: spacing.xxs }}>
              <Text tone="destructive" weight="medium">
                Unavailable — choose a substitute
              </Text>
              <Text size="sm" tone="muted">
                This planned exercise was archived. Swap in a substitute to log
                it. Your plan isn&apos;t changed.
              </Text>
            </View>
          ) : (
            <>
              {insight && insight.view.kind !== "none" ? (
                <View
                  style={{
                    backgroundColor: colors.surfaceRaised,
                    borderRadius: radius.panel,
                    borderWidth: 1,
                    borderColor: colors.edge,
                    paddingVertical: spacing.md,
                    paddingHorizontal: 14,
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "flex-end",
                      gap: spacing.xs,
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <InsightBlock
                        view={insight.view}
                        expanded={insight.expanded}
                        onToggle={insight.onToggle}
                        onRetry={insight.onRetry}
                      />
                    </View>
                    {/* A5 CX1: the call's "?" exists only beside the call the
                        server returned (a Free account's is withheld). */}
                    {insight.view.kind === "call" && insight.help ? (
                      <View style={{ margin: -spacing.sm }}>
                        <HelpButton
                          context="workout.call"
                          place="workout"
                          call={insight.help}
                        />
                      </View>
                    ) : null}
                  </View>
                </View>
              ) : null}

              <View style={{ gap: spacing.sm }}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: spacing.xs,
                  }}
                >
                  <Symbol
                    name={icons.history.sf as never}
                    size={14}
                    color={colors.mutedForeground}
                  />
                  <Text variant="caption" tone="muted" style={{ flex: 1 }}>
                    {context.line}
                  </Text>
                </View>
                {context.reference ? (
                  // Reference-only history (Prescription-Aware RD): its own
                  // panel, never a prefill, so it can't read as this
                  // workout's weight.
                  <View
                    style={{
                      backgroundColor: colors.surfaceRaised,
                      borderRadius: radius.panel,
                      borderWidth: 1,
                      borderColor: colors.edge,
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.sm,
                    }}
                  >
                    <Text
                      size="sm"
                      tone="muted"
                      accessibilityLabel={context.reference.replace(
                        "For reference:",
                        "For reference,",
                      )}
                    >
                      {context.reference}
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* Balanced set rows (`r3.js` 292–293): 44 tall, 2 apart. */}
              <View style={{ gap: 2 }}>
                {rows.map((s) =>
                  s.saved ? (
                    <LoggedRow
                      key={s.setNumber}
                      set={s}
                      onPress={
                        s.loggedSetId
                          ? () => {
                              Keyboard.dismiss();
                              router.push(
                                editSetHref(
                                  workout.loggedSessionId,
                                  s.loggedSetId as string,
                                  "workout",
                                ),
                              );
                            }
                          : undefined
                      }
                    />
                  ) : s.setNumber === active ? (
                    <View
                      key={s.setNumber}
                      ref={activeRowRef}
                      testID="set-editor"
                      onLayout={onActiveRowLayout}
                      // A touch that starts here never swipes the card
                      // (design-system §8.3: steppers, chip, fields).
                      onTouchStart={swipe?.markNoSwipe}
                      style={{
                        gap: spacing.sm,
                        padding: spacing.sm + 2,
                        marginVertical: 2,
                        borderRadius: radius.editor,
                        borderWidth: 1,
                        borderColor: colors.accentEdge,
                        // The Balanced current set (design.md §3.6): raised
                        // in dark, white in light, the 1-point accent edge
                        // and the 4-point selection halo; no glow (OD-15).
                        backgroundColor:
                          scheme === "dark"
                            ? colors.surfaceRaised
                            : colors.surface,
                      }}
                    >
                      <SelectionHalo radius={radius.editor} />
                      <TopLight inset={24} />
                      <View
                        style={{
                          flexDirection: "row",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: spacing.sm,
                        }}
                      >
                        <Text
                          variant="caption"
                          tone="primary"
                          style={{ fontFamily: fontFamily.semibold }}
                        >
                          {`Set ${s.setNumber}${s.extra ? " · extra" : ""} · Now`}
                        </Text>
                        {(() => {
                          const hint =
                            needsWeight && typingWeight
                              ? "Type a weight"
                              : prefillHint(offer, draft.weight !== null);
                          return hint ? (
                            <Text
                              variant="caption"
                              tone="muted"
                              numberOfLines={1}
                              style={{ flexShrink: 1 }}
                            >
                              {hint}
                            </Text>
                          ) : null;
                        })()}
                      </View>
                      <View style={{ flexDirection: "row", gap: spacing.sm }}>
                        {needsWeight ? (
                          <View style={{ flex: 1, gap: spacing.sm }}>
                            <NumberField
                              ref={weightRef}
                              barId={keypadBarId(
                                card.loggedExerciseId,
                                s.setNumber,
                                "weight",
                              )}
                              barAction={{
                                label: "Next",
                                onPress: () => repsRef.current?.focus(),
                              }}
                              value={weightText}
                              unit={unitLabel(unit)}
                              keyboardType="decimal-pad"
                              label={`Set ${s.setNumber} weight in ${unitSpokenName(unit)}`}
                              hint={
                                showCaption
                                  ? (guidance.caption ?? undefined)
                                  : undefined
                              }
                              invalid={fieldError?.field === "weight"}
                              editable={!saving}
                              onFocusChange={setTypingWeight}
                              onChangeText={(t) => {
                                setDraft(s.setNumber, { weight: t });
                                if (fieldError?.field === "weight")
                                  setFieldError(null);
                              }}
                            />
                            <Stepper
                              decrease={{
                                label: `Decrease weight by ${stepSpoken(weightStep, unit)}`,
                                disabled:
                                  saving ||
                                  stepWeight(
                                    weightText,
                                    weightStep,
                                    -1,
                                    unit,
                                  ) === null,
                                onPress: () => stepWeightBy(s.setNumber, -1),
                              }}
                              increase={{
                                label: `Increase weight by ${stepSpoken(weightStep, unit)}`,
                                disabled:
                                  saving ||
                                  stepWeight(
                                    weightText,
                                    weightStep,
                                    1,
                                    unit,
                                  ) === null,
                                onPress: () => stepWeightBy(s.setNumber, 1),
                              }}
                            >
                              <StepChip
                                equipment={card.equipmentType}
                                unit={unit}
                                step={weightStep}
                                disabled={saving}
                                onChange={(next) => onStepChange?.(next)}
                              />
                            </Stepper>
                          </View>
                        ) : null}
                        <View style={{ flex: 1, gap: spacing.sm }}>
                          <NumberField
                            ref={repsRef}
                            barId={keypadBarId(
                              card.loggedExerciseId,
                              s.setNumber,
                              "reps",
                            )}
                            value={draft.reps}
                            unit="reps"
                            keyboardType="number-pad"
                            label={`Set ${s.setNumber} reps`}
                            invalid={fieldError?.field === "reps"}
                            editable={!saving}
                            onChangeText={(t) => {
                              setDraft(s.setNumber, { reps: t });
                              if (fieldError?.field === "reps")
                                setFieldError(null);
                            }}
                          />
                          <Stepper
                            decrease={{
                              label: "One rep fewer",
                              disabled:
                                saving ||
                                stepReps(draft.reps, -1, repsStart) === null,
                              onPress: () => stepRepsBy(s.setNumber, -1),
                            }}
                            increase={{
                              label: "One rep more",
                              disabled:
                                saving ||
                                stepReps(draft.reps, 1, repsStart) === null,
                              onPress: () => stepRepsBy(s.setNumber, 1),
                            }}
                          >
                            <Text
                              variant="caption"
                              tone="muted"
                              accessibilityElementsHidden
                              importantForAccessibility="no"
                              style={{ fontFamily: fontFamily.medium }}
                            >
                              {REPS_STEP_LABEL}
                            </Text>
                          </Stepper>
                        </View>
                      </View>
                      {showCaption ? (
                        <Text size="xs" tone="muted">
                          {guidance.caption}
                        </Text>
                      ) : null}
                      {guidance.use ? (
                        // The lifter's choice, never automatic: it only
                        // fills this unsaved box (no save, no focus change).
                        <View style={{ alignItems: "flex-start" }}>
                          <Button
                            label={guidance.use.label}
                            variant="text"
                            accessibilityHint="Puts the suggested weight in this set's weight box. Nothing is saved."
                            onPress={() =>
                              setDraft(s.setNumber, {
                                weight: formatWeight(guidance.use!.value),
                              })
                            }
                          />
                        </View>
                      ) : null}
                      {/* Optional, inside the row the screen keeps above the
                          keyboard. It never starts selected and is never
                          carried from the set before (RD-8, RD-A3-16). */}
                      <RirPicker
                        help
                        setNumber={s.setNumber}
                        value={draft.rir}
                        disabled={saving}
                        onChange={(rir) => setDraft(s.setNumber, { rir })}
                      />
                      {fieldError ? (
                        <Text
                          size="sm"
                          tone="destructive"
                          accessibilityRole="alert"
                          accessibilityLiveRegion="polite"
                        >
                          {fieldError.message}
                        </Text>
                      ) : null}
                      {notice ? (
                        // In the active row, so it stays above the keyboard
                        // with the numbers it kept (OVE-213).
                        <Text
                          size="sm"
                          tone="destructive"
                          accessibilityRole="alert"
                          accessibilityLiveRegion="polite"
                        >
                          {notice}
                        </Text>
                      ) : null}
                    </View>
                  ) : (
                    <View
                      key={s.setNumber}
                      accessible
                      accessibilityLabel={`Set ${s.setNumber}${s.extra ? ", extra" : ""}, not logged yet`}
                      style={setRowStyle(radius.panel)}
                    >
                      <SetLabel large={large}>{`Set ${s.setNumber}`}</SetLabel>
                      {/* UX-03 (RD-E-41): no trailing "Next" here; Up next,
                          the next exercise and Log set say what comes. */}
                      <Text
                        tone="muted"
                        style={[
                          setValueText,
                          { fontFamily: fontFamily.regular },
                        ]}
                      >
                        {offeredRest.lead}
                        {offeredRest.unit ? (
                          <Text tone="muted" style={setUnitText}>
                            {offeredRest.unit}
                          </Text>
                        ) : null}
                        {offeredRest.tail}
                      </Text>
                    </View>
                  ),
                )}
              </View>

              {notice && active === null ? (
                <Text
                  size="sm"
                  tone="destructive"
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                >
                  {notice}
                </Text>
              ) : null}

              {active === null ? (
                <View style={{ gap: spacing.xs, alignItems: "flex-start" }}>
                  <Text size="sm" tone="muted" accessibilityLiveRegion="polite">
                    All {card.plannedSets} sets logged.
                  </Text>
                  {nextExtraSetNumber(card) !== null ? (
                    // More than planned is an extra set: recorded and
                    // labelled, and the plan's count keeps its meaning (RD-11).
                    <Button
                      label="Add set"
                      variant="text"
                      disabled={changing}
                      accessibilityHint="Adds one extra set beyond the plan"
                      onPress={addExtraSet}
                    />
                  ) : null}
                </View>
              ) : null}
            </>
          )}
        </Surface>
      </Animated.View>
      <ExerciseActionsRow
        card={card}
        workout={workout}
        busy={saving || changing}
        onAction={onAction}
      />
    </View>
  );
}

/**
 * − and + around a middle control (the step chip, or "± 1"), each a
 * 44-point round button that says its step (design §9.4). The Balanced
 * capsule (`r3.js` 319–321): 44 tall, a pill, `surfaceInset` in dark and
 * `surfaceRaised` in light, with an inset 1-point `edge` drawn over it (so
 * the buttons keep their 44 points).
 */
function Stepper({
  decrease,
  increase,
  children,
}: {
  decrease: { label: string; disabled: boolean; onPress: () => void };
  increase: { label: string; disabled: boolean; onPress: () => void };
  children: React.ReactNode;
}) {
  const { colors, radius, scheme } = useTheme();
  const button = (b: typeof decrease, symbol: "plus" | "minus") => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={b.label}
      accessibilityState={{ disabled: b.disabled }}
      disabled={b.disabled}
      onPress={b.onPress}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: pressed
          ? scheme === "dark"
            ? colors.surfaceStrong
            : colors.surfaceInset
          : "transparent",
        opacity: b.disabled ? 0.4 : 1,
      })}
    >
      <Symbol
        name={symbol}
        size={18}
        color={colors.foreground}
        weight="medium"
      />
    </Pressable>
  );
  return (
    <View
      testID="stepper"
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        borderRadius: radius.full,
        backgroundColor:
          scheme === "dark" ? colors.surfaceInset : colors.surfaceRaised,
      }}
    >
      <InsetEdge radius={22} color={colors.edge} width={1} />
      {button(decrease, icons.decrease.sf)}
      <View style={{ flexShrink: 1, alignItems: "center" }}>{children}</View>
      {button(increase, icons.increase.sf)}
    </View>
  );
}

/**
 * A ring drawn over a view's edge without taking layout space: the stepper's
 * inset edge, and the number box's focus outline (which only changes color,
 * so nothing moves on focus: UX-02, RD-E-40).
 */
function InsetEdge({
  radius,
  color,
  width,
  testID,
}: {
  radius: number;
  color: string;
  width: number;
  testID?: string;
}) {
  return (
    <View
      pointerEvents="none"
      testID={testID}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderRadius: radius,
        borderWidth: width,
        borderColor: color,
      }}
    />
  );
}

/**
 * The current set's 4-point `selectionHalo` ring, outside its 1-point accent
 * edge (design.md §3.6, the source's `--lit` minus its blurred shadow: OD-15).
 * The only element with this ring. Drawn as a border, never a shadow: iOS
 * has no shadow spread.
 */
function SelectionHalo({ radius }: { radius: number }) {
  const { colors } = useTheme();
  return (
    <View
      pointerEvents="none"
      testID="selection-halo"
      style={{
        position: "absolute",
        top: -5,
        left: -5,
        right: -5,
        bottom: -5,
        borderRadius: radius + 5,
        borderWidth: 4,
        borderColor: colors.selectionHalo,
      }}
    />
  );
}

/** A set row's shape (`r3.js` 293): 44 tall, radius 16, 12 points in. */
function setRowStyle(corner: number) {
  return {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: corner,
  };
}

/** A row's value: 18 / 500, −0.01em (`r3.js` 295). */
const setValueText = {
  flex: 1,
  fontSize: 18,
  lineHeight: 22,
  letterSpacing: -0.18,
  fontFamily: fontFamily.medium,
};

/** Its unit ("lb", "reps"): 13.5 / 400 in the secondary color (`r3.js` 296). */
const setUnitText = {
  fontSize: 13.5,
  lineHeight: 18,
  letterSpacing: 0,
  fontFamily: fontFamily.regular,
};

/** "Set 2": 13.5 / 500 in the secondary color, 56 wide (`r3.js` 294). */
function SetLabel({ large, children }: { large: boolean; children: string }) {
  return (
    <Text
      variant="caption"
      tone="muted"
      style={[
        { fontFamily: fontFamily.medium },
        large ? { minWidth: 56 } : { width: 56 },
      ]}
    >
      {children}
    </Text>
  );
}

/**
 * A saved set: plain text from the server's record, marked Done only after
 * its 200. Pressing it opens Edit set (Pitch 21f RD-10): a correction of this
 * row's values, never a new set.
 */
function LoggedRow({
  set,
  onPress,
}: {
  set: ExerciseCardDto["sets"][number];
  onPress?: () => void;
}) {
  const { colors, radius } = useTheme();
  const large = useLargeText();
  const unit = useWeightUnit();
  const shown = { ...set, reps: set.reps ?? 0 };
  const rir = rirSpoken(set.rir);
  const parts = setValueParts(shown, unit);
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={`Set ${set.setNumber}${set.extra ? ", extra" : ""}, ${setValueSpoken(shown, unit)}${rir ? `, ${rir}` : ""}, logged`}
      accessibilityHint={onPress ? "Opens this set to correct it" : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => ({
        ...setRowStyle(radius.panel),
        backgroundColor: pressed ? colors.surfaceRaised : "transparent",
      })}
    >
      <SetLabel large={large}>{`Set ${set.setNumber}`}</SetLabel>
      <Text style={setValueText}>
        {parts.lead}
        <Text tone="muted" style={setUnitText}>
          {parts.unit}
        </Text>
        {parts.tail}
        {parts.suffix ? (
          <Text tone="muted" style={setUnitText}>
            {parts.suffix}
          </Text>
        ) : null}
      </Text>
      {/* Done (`r3.js` 297–298): the check in accent text, the word in text. */}
      <Symbol
        name="checkmark"
        size={14}
        color={colors.accentText}
        weight="semibold"
      />
      <Text variant="caption" style={{ fontFamily: fontFamily.medium }}>
        Done
      </Text>
    </Pressable>
  );
}

type NumberFieldProps = {
  /** This input's own keypad bar id (OVE-213) and its optional left action. */
  barId: string;
  barAction?: BarAction;
  value: string;
  unit: string;
  keyboardType: "decimal-pad" | "number-pad";
  label: string;
  hint?: string;
  invalid: boolean;
  editable: boolean;
  onChangeText: (t: string) => void;
  onFocusChange?: (focused: boolean) => void;
  ref?: React.RefObject<TextInputInstance | null>;
};

/**
 * The editor's number (design §9.4; UX-02, RD-E-40, GainPeak design.md §6.4):
 * a real text field (tapping selects the value, so typing replaces it) in
 * one box, 62 tall and radius 14, focused or not.
 *
 * - The focus outline is always there, 1.5 points, drawn over the box: clear
 *   at rest, the full-strength `ring` when focused, `destructive` when the
 *   value was refused. Only its color changes, so nothing moves.
 * - At rest a 1-point `edgeStrong` underline runs from 22% to 78%, 3 points
 *   above the bottom; focus hides it and fills the box (`surface` in dark,
 *   `surfaceRaised` in light).
 * - The number and its unit share a baseline in an inner row that is centred
 *   in the box. The field has no `lineHeight` and no vertical padding: iOS
 *   sizes a single-line field from Geist's own line (ascender 1.005,
 *   descender 0.295), whose space above the digits (1.005 − 0.71 cap) equals
 *   the space below them, so the numerals sit in the middle of the box.
 * - The numeral is 46 at weight 500 up to four characters, stepping down by
 *   length (40, 34, 30) so "9999.99" fits (`setEntryNumeralSize`). Larger
 *   text grows it up to 1.3×, never past the box's width; the box grows
 *   taller rather than clipping.
 */
function NumberField({
  barId,
  barAction,
  value,
  unit,
  keyboardType,
  label,
  hint,
  invalid,
  editable,
  onChangeText,
  onFocusChange,
  ref,
}: NumberFieldProps) {
  const { colors, scheme } = useTheme();
  const { fontScale } = useWindowDimensions();
  const [hasFocus, setHasFocus] = useState(false);
  const [boxWidth, setBoxWidth] = useState(0);
  const [unitWidth, setUnitWidth] = useState(0);
  const display = roleStyle("display");
  // The field is as wide as its value plus 0.1 em of caret room (the web
  // does the same), so iOS never scrolls a long value to show the caret and
  // clip its first digit. That room comes out of the box's measured room.
  const widthEm = numberFieldEm(value);
  const valueEm = setEntryNumeralEm(value);
  const room =
    boxWidth > 0 ? boxWidth - 2 * NUMBER_BOX_INSET - unitWidth - 5 : 0;
  const fontSize = fittedSetEntryNumeralSize(value, {
    fontScale,
    availableWidth: room > 0 && valueEm > 0 ? (room * valueEm) / widthEm : 0,
  });
  // One line box for both fields at this text size: the largest the numeral
  // can be (the step at 46, grown by Dynamic Type up to its cap), whatever
  // this value's own size, so weight and reps always measure the same.
  const lineSize = fittedSetEntryNumeralSize("", { fontScale });
  const field = numberFieldSize(value, fontSize, lineSize);
  return (
    <>
      <Pressable
        onPress={() => ref?.current?.focus()}
        accessible={false}
        testID="number-box"
        onLayout={(e) => setBoxWidth(e.nativeEvent.layout.width)}
        style={{
          minHeight: SET_ENTRY_BOX.height,
          marginHorizontal: NUMBER_BOX_MARGIN,
          paddingHorizontal: NUMBER_BOX_INSET,
          borderRadius: SET_ENTRY_BOX.radius,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: hasFocus
            ? scheme === "dark"
              ? colors.surface
              : colors.surfaceRaised
            : "transparent",
        }}
      >
        <View
          testID="number-row"
          style={{
            flexDirection: "row",
            alignItems: "baseline",
            justifyContent: "center",
            gap: 5,
            maxWidth: "100%",
          }}
        >
          <TextInput
            ref={ref}
            value={value}
            onChangeText={onChangeText}
            keyboardType={keyboardType}
            inputAccessoryViewID={barId}
            editable={editable}
            selectTextOnFocus
            accessibilityLabel={label}
            accessibilityHint={hint}
            accessibilityState={{ disabled: !editable }}
            onFocus={() => {
              setHasFocus(true);
              onFocusChange?.(true);
            }}
            onBlur={() => {
              setHasFocus(false);
              onFocusChange?.(false);
            }}
            placeholder="–"
            placeholderTextColor={colors.mutedForeground}
            // The size already includes the lifter's text size, capped.
            allowFontScaling={false}
            // The caret and selection in brand blue (design.md §3.6).
            selectionColor={colors.brand}
            style={{
              // An explicit width and height: the width so a long value never
              // scrolls; the height (Geist's own line box, 1.3 em) so iOS
              // measures the field the same focused or not at every text size,
              // keeping weight and reps one size and on their unit's baseline.
              width: field.width,
              height: field.height,
              textAlign: "center",
              fontSize,
              letterSpacing:
                Math.round(
                  (display.letterSpacing / display.fontSize) * fontSize * 100,
                ) / 100,
              fontFamily: fontFamily.medium,
              fontVariant: ["tabular-nums"],
              color: colors.foreground,
              paddingVertical: 0,
              paddingHorizontal: 0,
            }}
          />
          <Text
            weight="medium"
            tone="muted"
            maxFontSizeMultiplier={SET_ENTRY_TEXT_SCALE_CAP}
            onLayout={(e) => setUnitWidth(e.nativeEvent.layout.width)}
            style={{ fontSize: 15, lineHeight: 20 }}
          >
            {unit}
          </Text>
        </View>
        {hasFocus || invalid ? null : (
          <View
            testID="number-underline"
            pointerEvents="none"
            style={{
              position: "absolute",
              left: "22%",
              right: "22%",
              bottom: 3,
              height: 1,
              backgroundColor: colors.edgeStrong,
            }}
          />
        )}
        <InsetEdge
          testID="number-outline"
          radius={SET_ENTRY_BOX.radius}
          width={SET_ENTRY_BOX.outlineWidth}
          color={
            invalid
              ? colors.destructive
              : hasFocus
                ? colors.ring
                : "transparent"
          }
        />
      </Pressable>
      {/* After its input, so the bar finds it when both mount (OVE-213). */}
      <InputAccessoryView
        nativeID={barId}
        // The bar shows in the keyboard, but React Native also leaves an empty
        // placeholder view here, absolutely positioned over the inputs. A
        // RECYCLED placeholder comes back unhidden (its layout reset forces
        // hidden = NO after updateProps hid it) and swallowed taps meant for
        // the inputs, so after moving between exercises a field wouldn't focus
        // (OVE-214). With pointerEvents "none" its hit test returns nil. The
        // bar's own buttons live in the keyboard, outside the placeholder.
        style={{ pointerEvents: "none" }}
      >
        <KeypadBar action={barAction} />
      </InputAccessoryView>
    </>
  );
}

/** Geist's line box (ascent 1005 + descent 295 per 1000): 1.3 em. */
const GEIST_LINE_EM = 1.3;

/** A number field's width in em: its value, or the "–" placeholder when empty (shared with the web). */
function numberFieldEm(value: string): number {
  return setEntryFieldEm(value, "–");
}

/**
 * The number field's explicit size (UX-02): as wide as its value at its
 * numeral size, and as tall as Geist's line box at the largest numeral size
 * for the lifter's text size, so a long value's smaller numeral never makes
 * one field shorter than the other.
 */
function numberFieldSize(value: string, fontSize: number, lineSize: number) {
  return {
    width: Math.ceil(numberFieldEm(value) * fontSize),
    height: Math.ceil(lineSize * GEIST_LINE_EM),
  };
}

/** The number box's margin in its column (`r3.js` 310: `margin: 0 8px`). */
const NUMBER_BOX_MARGIN = 8;
/**
 * The number's room from the box's own edge, each side. With it, the room at
 * 390 pt (about 108 beside "lb") holds every step at its full size up to six
 * characters; anything narrower steps the numeral down, never clipping it.
 */
const NUMBER_BOX_INSET = 4;

/**
 * The bar above the keypad (design §8). Done, on the right where the thumb
 * goes to put the keyboard away, only hides it and keeps the draft (OVE-214);
 * it never saves a set — Log set is its own pinned button (Pitch 25 OVE-274:
 * a "Log set" here was tapped to dismiss and saved by accident). On weight,
 * Next on the left moves to reps.
 */
function KeypadBar({ action }: { action?: BarAction }) {
  const { colors, spacing } = useTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.xs,
        backgroundColor: colors.card,
        borderTopWidth: 1,
        borderTopColor: colors.border,
      }}
    >
      {action ? (
        <Button label={action.label} variant="text" onPress={action.onPress} />
      ) : (
        <View />
      )}
      <Button
        label="Done"
        variant="text"
        accessibilityHint="Hides the keyboard. Your numbers stay; Log set saves the set."
        onPress={() => Keyboard.dismiss()}
      />
    </View>
  );
}
