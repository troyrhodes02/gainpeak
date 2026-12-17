"use client";

import Link from "next/link";
import { useRef, type KeyboardEvent } from "react";
import { Lock } from "lucide-react";
import { LOCK_COPY } from "@overload/shared/entitlements/copy";
import { cn } from "@/lib/utils";

export type Segment = {
  key: string;
  label: string;
  /** Link mode: the segment's own URL (History's Workouts · Calendar · Exercises). */
  href?: string;
  /** A Pro segment on a Free account: a lock, still choosable (it explains). */
  locked?: boolean;
};

const itemClass = (selected: boolean) =>
  cn(
    "relative inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-[10px] px-3 text-[15px] leading-5 font-medium whitespace-nowrap transition-colors duration-150 motion-reduce:transition-none before:absolute before:inset-x-0 before:-inset-y-1 before:content-['']",
    selected
      ? "bg-accent-soft text-accent-text"
      : "text-text-secondary hover:text-foreground",
  );

/**
 * The segmented control (design.md §5.1; A4 §15), Balanced since GainPeak
 * E3 (o2-e-gainpeak design.md §7 rule 4): the selected option is the
 * accentSoft fill with accentText, no ring. Three modes:
 * links, for segments that are URLs (a nav whose current item carries
 * `aria-current`), a tablist for in-page state (← → move the choice), or
 * a radiogroup for a setting (`role="radio"`, Overload 2.0 C design §8:
 * the arrow keys move and select, one Tab stop). 36 tall inside a 44 hit
 * row (each option's hit area is the full 44 row, A6 RD-A6-92); no glow on
 * the selected segment (OD-15).
 */
export function SegmentedControl({
  segments,
  value,
  label,
  onChange,
  className,
  mode = "tabs",
  busy = false,
  describedBy,
}: {
  segments: readonly Segment[];
  value: string;
  label: string;
  onChange?: (key: string) => void;
  className?: string;
  /** `radio`: a setting's choice (a radiogroup); `tabs` otherwise. */
  mode?: "tabs" | "radio";
  /**
   * Radio mode: a save is in flight. The control reads `aria-disabled` and
   * ignores every choice until it settles, keeping focus where it is (a
   * `disabled` button would drop it; Overload 2.0 C RD-C-54).
   */
  busy?: boolean;
  /** Radio mode: the id of the words that describe the choice. */
  describedBy?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const shell = cn(
    "flex min-h-11 items-center gap-1 rounded-control bg-surface-raised p-1 ring-1 ring-edge ring-inset",
    className,
  );
  const lockIcon = (
    <Lock aria-hidden strokeWidth={2} className="size-3.5 shrink-0" />
  );

  if (segments.every((s) => s.href)) {
    return (
      <nav aria-label={label} className={shell}>
        {segments.map((s) => (
          <Link
            key={s.key}
            href={s.href as string}
            aria-current={s.key === value ? "page" : undefined}
            className={itemClass(s.key === value)}
          >
            {s.locked ? lockIcon : null}
            {s.label}
          </Link>
        ))}
      </nav>
    );
  }

  const move = (e: KeyboardEvent, i: number) => {
    const radio = mode === "radio";
    const step =
      e.key === "ArrowRight" || (radio && e.key === "ArrowDown")
        ? 1
        : e.key === "ArrowLeft" || (radio && e.key === "ArrowUp")
          ? -1
          : 0;
    if (!step) return;
    e.preventDefault();
    if (busy) return;
    const next = (i + step + segments.length) % segments.length;
    refs.current[next]?.focus();
    onChange?.(segments[next].key);
  };
  if (mode === "radio") {
    return (
      <div
        role="radiogroup"
        aria-label={label}
        aria-describedby={describedBy}
        aria-disabled={busy || undefined}
        className={shell}
      >
        {segments.map((s, i) => (
          <button
            key={s.key}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={s.key === value}
            aria-disabled={busy || undefined}
            tabIndex={s.key === value ? 0 : -1}
            onClick={() => {
              if (!busy && s.key !== value) onChange?.(s.key);
            }}
            onKeyDown={(e) => move(e, i)}
            className={cn(
              itemClass(s.key === value),
              // Busy (design §6.1): the in-flight choice is dimmed to
              // textSecondary until its save settles; nothing reacts to hover.
              busy && "cursor-default text-text-secondary",
              busy && "hover:text-text-secondary",
            )}
          >
            {s.label}
          </button>
        ))}
      </div>
    );
  }
  return (
    <div role="tablist" aria-label={label} className={shell}>
      {segments.map((s, i) => (
        <button
          key={s.key}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="tab"
          aria-selected={s.key === value}
          tabIndex={s.key === value ? 0 : -1}
          onClick={() => onChange?.(s.key)}
          onKeyDown={(e) => move(e, i)}
          className={itemClass(s.key === value)}
        >
          {s.locked ? lockIcon : null}
          {s.label}
          {s.locked ? (
            <span className="sr-only">{LOCK_COPY.spokenSuffix}</span>
          ) : null}
        </button>
      ))}
    </div>
  );
}
