import { REPORT_REASONS, REPORT_TARGET_KINDS } from "../enums";

/**
 * Launch readiness (GAIN-377): what a lifter can report and the words the
 * report flow uses (design §6). Shared by the web dialog, the iPhone sheet
 * and the server's validation.
 */
export type ReportTargetKindValue = (typeof REPORT_TARGET_KINDS)[number];
export type ReportReasonValue = (typeof REPORT_REASONS)[number];

export const REPORT_NOTE_MAX = 500;

export const REPORT_REASON_LABELS: Record<ReportReasonValue, string> = {
  harassment: "Harassment or bullying",
  hate: "Hate or discrimination",
  sexual: "Sexual content",
  impersonation: "Pretending to be someone else",
  spam: "Spam or scams",
  other: "Something else",
};

export const REPORT_COPY = {
  footnote:
    "They won't be told who reported them. We aim to review reports within 24 hours.",
  noteLabel: "Anything else we should know? (optional)",
  sent: "Thanks. We'll review it.",
  limited: "You've sent a lot of reports. Try again later.",
  gone: "This isn't available anymore.",
  reasonRequired: "Choose a reason.",
  noteTooLong: `Keep it to ${REPORT_NOTE_MAX} characters.`,
} as const;

export function isReportReason(v: unknown): v is ReportReasonValue {
  return (
    typeof v === "string" && (REPORT_REASONS as readonly string[]).includes(v)
  );
}

export function isReportTargetKind(v: unknown): v is ReportTargetKindValue {
  return (
    typeof v === "string" &&
    (REPORT_TARGET_KINDS as readonly string[]).includes(v)
  );
}

/** The optional note: trimmed, empty is none, over the limit is refused. */
export function parseReportNote(
  v: unknown,
): { ok: true; note: string | null } | { ok: false } {
  if (v === undefined || v === null) return { ok: true, note: null };
  if (typeof v !== "string") return { ok: false };
  const t = v.trim();
  if (!t) return { ok: true, note: null };
  return t.length <= REPORT_NOTE_MAX ? { ok: true, note: t } : { ok: false };
}

export type SubmitReportRequest = {
  target: ReportTargetKindValue;
  /** A username, an invitation id, or a share code. */
  ref: string;
  reason: ReportReasonValue;
  note?: string | null;
};
