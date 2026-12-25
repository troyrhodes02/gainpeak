"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { ChevronDown } from "lucide-react";
import {
  MONTH_NAMES,
  WORKOUT_ARCHIVE_COPY,
  isFiltered,
  type WorkoutFilter,
} from "@overload/shared/history/workout-filter";
import { cn } from "@/lib/utils";
import { historyHref } from "./workout-archive-state";

/**
 * History → Workouts' Year and Month filters (GainPeak 2.0 E5a; design.md
 * §10.2, preview.tsx §2): two 44 px pills, "Year 2026 ▾" and "Month All
 * months ▾", each a real `<select>` laid over its pill (the platform picker,
 * the pill's look), then Clear while a filter is on. Choosing applies at once
 * and returns to page 1; the state lives in the URL, so the back button and a
 * bookmark keep it. Without JavaScript the form submits with Apply.
 *
 * Year offers "All years" and every year with a workout, newest first.
 * Month offers "All months" and the twelve months; with a year chosen, the
 * months of that year with no workout are disabled, not hidden.
 */
export function WorkoutFilters({
  filter,
  years,
  monthsWithWorkouts,
  week,
}: {
  filter: WorkoutFilter;
  years: number[];
  monthsWithWorkouts: number[] | null;
  /** The week view's week, kept as the filters change (null: this week). */
  week: string | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const go = (next: WorkoutFilter) =>
    start(() =>
      router.push(historyHref({ ...next, page: 1 }, week, { anchor: true })),
    );
  const yearOptions =
    filter.year !== null && !years.includes(filter.year)
      ? [filter.year, ...years].sort((a, b) => b - a)
      : years;
  const monthOn = (m: number) =>
    monthsWithWorkouts === null ||
    monthsWithWorkouts.includes(m) ||
    m === filter.month;

  return (
    <form
      method="get"
      action="/history"
      aria-label="Filter workouts"
      aria-busy={pending || undefined}
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
      }}
    >
      {week ? <input type="hidden" name="week" value={week} /> : null}
      <FilterPill
        label={WORKOUT_ARCHIVE_COPY.year}
        name="year"
        value={filter.year === null ? "" : String(filter.year)}
        shown={
          filter.year === null
            ? WORKOUT_ARCHIVE_COPY.allYears
            : String(filter.year)
        }
        onChange={(v) => go({ ...filter, year: v === "" ? null : Number(v) })}
      >
        <option value="">{WORKOUT_ARCHIVE_COPY.allYears}</option>
        {yearOptions.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </FilterPill>
      <FilterPill
        label={WORKOUT_ARCHIVE_COPY.month}
        name="month"
        value={filter.month === null ? "" : String(filter.month)}
        shown={
          filter.month === null
            ? WORKOUT_ARCHIVE_COPY.allMonths
            : MONTH_NAMES[filter.month - 1]
        }
        onChange={(v) => go({ ...filter, month: v === "" ? null : Number(v) })}
      >
        <option value="">{WORKOUT_ARCHIVE_COPY.allMonths}</option>
        {MONTH_NAMES.map((name, i) => (
          <option key={name} value={i + 1} disabled={!monthOn(i + 1)}>
            {name}
          </option>
        ))}
      </FilterPill>
      {isFiltered(filter) ? (
        <Link
          href={historyHref({ year: null, month: null }, week, {
            anchor: true,
          })}
          className="inline-flex min-h-11 items-center rounded-full px-2 text-[14px] font-medium text-accent-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {WORKOUT_ARCHIVE_COPY.clear}
        </Link>
      ) : null}
      <noscript>
        <button
          type="submit"
          className="inline-flex min-h-11 items-center rounded-full px-3 text-[14px] font-medium text-accent-text"
        >
          Apply
        </button>
      </noscript>
    </form>
  );
}

function FilterPill({
  label,
  name,
  value,
  shown,
  onChange,
  children,
}: {
  label: string;
  name: string;
  value: string;
  shown: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "relative inline-flex h-11 items-center gap-1.5 rounded-full pr-3 pl-3.5 text-[14px] leading-5 font-medium text-foreground ring-1 ring-edge-strong ring-inset",
        "has-[select:focus-visible]:outline-2 has-[select:focus-visible]:outline-offset-2 has-[select:focus-visible]:outline-ring",
        "hover:bg-surface-raised",
      )}
    >
      <span aria-hidden className="text-text-secondary">
        {label}
      </span>
      <span aria-hidden>{shown}</span>
      <ChevronDown
        aria-hidden
        strokeWidth={2}
        className="size-4 text-text-secondary"
      />
      <select
        name={name}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 size-full cursor-pointer appearance-none rounded-full opacity-0"
      >
        {children}
      </select>
    </span>
  );
}
