"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  clearAgeDeterminationAction,
  reportOpAction,
  resolveReportAction,
} from "@/app/admin/reports/actions";
import { RESOLUTION_MAX } from "@/lib/admin/report-limits";

type Op = Parameters<typeof reportOpAction>[1];

/** One audited action on a report, confirmed by naming what it does. */
export function ReportOpButton({
  reportId,
  op,
  label,
  confirmText,
}: {
  reportId: string;
  op: Op;
  label: string;
  confirmText: string;
}) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col gap-1">
      <Button
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() => {
          if (!window.confirm(confirmText)) return;
          setMessage(null);
          start(async () => {
            const r = await reportOpAction(reportId, op);
            setMessage(
              r.ok
                ? r.data.changed
                  ? "Done."
                  : "Nothing to change."
                : r.error.message,
            );
          });
        }}
      >
        {label}
      </Button>
      {message ? (
        <span role="status" className="text-xs text-muted-foreground">
          {message}
        </span>
      ) : null}
    </span>
  );
}

/** Resolve: upheld or dismissed, with a required note. */
export function ResolveReportForm({ reportId }: { reportId: string }) {
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const submit = (outcome: "upheld" | "dismissed") => {
    setMessage(null);
    start(async () => {
      const r = await resolveReportAction(reportId, outcome, note);
      if (!r.ok) setMessage(r.error.message);
    });
  };
  return (
    <div className="space-y-2">
      <Label htmlFor="resolution">Resolution note (required)</Label>
      <Textarea
        id="resolution"
        value={note}
        maxLength={RESOLUTION_MAX}
        onChange={(e) => setNote(e.target.value)}
        rows={3}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={pending || !note.trim()}
          onClick={() => submit("upheld")}
        >
          Uphold
        </Button>
        <Button
          variant="outline"
          disabled={pending || !note.trim()}
          onClick={() => submit("dismissed")}
        >
          Dismiss
        </Button>
      </div>
      {message ? (
        <p role="alert" className="text-sm text-destructive-text">
          {message}
        </p>
      ) : null}
    </div>
  );
}

/** Clears an under-13 outcome so the person is asked again. */
export function ClearAgeButton({
  targetId,
  label,
}: {
  targetId: string;
  label: string;
}) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <span className="inline-flex items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() => {
          if (
            !window.confirm(
              `Clear the age check for ${label}? They'll be asked again next time they open GainPeak.`,
            )
          )
            return;
          start(async () => {
            const r = await clearAgeDeterminationAction(targetId);
            setMessage(r.ok ? "Cleared." : r.error.message);
          });
        }}
      >
        Clear age check
      </Button>
      {message ? (
        <span role="status" className="text-xs text-muted-foreground">
          {message}
        </span>
      ) : null}
    </span>
  );
}
