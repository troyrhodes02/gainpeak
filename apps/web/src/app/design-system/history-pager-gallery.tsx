import type { HistoryWeekView } from "@overload/shared/contracts/history";
import { historyWeekPagerLabel } from "@overload/shared/progression/logged-exercise-list";
import { SectionLabel } from "@/components/layered/section-label";
import { WeekPager } from "@/components/history/week-pager";

/**
 * Overload 2.0 phase F, UX-06 (design.md §2, spec §6, preview.tsx): the
 * History week pager in the gallery, for the Playwright baselines, from
 * static mock weeks drawn through the shipped view and the shared label
 * words. Four states: a mid-block week (both chevrons), this week at the
 * start of the history (Previous week disabled, as a first block's first
 * week), an older week with This week, and a week outside any block. Hrefs
 * stay on this page.
 */
const TODAY = "2026-12-09";
const THIS_WEEK = "2026-12-07";

const active = (weekNumber: number): HistoryWeekView => ({
  kind: "active",
  blockName: "Strength Block 2",
  weekNumber,
  lengthWeeks: 6,
  days: [],
  cardio: [],
});

const STATES: {
  name: string;
  weekStart: string;
  weekEnd: string;
  view: HistoryWeekView;
  previous: boolean;
  next: boolean;
  thisWeek: boolean;
}[] = [
  {
    name: "A mid-block week (both chevrons)",
    weekStart: "2026-11-30",
    weekEnd: "2026-12-06",
    view: active(3),
    previous: true,
    next: true,
    thisWeek: true,
  },
  {
    name: "This week, the first logged week (both chevrons disabled)",
    weekStart: THIS_WEEK,
    weekEnd: "2026-12-13",
    view: active(1),
    previous: false,
    next: false,
    thisWeek: false,
  },
  {
    name: "An older week, with This week",
    weekStart: "2026-11-02",
    weekEnd: "2026-11-08",
    view: {
      kind: "logged",
      blocks: [
        {
          mesocycleId: "gallery-base",
          name: "Hypertrophy Base",
          status: "archived",
        },
      ],
      days: [],
    },
    previous: true,
    next: true,
    thisWeek: true,
  },
  {
    name: "Outside any block, the earliest week",
    weekStart: "2026-09-14",
    weekEnd: "2026-09-20",
    view: { kind: "logged", blocks: [], days: [] },
    previous: false,
    next: true,
    thisWeek: true,
  },
];

export function HistoryPagerGallery() {
  return (
    <section className="space-y-3">
      <SectionLabel>History week pager (phase F UX-06)</SectionLabel>
      <div className="grid gap-3 sm:grid-cols-2">
        {STATES.map((s, i) => (
          <div
            key={s.name}
            className="layered-card grid max-w-[390px] gap-2 rounded-card p-3"
          >
            <p className="text-[12.5px] leading-4 font-medium text-text-secondary">
              {s.name}
            </p>
            <WeekPager
              label={historyWeekPagerLabel(
                {
                  weekStart: s.weekStart,
                  weekEnd: s.weekEnd,
                  thisWeekStart: THIS_WEEK,
                  view: s.view,
                },
                TODAY,
              )}
              headingId={`gallery-week-pager-${i}`}
              previousHref={s.previous ? "#history-week-pager" : null}
              nextHref={s.next ? "#history-week-pager" : null}
              thisWeekHref={s.thisWeek ? "#history-week-pager" : null}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
