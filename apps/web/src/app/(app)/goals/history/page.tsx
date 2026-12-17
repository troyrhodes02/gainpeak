import { connection } from "next/server";
import { GOALS_COPY } from "@overload/shared/goals/goal-card";
import { GoalHistoryList } from "@/components/goals/goal-history-list";
import { BackLink } from "@/components/plan/plan-bits";
import { reconcileGoalCompletionsSafely } from "@/lib/goals/goals";
import { listGoalHistoryPage } from "@/lib/goals/queries";
import { requireAccount } from "@/lib/data/account";
import { Pagination } from "@/components/layered/pagination";
import { PageFocus } from "@/components/layered/page-focus";
import { pagedHref, readPage } from "@/lib/paging/url";

export const metadata = { title: "Goal history · GainPeak" };

const HEADING = "goal-history";

/**
 * Goal history (design Screen 5; R46, R47; Overload 2.0 A4 design.md G2):
 * reached and manually archived goals, most recently archived first,
 * secondary to the active list. GainPeak 2.0 E5b (RD-E-77): 10 a page
 * (`?page=`), a page past the last showing the last.
 */
export default async function GoalHistoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const account = await requireAccount();
  // Request-time only: reconciliation may write a completion, which must
  // never happen during a build-time prerender (and reads the clock).
  await connection();
  await reconcileGoalCompletionsSafely(account);
  const history = await listGoalHistoryPage(account, {
    page: readPage(await searchParams),
  });

  return (
    <section className="grid gap-4">
      <div>
        <BackLink href="/goals" label="Goals" />
        <h1
          id={HEADING}
          tabIndex={-1}
          className="text-[23px] leading-7 font-medium tracking-[-0.022em] focus:outline-none"
        >
          {GOALS_COPY.history}
        </h1>
        <PageFocus targetId={HEADING} page={history.page} />
      </div>
      <GoalHistoryList goals={history.items} />
      <Pagination
        meta={history}
        hrefFor={(p) => pagedHref("/goals/history", { page: p })}
        label={GOALS_COPY.historyPagesLabel}
        className="mt-0"
      />
    </section>
  );
}
