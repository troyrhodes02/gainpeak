import { Linking, Switch, View } from "react-native";
import {
  BIRTH_DATE_HELP,
  checkBirthDate,
  composeBirthDate,
  GUARDIAN_LABEL,
} from "@overload/shared/accounts/age";
import { PRIVACY_POLICY_URL } from "@overload/shared/legal/privacy";
import { TERMS_URL } from "@overload/shared/legal/versions";
import { todayIso } from "@overload/shared/plan/calendar";
import { Text } from "../ui/Text";
import { TextField } from "../ui/TextField";
import { useTheme } from "../ui/ThemeProvider";

/**
 * The age check and acknowledgements on iPhone (Launch readiness design §1–§3;
 * GAIN-376), shared by Create account and the account check. Three empty
 * numeric fields, never a picker that opens on an eligible year (a neutral
 * age screen). The guardian line appears when the typed date is a minor's;
 * the server decides either way. The switches carry the versions the server
 * named, so it records exactly what was accepted.
 */

export type EligibilityValues = {
  month: string;
  day: string;
  year: string;
  guardian: boolean;
  terms: boolean;
  privacy: boolean;
};

export const EMPTY_ELIGIBILITY: EligibilityValues = {
  month: "",
  day: "",
  year: "",
  guardian: false,
  terms: false,
  privacy: false,
};

export type EligibilityErrors = Partial<
  Record<"birthDate" | "guardianPermission" | "terms" | "privacy", string>
>;

/** Whether the typed date is a minor's today (a hint; the server decides). */
export function typedMinor(v: EligibilityValues, timeZone: string): boolean {
  const iso = composeBirthDate(v.month, v.day, v.year);
  if (!iso) return false;
  const r = checkBirthDate(iso, todayIso(timeZone));
  return r.ok && r.ageClass === "minor";
}

function SwitchRow({
  label,
  link,
  value,
  onChange,
  error,
  testID,
}: {
  label: string;
  link?: { label: string; url: string };
  value: boolean;
  onChange: (v: boolean) => void;
  error?: string;
  testID: string;
}) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.xxs }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.md,
          minHeight: 44,
        }}
      >
        <View style={{ flex: 1, gap: spacing.xxs }}>
          <Text size="sm">{label}</Text>
          {link ? (
            <Text
              size="sm"
              tone="primary"
              accessibilityRole="link"
              onPress={() => void Linking.openURL(link.url)}
              suppressHighlighting
            >
              {link.label}
            </Text>
          ) : null}
        </View>
        <Switch
          testID={testID}
          value={value}
          onValueChange={onChange}
          accessibilityLabel={label}
        />
      </View>
      {error ? (
        <Text size="sm" tone="destructive" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function EligibilityFields({
  askAge,
  askGuardian = false,
  values,
  errors,
  timeZone,
  onChange,
}: {
  askAge: boolean;
  /** A recorded minor still needs the permission line. */
  askGuardian?: boolean;
  values: EligibilityValues;
  errors: EligibilityErrors;
  timeZone: string;
  onChange: (next: EligibilityValues, field: keyof EligibilityErrors) => void;
}) {
  const { spacing } = useTheme();
  const showGuardian = askGuardian || (askAge && typedMinor(values, timeZone));
  const digits = (
    key: "month" | "day" | "year",
    label: string,
    placeholder: string,
    max: number,
    flex: number,
  ) => (
    <View style={{ flex }}>
      <TextField
        testID={`birth-${key}`}
        label={label}
        placeholder={placeholder}
        value={values[key]}
        keyboardType="number-pad"
        maxLength={max}
        textContentType="none"
        onChangeText={(t) =>
          onChange(
            { ...values, [key]: t.replace(/\D/g, "").slice(0, max) },
            "birthDate",
          )
        }
      />
    </View>
  );
  return (
    <View style={{ gap: spacing.md }}>
      {askAge ? (
        <View style={{ gap: spacing.xs }} accessibilityLabel="Date of birth">
          <Text weight="medium">Date of birth</Text>
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            {digits("month", "Month", "MM", 2, 1)}
            {digits("day", "Day", "DD", 2, 1)}
            {digits("year", "Year", "YYYY", 4, 1.6)}
          </View>
          {errors.birthDate ? (
            <Text size="sm" tone="destructive">
              {errors.birthDate}
            </Text>
          ) : (
            <Text size="sm" tone="muted">
              {BIRTH_DATE_HELP}
            </Text>
          )}
        </View>
      ) : null}
      {showGuardian ? (
        <SwitchRow
          testID="guardian-switch"
          label={GUARDIAN_LABEL}
          value={values.guardian}
          onChange={(v) =>
            onChange({ ...values, guardian: v }, "guardianPermission")
          }
          error={errors.guardianPermission}
        />
      ) : null}
      <SwitchRow
        testID="terms-switch"
        label="I agree to the Terms of Service."
        link={{ label: "Read the Terms of Service", url: TERMS_URL }}
        value={values.terms}
        onChange={(v) => onChange({ ...values, terms: v }, "terms")}
        error={errors.terms}
      />
      <SwitchRow
        testID="privacy-switch"
        label="I've read the Privacy Policy."
        link={{ label: "Read the Privacy Policy", url: PRIVACY_POLICY_URL }}
        value={values.privacy}
        onChange={(v) => onChange({ ...values, privacy: v }, "privacy")}
        error={errors.privacy}
      />
    </View>
  );
}

/**
 * The client-side checks before a submit (the server repeats every one):
 * the field errors to show, or null when the form can be sent.
 */
export function checkEligibilityForm(
  v: EligibilityValues,
  {
    askAge,
    askGuardian,
    timeZone,
  }: { askAge: boolean; askGuardian: boolean; timeZone: string },
  messages: {
    birthMissing: string;
    birthInvalid: string;
    guardian: string;
    terms: string;
    privacy: string;
  },
): EligibilityErrors | null {
  const errors: EligibilityErrors = {};
  if (askAge) {
    const iso = composeBirthDate(v.month, v.day, v.year);
    if (!v.month && !v.day && !v.year) errors.birthDate = messages.birthMissing;
    else if (!iso || !checkBirthDate(iso, todayIso(timeZone)).ok)
      errors.birthDate = messages.birthInvalid;
  }
  if ((askGuardian || (askAge && typedMinor(v, timeZone))) && !v.guardian)
    errors.guardianPermission = messages.guardian;
  if (!v.terms) errors.terms = messages.terms;
  if (!v.privacy) errors.privacy = messages.privacy;
  return Object.keys(errors).length > 0 ? errors : null;
}
