import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/feedback/empty-state";
import { BackLink, MesocycleStatusBadge } from "@/components/plan/plan-bits";
import { formatPlanRange } from "@overload/shared/plan/calendar";
import { listCloneSourcesPage } from "@/lib/plan/queries";
import { requireAccount } from "@/lib/data/account";
import { Pagination } from "@/components/layered/pagination";
import { PageFocus } from "@/components/layered/page-focus";
import { pagedHref, readPage } from "@/lib/paging/url";
import { PLAN_LIBRARY_COPY } from "@overload/shared/plan/library";

export const metadata = { title: "Clone a mesocycle · GainPeak" };

const HEADING = "clone-sources";

/**
 * Choose which prior block to carry forward (active or archived; spec D47).
 * GainPeak 2.0 E5b (RD-E-77): 10 a page (`?page=`), the active block first.
 */
export default async function CloneSourcePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const account = await requireAccount();
  const page = await listCloneSourcesPage(account, {
    page: readPage(await searchParams),
  });
  const sources = page.items;

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <BackLink href="/plan" label="Plan" />
        <h1
          id={HEADING}
          tabIndex={-1}
          className="text-[23px] leading-7 font-medium tracking-[-0.022em] focus:outline-none"
        >
          {PLAN_LIBRARY_COPY.cloneTitle}
        </h1>
        <PageFocus targetId={HEADING} page={page.page} />
        {page.total > 0 && (
          <p className="text-sm text-text-secondary">
            Copies the plan only. Workout history stays with the original.
          </p>
        )}
      </div>

      {page.total === 0 ? (
        <EmptyState
          title="Nothing to clone yet. Create a mesocycle first."
          action={
            <Button asChild variant="outline">
              <Link href="/plan/new">New mesocycle</Link>
            </Button>
          }
        />
      ) : (
        <ul className="layered-card divide-y divide-edge overflow-hidden rounded-card">
          {sources.map((m) => (
            <li key={m.id}>
              <Link
                href={`/plan/clone/${m.id}`}
                className="flex min-h-14 items-center gap-3 px-4 py-3 focus-visible:-outline-offset-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    <span className="truncate">{m.name}</span>
                    <MesocycleStatusBadge status={m.status} />
                  </p>
                  <p className="text-xs text-text-secondary tabular-nums">
                    {m.splitLabel} · {m.sessionCount}{" "}
                    {m.sessionCount === 1 ? "session" : "sessions"}
                    {m.startDate && m.endDate
                      ? ` · ${formatPlanRange(m.startDate, m.endDate)}`
                      : ""}
                  </p>
                </div>
                <ChevronRight
                  aria-hidden
                  className="size-4 text-text-secondary"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pagination
        meta={page}
        hrefFor={(p) => pagedHref("/plan/clone", { page: p })}
        label={PLAN_LIBRARY_COPY.clonePagesLabel}
      />
    </section>
  );
}
