"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { ChevronRight, Sparkles } from "lucide-react";
import { Tag } from "@/components/layered/tag";
import { CallTag } from "@/components/progression/call-tag";
import type {
  DemoScenario,
  DemoScenarioId,
  ProgressionDemoData,
} from "@/lib/marketing/concepts/progression-demo";
import { cn } from "@/lib/utils";

/**
 * LANDING-02, the progression demonstration (GainPeak 2.0 phase F, F2;
 * concepts.md §5). Every figure and sentence arrives computed on the server
 * by the real engine and the one recommendation builder
 * (`lib/marketing/concepts/progression-demo.ts`); this island only presents
 * them. Sample numbers, labelled as such, never a visitor's data.
 *
 * - The picker is a native radio group styled as the segmented control:
 *   arrow keys, Tab, touch and mouse for free. The panel for the checked
 *   radio shows through CSS (`:has`, concepts.css), so the demo works before
 *   hydration and with JavaScript off; without `:has` every scenario is
 *   listed one after another (the static version).
 * - The radios are uncontrolled (`defaultChecked`): a choice made before
 *   hydration stands, and the island adopts it once it hydrates.
 * - Every session the verdict read is marked, in words for screen readers:
 *   the two the rule read, and on a Progress call the earlier one the e1RM
 *   trend check also read (with a visible sentence saying so).
 * - JavaScript adds only the polite announcement and, on a switch (never on
 *   first render), the demo-only odometer roll and the marks' short settle.
 *   Reduce Motion: the switch is instant.
 * - Optional: nothing here gates signup.
 */

export type DemoVariant = "stage" | "compact" | "glass";

const LABEL = "text-[12.5px] leading-4 font-medium text-text-secondary";

function stepStyle(i: number): CSSProperties {
  return { "--i": i } as CSSProperties;
}

