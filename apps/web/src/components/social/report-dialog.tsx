"use client";

import { useId, useState, useTransition } from "react";
import { reportAction } from "@/app/(app)/report-actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { REPORT_REASONS } from "@overload/shared/enums";
import {
  REPORT_COPY,
  REPORT_NOTE_MAX,
  REPORT_REASON_LABELS,
  type ReportReasonValue,
  type ReportTargetKindValue,
} from "@overload/shared/moderation/reports";

/**
 * The Report dialog (Launch readiness design §6; GAIN-377). One required
 * reason, an optional note, and the footnote. After sending it offers Block
 * (the shipped confirmation, through `onBlock`) when the person isn't
 * blocked yet. A repeated report answers the same.
 */
export function ReportDialog({
  open,
  onOpenChange,
  target,
  refValue,
  username,
  onBlock,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: ReportTargetKindValue;
  refValue: string;
  /** The person, for the title and the Block offer; absent on a share link. */
  username?: string | null;
  onBlock?: () => void;
}) {
  const [reason, setReason] = useState<ReportReasonValue | null>(null);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const noteId = useId();

  function reset(next: boolean) {
    if (!next) {
      setReason(null);
      setNote("");
      setSent(false);
      setError(null);
    }
    onOpenChange(next);
  }

  function send() {
    if (!reason) return;
    setError(null);
    start(async () => {
      const r = await reportAction({ target, ref: refValue, reason, note });
      if (r.ok) setSent(true);
      else setError(r.message);
    });
  }

  const title = username ? `Report @${username}` : "Report this shared workout";

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogContent className="rounded-panel sm:max-w-md">
        {sent ? (
          <>
            <DialogHeader>
              <DialogTitle>{REPORT_COPY.sent}</DialogTitle>
              <DialogDescription>{REPORT_COPY.footnote}</DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-2">
              {username && onBlock ? (
                <Button
                  variant="outline"
                  className="h-11"
                  onClick={() => {
                    reset(false);
                    onBlock();
                  }}
                >
                  Block @{username}
                </Button>
              ) : null}
              <Button className="h-11" onClick={() => reset(false)}>
                Done
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription>Why are you reporting this?</DialogDescription>
            </DialogHeader>
            <RadioGroup
              value={reason ?? ""}
              onValueChange={(v) => setReason(v as ReportReasonValue)}
              aria-label="Reason"
              className="gap-1"
            >
              {REPORT_REASONS.map((r) => (
                <Label
                  key={r}
                  className="flex min-h-11 cursor-pointer items-center gap-3 rounded-control px-2 font-normal hover:bg-surface-raised"
                >
                  <RadioGroupItem value={r} />
                  {REPORT_REASON_LABELS[r]}
                </Label>
              ))}
            </RadioGroup>
            <div className="space-y-1.5">
              <Label htmlFor={noteId}>{REPORT_COPY.noteLabel}</Label>
              <Textarea
                id={noteId}
                value={note}
                maxLength={REPORT_NOTE_MAX}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
              />
              {note.length > 400 ? (
                <p className="text-right text-xs text-text-secondary tabular-nums">
                  {note.length} / {REPORT_NOTE_MAX}
                </p>
              ) : null}
            </div>
            <p className="text-sm text-text-secondary">
              {REPORT_COPY.footnote}
            </p>
            {error ? (
              <p role="alert" className="text-sm text-destructive-text">
                {error}
              </p>
            ) : null}
            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                className="h-11"
                onClick={() => reset(false)}
              >
                Cancel
              </Button>
              <Button
                className="h-11"
                disabled={!reason || pending}
                onClick={send}
              >
                {pending ? "Sending…" : "Send report"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
