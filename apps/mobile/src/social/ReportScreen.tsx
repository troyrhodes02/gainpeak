import { useState } from "react";
import { Alert, View } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { useMutation } from "@tanstack/react-query";
import { REPORT_REASONS } from "@overload/shared/enums";
import {
  isReportTargetKind,
  REPORT_COPY,
  REPORT_NOTE_MAX,
  REPORT_REASON_LABELS,
  type ReportReasonValue,
  type SubmitReportRequest,
} from "@overload/shared/moderation/reports";
import { useApi } from "../api/ApiProvider";
import { ApiError, MESSAGES } from "../api/errors";
import { useRelationship } from "../api/social";
import { Banner } from "../ui/Banner";
import { Button } from "../ui/Button";
import { FormScreen } from "../ui/FormScreen";
import { GroupedList, ListRow } from "../ui/GroupedList";
import { haptic } from "../ui/haptics";
import { StateView } from "../ui/StateView";
import { headerActions } from "../ui/stackOptions";
import { Text } from "../ui/Text";
import { TextField } from "../ui/TextField";
import { useTheme } from "../ui/ThemeProvider";
import { useModalClose } from "../ui/use-modal-close";

/** Where a Report opens (a root modal): `/report?target=…&ref=…&username=…`. */
export function reportHref(
  target: SubmitReportRequest["target"],
  ref: string,
  username?: string | null,
) {
  return {
    pathname: "/report" as const,
    params: { target, ref, ...(username ? { username } : {}) },
  };
}

/**
 * Report (Launch readiness design §6; GAIN-377): a reason, an optional note,
 * and Send. The server names the reported account; nothing here does.
 * After sending, a person can also be blocked in one tap; reporting alone
 * blocks no one.
 */
export function ReportScreen() {
  const api = useApi();
  const close = useModalClose();
  const { spacing } = useTheme();
  const params = useLocalSearchParams<{
    target?: string;
    ref?: string;
    username?: string;
  }>();
  const target = isReportTargetKind(params.target) ? params.target : null;
  const ref = typeof params.ref === "string" ? params.ref : "";
  const username =
    typeof params.username === "string" && params.username
      ? params.username
      : null;
  const [reason, setReason] = useState<ReportReasonValue | null>(null);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<{ reason?: string; note?: string }>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const relationship = useRelationship();
  const send = useMutation<unknown, ApiError, SubmitReportRequest>({
    mutationFn: (body) => api.request("/reports", { method: "POST", body }),
  });

  const title = username ? `Report @${username}` : "Report";

  const submit = () => {
    if (send.isPending || !target || !ref) return;
    const problems: typeof errors = {};
    if (!reason) problems.reason = REPORT_COPY.reasonRequired;
    if (note.trim().length > REPORT_NOTE_MAX)
      problems.note = REPORT_COPY.noteTooLong;
    if (problems.reason || problems.note) {
      setErrors(problems);
      haptic.warning();
      return;
    }
    setBanner(null);
    send.mutate(
      { target, ref, reason: reason!, note: note.trim() || null },
      {
        onSuccess: () => {
          haptic.success();
          setSent(true);
        },
        onError: (error) => {
          haptic.warning();
          if (error.code === "rate_limited") setBanner(REPORT_COPY.limited);
          else if (error.code === "not_found") setBanner(REPORT_COPY.gone);
          else if (error.code === "validation_error") {
            const d = error.details as Record<string, string>;
            setErrors({ reason: d.reason, note: d.note });
            if (!d.reason && !d.note) setBanner(error.message);
          } else setBanner(error.message || MESSAGES.unavailable);
        },
      },
    );
  };

  if (!target || !ref) {
    return (
      <>
        <Stack.Screen options={{ title: "Report" }} />
        <FormScreen>
          <StateView
            icon="exclamationmark.triangle"
            title={REPORT_COPY.gone}
            action={{ label: "Close", onPress: close }}
          />
        </FormScreen>
      </>
    );
  }

  if (sent) {
    const block = () =>
      Alert.alert(
        `Block @${username}?`,
        "You'll stop being friends and won't see each other.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Block",
            style: "destructive",
            onPress: () =>
              relationship.mutate(
                { op: "block", username: username! },
                {
                  onSuccess: () => setBlocked(true),
                  onError: (e) => setBanner(e.message),
                },
              ),
          },
        ],
      );
    return (
      <>
        <Stack.Screen
          options={{
            title,
            headerLeft: () => null,
            ...headerActions({
              right: <Button label="Done" variant="text" onPress={close} />,
            }),
          }}
        />
        <FormScreen>
          {banner ? <Banner message={banner} /> : null}
          <StateView
            icon="checkmark.circle"
            title={REPORT_COPY.sent}
            message={blocked ? `You blocked @${username}.` : undefined}
            action={{ label: "Done", onPress: close }}
            secondaryAction={
              username && target !== "share_link" && !blocked
                ? { label: `Block @${username}`, onPress: block }
                : undefined
            }
          />
        </FormScreen>
      </>
    );
  }

  const pending = send.isPending;
  return (
    <>
      <Stack.Screen
        options={{
          title,
          ...headerActions({
            left: (
              <Button
                label="Cancel"
                variant="text"
                disabled={pending}
                onPress={close}
              />
            ),
          }),
        }}
      />
      <FormScreen>
        {banner ? <Banner message={banner} /> : null}
        <GroupedList header="Why are you reporting this?">
          {REPORT_REASONS.map((r) => (
            <ListRow
              key={r}
              title={REPORT_REASON_LABELS[r]}
              accessory={reason === r ? "check" : "none"}
              selected={reason === r}
              onPress={() => {
                setReason(r);
                setErrors((e) => ({ ...e, reason: undefined }));
              }}
            />
          ))}
        </GroupedList>
        {errors.reason ? (
          <Text size="sm" tone="destructive">
            {errors.reason}
          </Text>
        ) : null}
        <View style={{ gap: spacing.xs }}>
          <TextField
            label={REPORT_COPY.noteLabel}
            value={note}
            multiline
            maxLength={REPORT_NOTE_MAX + 50}
            editable={!pending}
            error={errors.note}
            hint={
              note.length > REPORT_NOTE_MAX - 100
                ? `${note.length} / ${REPORT_NOTE_MAX}`
                : undefined
            }
            onChangeText={(t) => {
              setNote(t);
              setErrors((e) => ({ ...e, note: undefined }));
            }}
          />
        </View>
        <Text size="sm" tone="muted">
          {REPORT_COPY.footnote}
        </Text>
        <Button
          label="Send report"
          onPress={submit}
          loading={pending}
          disabled={!reason}
        />
      </FormScreen>
    </>
  );
}
