import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { requireAdmin } from "@/lib/data/admin/identity";
import { getReport } from "@/lib/data/admin/reports";
import { instantLabel } from "@/lib/admin/format";
import { Badge } from "@/components/ui/badge";
import {
  ReportOpButton,
  ResolveReportForm,
} from "@/components/admin/report-controls";
import { REPORT_REASON_LABELS } from "@overload/shared/moderation/reports";

type PageProps = { params: Promise<{ id: string }> };

function Field({ label, value }: { label: string; value: unknown }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="break-words whitespace-pre-wrap">
        {Array.isArray(value) ? value.join(" · ") : String(value)}
      </dd>
    </div>
  );
}

/**
 * One report (Launch readiness design §7). What the reporter saw (published
 * words only, copied at report time), what the reported account shows now,
 * the audited actions, and the resolution. Suspension is on the account
 * page, linked here. An unknown id is not-found.
 */
export default async function AdminReportPage({ params }: PageProps) {
  const actor = await requireAdmin();
  const { id } = await params;
  const r = await getReport(actor, id);
  if (!r) notFound();
  const s = r.snapshot;
  const open = r.status === "open";
  return (
    <section className="max-w-2xl space-y-5">
      <Link
        href="/admin/reports"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft aria-hidden className="size-4" />
        Reports
      </Link>
      <h1 className="text-[23px] leading-7 font-medium tracking-[-0.022em]">
        {REPORT_REASON_LABELS[r.reason]}
      </h1>
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground tabular-nums">
        <Badge variant="secondary">{r.status}</Badge>
        Reported {instantLabel(r.createdAt, actor.timeZone)} by{" "}
        {r.reporter.username ? `@${r.reporter.username}` : "a deleted account"}
      </div>
      {r.note ? (
        <blockquote className="rounded-card border border-border bg-card p-4 whitespace-pre-wrap">
          {r.note}
        </blockquote>
      ) : null}

      <div className="space-y-2">
        <h2 className="text-[17px] font-medium">What they saw</h2>
        <dl className="space-y-2 rounded-card border border-border bg-card p-4 text-sm">
          <Field label="Username" value={s.username} />
          <Field label="Display name" value={s.displayName} />
          <Field label="Bio" value={s.bio} />
          <Field label="Title" value={s.title} />
          <Field label="Names in it" value={s.names} />
          <Field label="Reference" value={r.targetRef} />
        </dl>
      </div>

      <div className="space-y-2">
        <h2 className="text-[17px] font-medium">The account now</h2>
        {r.reported.username === null && r.reported.status === null ? (
          <p className="text-sm text-muted-foreground">
            This account has been deleted.
          </p>
        ) : (
          <>
            <dl className="space-y-2 rounded-card border border-border bg-card p-4 text-sm">
              <Field
                label="Username"
                value={r.reported.username && `@${r.reported.username}`}
              />
              <Field label="Display name" value={r.reported.displayName} />
              <Field label="Bio" value={r.reported.bio} />
              <Field label="Status" value={r.reported.status} />
            </dl>
            <div className="flex flex-wrap gap-2">
              {r.reported.displayName ? (
                <ReportOpButton
                  reportId={r.id}
                  op="clear_display_name"
                  label="Clear display name"
                  confirmText="Clear this account's display name? It's recorded in the audit log."
                />
              ) : null}
              {r.reported.bio ? (
                <ReportOpButton
                  reportId={r.id}
                  op="clear_bio"
                  label="Clear bio"
                  confirmText="Clear this account's bio? It's recorded in the audit log."
                />
              ) : null}
              {r.targetKind === "share_link" ? (
                <ReportOpButton
                  reportId={r.id}
                  op="revoke_share"
                  label="Revoke share link"
                  confirmText="Revoke this share link? Nobody will be able to open it."
                />
              ) : null}
              {r.targetKind === "invitation" ? (
                <ReportOpButton
                  reportId={r.id}
                  op="withdraw_invitation"
                  label="Withdraw invitation"
                  confirmText="Withdraw this invitation if it's still waiting?"
                />
              ) : null}
              <Link
                href={`/admin/accounts/${r.reported.id}`}
                className="inline-flex h-8 items-center rounded-md border border-border px-3 text-sm hover:bg-surface-raised"
              >
                Suspend or review account
              </Link>
            </div>
          </>
        )}
      </div>

      <div className="space-y-2">
        <h2 className="text-[17px] font-medium">Resolution</h2>
        {open ? (
          <ResolveReportForm reportId={r.id} />
        ) : (
          <p className="text-sm whitespace-pre-wrap">
            {r.resolution}
            {r.resolvedAt ? (
              <span className="block text-muted-foreground tabular-nums">
                {instantLabel(r.resolvedAt, actor.timeZone)}
              </span>
            ) : null}
          </p>
        )}
      </div>
    </section>
  );
}
