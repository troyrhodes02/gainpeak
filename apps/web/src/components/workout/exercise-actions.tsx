import Link from "next/link";
import { useId } from "react";
import {
  ArrowLeftRight,
  ChevronRight,
  CircleMinus,
  CirclePlus,
  Pencil,
} from "lucide-react";
import type {
  WorkoutAction,
  WorkoutActionKey,
} from "@overload/shared/logging/workout-nav";
import { cn } from "@/lib/utils";

const ICONS: Record<WorkoutActionKey, typeof Pencil> = {
  swap: ArrowLeftRight,
  correct: Pencil,
  didntDo: CircleMinus,
  addExercise: CirclePlus,
};

/**
 * The four soft actions under the card (OD-2; design §9.5): icon over a
 * caption on phones, outlined pills from lg. Their order never changes: one
 * that doesn't apply is disabled with its reason (RD-A3-15). Navigation
 * actions are links; Didn't do is a button the card handles.
 */
export function ExerciseActions({
  actions,
  hrefs,
  onDidntDo,
  pending,
}: {
  actions: WorkoutAction[];
  hrefs: Partial<Record<WorkoutActionKey, string>>;
  onDidntDo: () => void;
  pending?: boolean;
}) {
  const base = useId();
  return (
    <div
      data-no-swipe
      role="group"
      aria-label="Exercise actions"
      className="grid grid-cols-4 gap-1 lg:flex lg:flex-wrap lg:gap-2"
    >
      {actions.map((a) => {
        const Icon = ICONS[a.key];
        const body = (
          <>
            <Icon
              aria-hidden
              className={cn(
                "size-5 lg:size-4 lg:text-text-secondary",
                a.enabled && "text-foreground",
              )}
              strokeWidth={1.75}
            />
            <span className="text-[12.5px] leading-4 font-medium lg:text-[14px] lg:text-foreground">
              {a.label}
            </span>
          </>
        );
        const cls = cn(
          // Balanced actions (r3.js 327–328): 52 tall, radius 18, a 12.5
          // label in textSecondary under a text-colored icon; from lg the
          // secondary pill (an inset edgeStrong ring).
          "flex min-h-13 flex-col items-center justify-center gap-[5px] rounded-[18px] px-1 text-text-secondary transition-colors hover:bg-surface-raised active:bg-surface-raised",
          "lg:min-h-11 lg:flex-row lg:gap-2 lg:rounded-full lg:px-3.5 lg:inset-ring lg:inset-ring-edge-strong",
          !a.enabled && "text-text-secondary/60 hover:bg-transparent",
        );
        const reasonId = `${base}-${a.key}`;
        const href = hrefs[a.key];
        if (a.enabled && href) {
          return (
            <Link key={a.key} href={href} className={cls} aria-label={a.spoken}>
              {body}
            </Link>
          );
        }
        const disabled = !a.enabled || (a.key === "didntDo" && pending);
        return (
          <span key={a.key} className="contents">
            {/* aria-disabled, not disabled: the button stays in the tab
                order so a keyboard or screen-reader user can reach its
                reason (RD-A3-15). */}
            <button
              type="button"
              className={cls}
              aria-disabled={disabled || undefined}
              aria-label={a.spoken}
              aria-describedby={a.reason ? reasonId : undefined}
              title={a.reason ?? undefined}
              onClick={!disabled && a.key === "didntDo" ? onDidntDo : undefined}
            >
              {body}
            </button>
            {a.reason ? (
              <span id={reasonId} className="sr-only">
                {a.reason}
              </span>
            ) : null}
          </span>
        );
      })}
    </div>
  );
}

/**
 * Up next (design §9.5): the next exercise with sets still to log, its
 * target and trusted weight, and a chevron. A button: it moves the pager.
 */
export function UpNext({
  name,
  detail,
  onSelect,
}: {
  name: string;
  detail: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      data-no-swipe
      onClick={onSelect}
      aria-label={`Up next: ${name}, ${detail}`}
      className="layered-card flex w-full items-center gap-2.5 rounded-[22px] py-3 pr-3.5 pl-[18px] text-left"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[12.5px] leading-4 font-medium text-text-secondary">
          Up next
        </span>
        <span className="block truncate text-[15.5px] leading-[21px] font-medium">
          {name}
        </span>
      </span>
      <span className="shrink-0 text-right text-[13px] text-text-secondary tabular-nums">
        {detail}
      </span>
      <ChevronRight
        aria-hidden
        className="size-4 shrink-0 text-text-secondary"
      />
    </button>
  );
}

/**
 * The last card's end-of-workout note (OVE-340), where Up next would be: the
 * workout never wraps back to exercise 1. It says what is still to log and
 * leaves finishing to Finish workout, which still asks first.
 */
export function EndOfWorkout({
  title,
  message,
  onGoBack,
}: {
  title: string;
  message: string;
  onGoBack?: () => void;
}) {
  const headingId = useId();
  return (
    <section
      data-no-swipe
      aria-labelledby={headingId}
      data-testid="end-of-workout"
      className="layered-card space-y-3 rounded-card px-4 py-3"
    >
      <div>
        <h3
          id={headingId}
          className="text-[12.5px] leading-4 font-medium text-text-secondary"
        >
          {title}
        </h3>
        <p className="mt-1 text-[15px]">{message}</p>
      </div>
      {onGoBack ? (
        <button
          type="button"
          onClick={onGoBack}
          className="inline-flex min-h-11 items-center gap-1 rounded-full px-3.5 text-[14px] font-medium inset-ring inset-ring-edge-strong hover:bg-surface-raised"
        >
          Go back to an exercise
        </button>
      ) : null}
    </section>
  );
}
