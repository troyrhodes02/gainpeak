import { useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { Stack } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { HELP_CONTEXTS } from "@overload/shared/help/contextual";
import { unitChoiceLabel, UNITS_COPY } from "@overload/shared/settings/units";
import { unitName } from "@overload/shared/units/format";
import {
  WEIGHT_UNITS,
  type WeightUnit,
} from "@overload/shared/units/weight-unit";
import { setCachedWeightUnit, useUpdateWeightUnit } from "../api/queries";
import { HelpButton } from "../help/HelpButton";
import { useWeightUnit } from "../units/weight-unit";
import { announce } from "../ui/announce";
import { Banner } from "../ui/Banner";
import { GroupedList, ListRow } from "../ui/GroupedList";
import { haptic } from "../ui/haptics";
import { Text } from "../ui/Text";
import { useTheme } from "../ui/ThemeProvider";

/**
 * Settings → Units (Weight Units, A4c design Screen 2; GainPeak preview §5
 * `UnitsNative`): a checked list, Pounds (lb) and Kilograms (kg), with the
 * shared footer. It follows Appearance's pattern exactly. A tap moves the
 * check at once and saves; saves run one at a time, and a tap during a save
 * is queued so only the newest choice is sent next: the last choice wins on
 * the screen and on the server. Once the newest choice is saved the `me`
 * cache takes it, which re-renders every screen in the new unit and
 * refreshes the account's reads (useWeightUnitRefresh, at the root). A failed
 * save returns the saved unit and says so with a Banner, only when that
 * differs from the lifter's latest choice. The preference is a view: it
 * never changes a logged set, a goal or a call (design principle 3).
 */
export function UnitsScreen() {
  const { colors, spacing } = useTheme();
  const client = useQueryClient();
  const update = useUpdateWeightUnit();
  const account = useWeightUnit();
  const [shown, setShown] = useState<WeightUnit>(account);
  const [error, setError] = useState<string | null>(null);
  const saved = useRef<WeightUnit>(account);
  const latest = useRef<WeightUnit>(account);
  const inFlight = useRef(false);
  const queued = useRef<WeightUnit | null>(null);

  const save = (value: WeightUnit) => {
    inFlight.current = true;
    update.mutate(value, {
      onSuccess: (result) => {
        saved.current = result.weightUnit;
      },
      onSettled: (result, failure) => {
        inFlight.current = false;
        const next = queued.current;
        queued.current = null;
        if (next !== null && next !== saved.current) return save(next);
        if (failure) {
          const lost = latest.current !== saved.current;
          latest.current = saved.current;
          setShown(saved.current);
          if (lost) setError(UNITS_COPY.failed); // the Banner speaks it
          // An earlier save of the queue may have landed: the account holds it.
          setCachedWeightUnit(client, saved.current);
        } else if (result) {
          setCachedWeightUnit(client, result.weightUnit);
          announce(UNITS_COPY.spoken(result.weightUnit));
        }
      },
    });
  };

  const choose = (next: WeightUnit) => {
    if (next === shown) return;
    void haptic.selection();
    setError(null);
    latest.current = next;
    setShown(next);
    if (inFlight.current) queued.current = next;
    else save(next);
  };

  return (
    <>
      <Stack.Screen
        options={{ title: UNITS_COPY.title, headerLargeTitle: false }}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
      >
        <GroupedList footer={UNITS_COPY.helper}>
          {WEIGHT_UNITS.map((value) => (
            <ListRow
              key={value}
              title={unitChoiceLabel(value)}
              // VoiceOver says the word, not "l b" (Kilograms, Pounds).
              accessibilityLabel={unitName(value)}
              accessory="check"
              selected={shown === value}
              onPress={() => choose(value)}
            />
          ))}
        </GroupedList>
        {error ? <Banner message={error} /> : null}
        {/* Weight Units S6 (`settings.units`): the footer's "?" opens the
            units article, as Profile & privacy's does. */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "flex-end",
          }}
        >
          <Text
            variant="caption"
            tone="muted"
            accessibilityElementsHidden
            importantForAccessibility="no"
          >
            {HELP_CONTEXTS["settings.units"].label}
          </Text>
          <HelpButton context="settings.units" place="page" />
        </View>
      </ScrollView>
    </>
  );
}
