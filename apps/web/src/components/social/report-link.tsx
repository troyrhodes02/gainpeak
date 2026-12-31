"use client";

import { useState } from "react";
import { Flag } from "lucide-react";
import type { ReportTargetKindValue } from "@overload/shared/moderation/reports";
import { ReportDialog } from "./report-dialog";

/**
 * A quiet footer link that opens the Report dialog (Launch readiness design
 * §6): "Report this" under an opened share link, "Report @username" under a
 * received invitation.
 */
export function ReportLink({
  target,
  refValue,
  username,
  label,
}: {
  target: ReportTargetKindValue;
  refValue: string;
  username?: string | null;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm text-text-secondary underline-offset-4 hover:underline"
      >
        <Flag aria-hidden strokeWidth={2} className="size-4" />
        {label}
      </button>
      <ReportDialog
        open={open}
        onOpenChange={setOpen}
        target={target}
        refValue={refValue}
        username={username}
      />
    </>
  );
}
