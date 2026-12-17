import type { CSSProperties } from "react";
import { ChevronRight, Sparkles } from "lucide-react";
import { Tag } from "@/components/layered/tag";
import { CallTag } from "@/components/progression/call-tag";
import type {
  DemoScenario,
  ProgressionDemoData,
} from "@/lib/marketing/progression-demo";
import { cn } from "@/lib/utils";
import { ProgressionDemoEnhancer } from "./progression-demo-enhancer";

/**
 * LANDING-02, the landing's progression demonstration in The call (GainPeak
 * 2.0 phase F, F3; design.md §5, spec RD-F-36 to RD-F-38). A server
 * component: every figure and sentence arrives computed by the real engine
 * and the one recommendation builder (`lib/marketing/progression-demo.ts`),
 * at render on the server; this file only lays them out. Sample numbers,
 * labelled as such, never a visitor's data.
 *
 * - The picker is a native radio group styled as the segmented control
 *   (arrow keys, Tab, touch and mouse from the browser). The checked radio's
 *   panel shows through CSS (`:has`, marketing.css), so the demo works with
 *   JavaScript off and before any script loads; without `:has` every
 *   scenario is listed one after another (the static version).
 * - Phones and tablets (below 1024 px): the picker and one result card, with
 *   the logged sets behind "Show the sets". From 1024 px: the three steps
 *   side by side (Logged sets · The call · Next time).
 * - Every session the verdict read is marked, in words for screen readers:
 *   the two the rule read, and on a Progress call the earlier one the e1RM
 *   trend check also read, with a visible sentence.
 * - The only script is `ProgressionDemoEnhancer`: the polite announcement,
 *   the one-time settle after a switch, and "Show the sets" staying open (or
 *   closed) across scenarios. No rolling number (RD-F-37).
 * - Optional: nothing here gates signup.
 */

const LABEL = "text-[12.5px] leading-4 font-medium text-text-secondary";

function stepStyle(i: number): CSSProperties {
  return { "--i": i } as CSSProperties;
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
              const mark = s.readBy === "call" ? r.mark : null;
              return (
                <span
                  key={i}
                  data-demo-mark={mark ?? undefined}
                  style={mark ? stepStyle(k++) : undefined}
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
      className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-[12.5px] leading-4 text-text-secondary"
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
  className,
}: {
  scenario: DemoScenario;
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
      {scenario.recommendation.action}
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

function Panel({
  scenario: s,
  data,
}: {
  scenario: DemoScenario;
  data: ProgressionDemoData;
}) {
  const sets = (
    <>
      <Sessions scenario={s} repMin={data.repMin} repMax={data.repMax} />
      <Legend scenario={s} repMin={data.repMin} repMax={data.repMax} />
    </>
  );
  return (
    <div data-demo-panel={s.id}>
      <p
        data-demo-panel-title
        className="mb-2 text-[15px] leading-5 font-semibold text-foreground"
      >
        {s.label}: {s.hint}
      </p>

      {/* Below 1024 px: one result card; the sets on request. */}
      <div
        data-demo-result
        className="layered-card flex flex-col gap-2 rounded-panel p-4 lg:hidden"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <CallLine scenario={s} />
          <Action scenario={s} className="text-[17px] leading-6" />
        </div>
        <Why scenario={s} />
        <details data-demo-sets className="group mt-1">
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-md text-[14px] font-medium text-accent-text [&::-webkit-details-marker]:hidden">
            <ChevronRight
              aria-hidden
              strokeWidth={2}
              className="size-4 transition-transform group-open:rotate-90 motion-reduce:transition-none"
            />
            Show the sets
          </summary>
          <div className="mt-1">{sets}</div>
        </details>
      </div>

      {/* From 1024 px: Logged sets · The call · Next time. */}
      <div className="grid gap-3 max-lg:hidden lg:grid-cols-[1.25fr_1fr_1fr]">
        <div className="layered-panel rounded-panel p-3.5">
          <p className={cn(LABEL, "mb-2.5 px-1")}>1 · Logged sets</p>
          {sets}
        </div>
        <div
          data-demo-result
          className="layered-card flex flex-col gap-2.5 rounded-panel p-4"
        >
          <p className={LABEL}>2 · The call</p>
          <CallLine scenario={s} />
          <Why scenario={s} />
        </div>
        <div
          data-demo-result
          className="layered-card flex flex-col gap-2.5 rounded-panel p-4"
        >
          <p className={LABEL}>3 · Next time</p>
          <Action scenario={s} className="text-[22px] leading-7" />
        </div>
      </div>
    </div>
  );
}

export function ProgressionDemo({
  data,
  className,
}: {
  data: ProgressionDemoData;
  className?: string;
}) {
  // One radio group per page: the landing draws the demo once.
  const name = "progression-demo";
  return (
    <div data-demo className={cn("flex flex-col gap-4", className)}>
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
        data-demo-picker
        className="grid grid-cols-3 gap-1 rounded-field bg-surface-raised p-1 ring-1 ring-edge ring-inset"
      >
        <legend className="sr-only">Sample history</legend>
        {data.scenarios.map((s, i) => (
          <label
            key={s.id}
            className={cn(
              "flex min-h-11 cursor-pointer flex-col items-center justify-center rounded-md px-2 py-1.5 text-center text-text-secondary transition-colors duration-150 hover:text-foreground motion-reduce:transition-none",
              "has-[:checked]:bg-accent-soft has-[:checked]:text-accent-text",
              "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
            )}
          >
            <input
              type="radio"
              className="sr-only"
              name={name}
              value={s.id}
              data-demo-choice={s.id}
              data-announcement={s.announcement}
              defaultChecked={i === 0}
            />
            <span className="text-[15px] leading-5 font-medium">{s.label}</span>
            <span className="text-[12px] leading-4 max-lg:hidden">
              {s.hint}
            </span>
          </label>
        ))}
      </fieldset>

      {data.scenarios.map((s) => (
        <Panel key={s.id} scenario={s} data={data} />
      ))}

      <ProgressionDemoEnhancer />
    </div>
  );
}
