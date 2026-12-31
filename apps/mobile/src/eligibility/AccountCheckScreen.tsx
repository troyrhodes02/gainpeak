import { useState } from "react";
import { Linking, View } from "react-native";
import { router, Stack } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  AGE_INELIGIBLE,
  BIRTH_DATE_INVALID,
  BIRTH_DATE_MISSING,
  composeBirthDate,
  GUARDIAN_REQUIRED,
  PRIVACY_REQUIRED,
  TERMS_REQUIRED,
} from "@overload/shared/accounts/age";
import type {
  EligibilitySubmission,
  SubmitEligibilityResponseDto,
} from "@overload/shared/contracts/eligibility";
import { useApi } from "../api/ApiProvider";
import { ApiError, MESSAGES } from "../api/errors";
import { QUERY_KEYS, useAppConfig, useMe } from "../api/queries";
import { useSession } from "../auth/session";
import { Banner } from "../ui/Banner";
import { Button } from "../ui/Button";
import { FormScreen } from "../ui/FormScreen";
import { haptic } from "../ui/haptics";
import { GateScreen } from "../ui/StateView";
import { Text } from "../ui/Text";
import { useTheme } from "../ui/ThemeProvider";
import {
  checkEligibilityForm,
  EligibilityFields,
  EMPTY_ELIGIBILITY,
  type EligibilityErrors,
  type EligibilityValues,
} from "./EligibilityFields";
import { ACCOUNT_CHECK_HOME } from "./routes";

const FORM_MESSAGES = {
  birthMissing: BIRTH_DATE_MISSING,
  birthInvalid: BIRTH_DATE_INVALID,
  guardian: GUARDIAN_REQUIRED,
  terms: TERMS_REQUIRED,
  privacy: PRIVACY_REQUIRED,
};

export { ACCOUNT_CHECK_HOME };

/**
 * The account check on iPhone (Launch readiness design §4–§5; GAIN-376). The
 * root shows it, and only it with deletion, export and sign-out, while the
 * server refuses this account's other requests (`GET /me`'s
 * `eligibility.blocking`). Finishing here finishes on the web too: the state
 * is the account's. Under 13 it explains, offers support and deletion, and
 * deletes nothing by itself.
 */
export function AccountCheckScreen() {
  const me = useMe(true).data;
  const eligibility = me?.eligibility;
  if (eligibility?.state === "under_13") return <UnavailableView />;
  return <CheckForm />;
}

function useSupportMail() {
  const address = useAppConfig().data?.supportEmail ?? null;
  return address ? () => void Linking.openURL(`mailto:${address}`) : null;
}

function UnavailableView() {
  const { signOut } = useSession();
  const contact = useSupportMail();
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <GateScreen
        icon="person.crop.circle.badge.xmark"
        title="This account isn't available"
        message={`${AGE_INELIGIBLE} This account can't be used. Nothing has been deleted.`}
        action={
          contact ? { label: "Contact support", onPress: contact } : undefined
        }
        secondaryAction={{ label: "Sign out", onPress: () => void signOut() }}
      >
        <Button
          label="Delete your account"
          variant="destructive-text"
          onPress={() => router.push(`${ACCOUNT_CHECK_HOME}/delete-account`)}
        />
      </GateScreen>
    </>
  );
}

function CheckForm() {
  const api = useApi();
  const client = useQueryClient();
  const { signOut } = useSession();
  const contact = useSupportMail();
  const { spacing } = useTheme();
  const me = useMe(true).data;
  const eligibility = me?.eligibility;
  const timeZone = me?.profile.timeZone ?? "UTC";
  const askAge = eligibility?.needs.includes("age") ?? true;
  const askGuardian = eligibility?.needs.includes("guardian") ?? false;
  const termsOnly = !askAge && !askGuardian;
  const [values, setValues] = useState<EligibilityValues>(EMPTY_ELIGIBILITY);
  const [errors, setErrors] = useState<EligibilityErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async () => {
    if (pending || !eligibility) return;
    const local = checkEligibilityForm(
      values,
      { askAge, askGuardian, timeZone },
      FORM_MESSAGES,
    );
    if (local) {
      setErrors(local);
      haptic.warning();
      return;
    }
    setPending(true);
    setFormError(null);
    const body: EligibilitySubmission = {
      ...(askAge
        ? {
            birthDate:
              composeBirthDate(values.month, values.day, values.year) ??
              undefined,
          }
        : {}),
      guardianPermission: values.guardian,
      acceptTermsVersion: eligibility.termsVersion,
      acknowledgePrivacyVersion: eligibility.privacyVersion,
    };
    try {
      await api.request<SubmitEligibilityResponseDto>("/me/eligibility", {
        method: "POST",
        body,
      });
      haptic.success();
      // GET /me decides what comes next: the app, or (never by this call
      // alone) the under-13 view.
      await client.refetchQueries({ queryKey: QUERY_KEYS.me });
    } catch (error) {
      haptic.warning();
      if (error instanceof ApiError && error.code === "age_ineligible") {
        await client.refetchQueries({ queryKey: QUERY_KEYS.me });
      } else if (
        error instanceof ApiError &&
        error.code === "validation_error" &&
        Object.keys(error.details).length > 0
      ) {
        const d = error.details as Record<string, string>;
        setErrors({
          birthDate: d.birthDate,
          guardianPermission: d.guardianPermission,
          terms: d.acceptTermsVersion ?? d.terms,
          privacy: d.acknowledgePrivacyVersion ?? d.privacy,
        });
        const known = [
          "birthDate",
          "guardianPermission",
          "acceptTermsVersion",
          "terms",
          "acknowledgePrivacyVersion",
          "privacy",
        ];
        const other = Object.entries(d).find(([k]) => !known.includes(k));
        if (other) setFormError(other[1]);
      } else if (error instanceof ApiError) {
        setFormError(error.message);
      } else {
        setFormError(MESSAGES.unavailable);
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <FormScreen>
        <View style={{ gap: spacing.xs, paddingTop: spacing.xl }}>
          <Text size="2xl" weight="medium" accessibilityRole="header">
            {termsOnly ? "We've updated our Terms" : "Before you continue"}
          </Text>
          <Text tone="muted">
            {termsOnly
              ? "Read what changed and agree to continue."
              : "GainPeak asks everyone to confirm their age and agree to its Terms of Service."}
          </Text>
        </View>
        <EligibilityFields
          askAge={askAge}
          askGuardian={askGuardian}
          values={values}
          errors={errors}
          timeZone={timeZone}
          onChange={(next, field) => {
            setValues(next);
            setErrors((e) => ({ ...e, [field]: undefined }));
          }}
        />
        {formError ? <Banner message={formError} /> : null}
        <Button
          label="Continue"
          onPress={submit}
          loading={pending}
          disabled={!eligibility}
        />
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "center",
            columnGap: spacing.md,
          }}
        >
          {contact ? (
            <Button label="Contact support" variant="text" onPress={contact} />
          ) : null}
          <Button
            label="Export your data"
            variant="text"
            onPress={() => router.push(`${ACCOUNT_CHECK_HOME}/export`)}
          />
          <Button
            label="Delete account"
            variant="text"
            onPress={() => router.push(`${ACCOUNT_CHECK_HOME}/delete-account`)}
          />
          <Button
            label="Sign out"
            variant="text"
            onPress={() => void signOut()}
          />
        </View>
      </FormScreen>
    </>
  );
}
