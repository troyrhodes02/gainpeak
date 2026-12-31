import Link from "next/link";
import { requireAdmin } from "@/lib/data/admin/identity";
import { listReports, parseReportView } from "@/lib/data/admin/reports";
import { listUnder13 } from "@/lib/data/admin/eligibility";
import { instantLabel } from "@/lib/admin/format";
import { Badge } from "@/components/ui/badge";
import { ClearAgeButton } from "@/components/admin/report-controls";
import { REPORT_REASON_LABELS } from "@overload/shared/moderation/reports";
import { cn } from "@/lib/utils";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const TABS = [
  { view: "open", label: "Open" },
  { view: "upheld", label: "Upheld" },
  { view: "dismissed", label: "Dismissed" },
] as const;

const TARGET_LABEL = {
  profile: "Profile",
  invitation: "Invitation",
  share_link: "Share link",
} as const;

/**
 * The report queue (Launch readiness design §7; GAIN-377). Open reports are
 * oldest first, so the 24-hour aim is visible. The under-13 list sits below
 * (GAIN-376): outcomes only, never a date of birth.
 */
export default async function AdminReportsPage({ searchParams }: PageProps) {
  const actor = await requireAdmin();
  const sp = await searchParams;
  const view = parseReportView(sp.view);
  const [data, under13] = await Promise.all([
    listReports(actor, view),
    view === "open" ? listUnder13(actor) : Promise.resolve([]),
  ]);
  return (
    <section className="space-y-6">
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="text-[23px] leading-7 font-medium tracking-[-0.022em]">
          Reports
        </h1>
        <span className="text-sm text-muted-foreground tabular-nums">
          {data.openCount} open
        </span>
      </div>
      <nav aria-label="Report status" className="flex gap-1">
        {TABS.map((t) => (
          <Link
            key={t.view}
            href={
              t.view === "open"
                ? "/admin/reports"
                : `/admin/reports?view=${t.view}`
            }
            aria-current={view === t.view ? "page" : undefined}
            className={cn(
              "rounded-full px-3 py-1.5 text-sm",
              view === t.view
                ? "bg-accent-soft text-accent-text"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {data.rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {view === "open" ? "No open reports." : "Nothing here yet."}
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-card border border-border bg-card">
          {data.rows.map((r) => (
            <li key={r.id}>
              <Link
                href={`/admin/reports/${r.id}`}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-surface-raised"
              >
                <Badge variant="secondary">{TARGET_LABEL[r.targetKind]}</Badge>
                <span className="font-medium">
                  {r.reported.username
                    ? `@${r.reported.username}`
                    : "Deleted account"}
                </span>
                <span className="text-sm text-muted-foreground">
                  {REPORT_REASON_LABELS[r.reason]}
                </span>
                <span className="ml-auto text-sm text-muted-foreground tabular-nums">
                  {instantLabel(r.createdAt, actor.timeZone)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {view === "open" ? (
        <div className="space-y-2">
          <h2 className="text-[17px] font-medium">Accounts under 13</h2>
          <p className="text-sm text-muted-foreground">
            Restricted, never deleted automatically. Follow the under-13 steps
            in the launch-readiness runbook.
          </p>
          {under13.length === 0 ? (
            <p className="text-sm text-muted-foreground">None.</p>
          ) : (
            <ul className="divide-y divide-border rounded-card border border-border bg-card">
              {under13.map((u) => (
                <li
                  key={u.id}
                  className="flex flex-wrap items-center gap-3 px-4 py-3"
                >
                  <Link
                    href={`/admin/accounts/${u.id}`}
                    className="font-medium"
                  >
                    {u.name ?? (u.username ? `@${u.username}` : "No name")}
                  </Link>
                  <span className="text-sm text-muted-foreground tabular-nums">
                    {u.determinedAt
                      ? `Checked ${instantLabel(u.determinedAt, actor.timeZone)}`
                      : null}
                  </span>
                  <span className="ml-auto">
                    <ClearAgeButton
                      targetId={u.id}
                      label={u.name ?? u.username ?? "this account"}
                    />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </section>
  );
}