/** The demo-only odometer: each digit is a 0–9 strip; it rolls on a switch. */
function Odometer({
  value,
  from,
  active,
}: {
  value: string;
  from: string | null;
  active: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  // Before paint: the newly shown panel never flashes its final digits.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !active || from === null || from === value) return;
    if (from.length !== value.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const strips = el.querySelectorAll<HTMLElement>("[data-digit]");
    strips.forEach((strip, i) => {
      const fromDigit = from.replace(/\D/g, "")[i];
      if (fromDigit === undefined) return;
      strip.removeAttribute("data-roll");
      strip.style.setProperty("--d", fromDigit);
    });
    // Commit the starting digits, then roll to this scenario's value.
    void el.getBoundingClientRect();
    strips.forEach((strip) => {
      strip.setAttribute("data-roll", "");
      strip.style.setProperty("--d", strip.dataset.digit ?? "0");
    });
  }, [active, from, value]);

  return (
    <span ref={ref} className="inline-flex">
      <span aria-hidden className="inline-flex">
        {[...value].map((ch, i) =>
          /\d/.test(ch) ? (
            <span key={i} className="lc-odo-digit">
              <span
                className="lc-odo-strip"
                data-digit={ch}
                style={{ "--d": ch } as CSSProperties}
              >
                {"0123456789".split("").map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          ) : (
            <span key={i}>{ch}</span>
          ),
        )}
      </span>
      <span className="sr-only">{value}</span>
    </span>
  );
}

function Sessions({
  scenario,
  repMin,
  repMax,
}: {
  scenario: DemoScenario;
  repMin: number;
  repMax: number;
}) {
  let k = 0;
  return (
    <ol className="flex flex-col gap-1.5">
      {scenario.sessions.map((s) => (
        <li
          key={s.label}
          data-read={s.readBy ?? undefined}
          className={cn(
            "flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-control border px-2.5 py-2",
            s.readBy === "call"
              ? "layered-card border-transparent"
              : s.readBy === "trend"
                ? "border-dashed border-input-edge"
                : "border-transparent",
          )}
        >
          <span className="w-18 shrink-0 text-[13px] leading-[18px] text-text-secondary">
            {s.label}
            <span className="sr-only">
              {s.readBy === "call"
                ? ", read by the call"
                : s.readBy === "trend"
                  ? ", read by the trend check"
                  : ", not read"}
            </span>
          </span>
          <span className="w-15 shrink-0 text-[14px] leading-5 font-medium tabular-nums">
            {s.weightLabel}
          </span>
          <span className="flex gap-1.5">
            {s.reps.map((r, i) => {
              const read = s.readBy === "call";
              const marked = read && r.mark !== null;
              const mark = read ? r.mark : null;
              return (
                <span
                  key={i}
                  data-lc-mark={marked ? (r.mark ?? undefined) : undefined}
                  style={marked ? stepStyle(k++) : undefined}
                  className={cn(
                    "inline-flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-[13px] font-semibold tabular-nums",
                    mark === "top"
                      ? "bg-progress-fill text-progress-text"
                      : mark === "below"
                        ? "bg-deload-fill text-deload-text"
                        : "bg-surface-inset text-foreground",
                  )}
                >
                  {r.reps}
                  <span className="sr-only">
                    {mark === "top"
                      ? ` reps, the top of ${repMin}–${repMax}`
                      : mark === "below"
                        ? ` reps, below ${repMin}`
                        : " reps"}
                  </span>
                </span>
              );
            })}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** The visual key (each row also says what read it, in words). */
function Legend({
  scenario,
  repMin,
  repMax,
}: {
  scenario: DemoScenario;
  repMin: number;
  repMax: number;
}) {
  const trend = scenario.sessions.some((s) => s.readBy === "trend");
  return (
    <p
      aria-hidden
      className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] leading-4 text-text-secondary"
    >
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-block size-3 rounded-full bg-progress-fill ring-1 ring-progress-text/40" />
        Top of {repMin}–{repMax}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-block size-3 rounded-full bg-deload-fill ring-1 ring-deload-segment/50" />
        Below {repMin}
      </span>
      <span>Raised: the sessions the call reads</span>
      {trend ? (
        <span>Dashed: an earlier session the trend check reads</span>
      ) : null}
    </p>
  );
}

function CallLine({ scenario }: { scenario: DemoScenario }) {
  return scenario.tag ? (
    <CallTag tag={scenario.tag} />
  ) : (
    // A plain hold has no tag in the app; the demo names it in words only.
    <span className="text-[15px] leading-5 font-semibold text-foreground">
      {scenario.label}
    </span>
  );
}

function Action({
  scenario,
  from,
  active,
  className,
}: {
  scenario: DemoScenario;
  from: string | null;
  active: boolean;
  className?: string;
}) {
  const strong = scenario.recommendation.tone === "strong";
  return (
    <p
      className={cn(
        "tabular-nums",
        strong
          ? "font-semibold text-foreground"
          : "font-medium text-text-secondary",
        className,
      )}
    >
      {scenario.action.before}
      {scenario.action.value !== null ? (
        <Odometer value={scenario.action.value} from={from} active={active} />
      ) : null}
      {scenario.action.after}
    </p>
  );
}

function Why({ scenario }: { scenario: DemoScenario }) {
  return (
    <>
      <p className="text-[15px] leading-[21px] text-text-secondary tabular-nums">
        {scenario.recommendation.evidence}
      </p>
      {scenario.trendNote ? (
        <p className="text-[13.5px] leading-[19px] text-text-secondary tabular-nums">
          {scenario.trendNote}
        </p>
      ) : null}
    </>
  );
}

export function ProgressionDemo({
  data,
  variant = "stage",
  className,
}: {
  data: ProgressionDemoData;
  variant?: DemoVariant;
  className?: string;
}) {
  const name = useId();
  const picker = useRef<HTMLFieldSetElement>(null);
  const [selected, setSelected] = useState<DemoScenarioId>(
    data.scenarios[0].id,
  );

  // The radios are uncontrolled: a choice made before hydration stays
  // checked; adopt it once (quietly: no announcement, no roll).
  useEffect(() => {
    const checked = picker.current?.querySelector<HTMLInputElement>(
      "input[type=radio]:checked",
    );
    const id = checked?.value as DemoScenarioId | undefined;
    if (id && id !== data.scenarios[0].id) setSelected(id);
  }, [data.scenarios]);
  const [previous, setPrevious] = useState<DemoScenarioId | null>(null);
  const [spoken, setSpoken] = useState("");
  const byId = new Map(data.scenarios.map((s) => [s.id, s]));
  const fromValue = previous
    ? (byId.get(previous)?.action.value ?? null)
    : null;

  function choose(id: DemoScenarioId) {
    if (id === selected) return;
    setPrevious(selected);
    setSelected(id);
    setSpoken(byId.get(id)?.announcement ?? "");
  }

  const glass = variant === "glass";
  const compact = variant !== "stage";

  return (
    <div
      className={cn("lc-demo flex flex-col gap-4", className)}
      data-variant={variant}
      data-lc-touched={previous ? "" : undefined}
    >
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Tag tone="neutral">{data.label}</Tag>
          <Tag tone="accent" icon={<Sparkles aria-hidden strokeWidth={2} />}>
            Pro
          </Tag>
        </div>
        <p className="text-sm leading-5 text-text-secondary">{data.planNote}</p>
      </div>

      <div className="flex flex-col gap-0.5">
        <h3 className="text-[17px] leading-[22px] font-medium tracking-[-0.01em] text-foreground">
          {data.exercise}
        </h3>
        <p className="text-[13.5px] leading-[18px] text-text-secondary tabular-nums">
          {data.prescription}
        </p>
      </div>

      <fieldset
        ref={picker}
        data-lc-picker
        className={cn(
          "grid grid-cols-3 gap-1 p-1",
          glass
            ? "glass layered-float rounded-full"
            : "rounded-[14px] bg-surface-raised ring-1 ring-edge ring-inset",
        )}
      >
        <legend className="sr-only">Sample history</legend>
        {data.scenarios.map((s, i) => (
          <label
            key={s.id}
            className={cn(
              "flex min-h-11 cursor-pointer flex-col items-center justify-center px-2 py-1.5 text-center text-text-secondary transition-colors duration-150 hover:text-foreground motion-reduce:transition-none",
              "has-[:checked]:bg-accent-soft has-[:checked]:text-accent-text",
              "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
              glass ? "rounded-full" : "rounded-[10px]",
            )}
          >
            <input
              type="radio"
              className="sr-only"
              name={name}
              value={s.id}
              data-lc-choice={s.id}
              defaultChecked={i === 0}
              onChange={() => choose(s.id)}
            />
            <span className="text-[15px] leading-5 font-medium">{s.label}</span>
            {compact ? null : (
              <span className="text-[12px] leading-4">{s.hint}</span>
            )}
          </label>
        ))}
      </fieldset>

      {data.scenarios.map((s) => {
        const active = s.id === selected;
        return (
          <div key={s.id} data-lc-panel={s.id}>
            <p
              data-lc-panel-title
              className="mb-2 text-[15px] leading-5 font-semibold text-foreground"
            >
              {s.label}: {s.hint}
            </p>
            {compact ? (
              <div
                data-lc-result
                className="layered-card flex flex-col gap-2 rounded-panel p-4"
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <CallLine scenario={s} />
                  <Action
                    scenario={s}
                    from={fromValue}
                    active={active}
                    className="text-[17px] leading-6"
                  />
                </div>
                <Why scenario={s} />
                <details className="group mt-1">
                  <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-md text-[14px] font-medium text-accent-text [&::-webkit-details-marker]:hidden">
                    <ChevronRight
                      aria-hidden
                      strokeWidth={2}
                      className="size-4 transition-transform group-open:rotate-90 motion-reduce:transition-none"
                    />
                    Show the sets
                  </summary>
                  <div className="mt-1">
                    <Sessions
                      scenario={s}
                      repMin={data.repMin}
                      repMax={data.repMax}
                    />
                    <Legend
                      scenario={s}
                      repMin={data.repMin}
                      repMax={data.repMax}
                    />
                  </div>
                </details>
              </div>
            ) : (
              <div className="grid gap-3 lg:grid-cols-[1.25fr_1fr_1fr]">
                <div className="layered-panel rounded-panel p-3.5">
                  <p className={cn(LABEL, "mb-2.5 px-1")}>1 · Logged sets</p>
                  <Sessions
                    scenario={s}
                    repMin={data.repMin}
                    repMax={data.repMax}
                  />
                  <div className="px-1">
                    <Legend
                      scenario={s}
                      repMin={data.repMin}
                      repMax={data.repMax}
                    />
                  </div>
                </div>
                <div
                  data-lc-result
                  className="layered-card flex flex-col gap-2.5 rounded-panel p-4"
                >
                  <p className={LABEL}>2 · The call</p>
                  <CallLine scenario={s} />
                  <Why scenario={s} />
                </div>
                <div
                  data-lc-result
                  className="layered-card flex flex-col gap-2.5 rounded-panel p-4"
                >
                  <p className={LABEL}>3 · Next time</p>
                  <Action
                    scenario={s}
                    from={fromValue}
                    active={active}
                    className="text-[22px] leading-7"
                  />
                </div>
              </div>
            )}
          </div>
        );
      })}

      <p aria-live="polite" className="sr-only">
        {spoken}
      </p>
    </div>
  );
}
