"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { reorderPositionLabel } from "@overload/shared/plan/order";
import { moveSessionExerciseAction } from "@/app/(app)/plan/actions";
import { Button } from "@/components/ui/button";
import { PlannedExerciseDialog } from "@/components/plan/planned-exercise-dialog";
import {
  PlannedExerciseRowContent,
  plannedRowClass,
} from "@/components/plan/planned-exercise-row";
import type { PlannedExerciseDto } from "@/lib/plan/queries";
import { cn } from "@/lib/utils";

/**
 * The session's planned exercises in the lifter's order. Tap a row to edit
 * its sets and rep range (or replace / remove it). Reorder mode swaps rows
 * with explicit up/down buttons — no drag (spec D52). A slot linked from the
 * readiness checklist (#slot-<id>) is scrolled into view and ringed.
 *
 * Reorder feedback (Overload 2.0 phase F4, RD-F-21..RD-F-24): once a move is
 * confirmed and the refreshed list is shown, a polite status line says
 * "<Exercise>, position n of m" (the iPhone's words, from the shared
 * `reorderPositionLabel`), read from the refreshed order. Focus stays on the
 * pressed arrow; when that arrow is now disabled (the row reached the top or
 * the bottom), it moves to the row's other arrow, never to the page — unless
 * the lifter has moved focus elsewhere meanwhile. A refused move keeps the
 * error toast and says nothing in the status line; a request that never
 * answers (offline) is treated the same way. The status line is always
 * mounted and is cleared when Reorder opens or closes.
 */

/** The toast for a move whose request failed outright (the action's words). */
const REORDER_FAILED = "Couldn't reorder. Nothing changed.";
export function PlannedExerciseList({
  mesocycleId,
  sessionId,
  sessionName,
  dayLine,
  exercises,
}: {
  mesocycleId: string;
  sessionId: string;
  sessionName: string;
  /** "Monday · 4 exercises", shown beside the Reorder toggle. */
  dayLine: string;
  exercises: PlannedExerciseDto[];
}) {
  const [reorder, setReorder] = useState(false);
  const [editing, setEditing] = useState<PlannedExerciseDto | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  // The status line's words after a confirmed move (empty otherwise).
  const [announcement, setAnnouncement] = useState("");
  // The arrow that moved a row, settled once the list is refreshed: `from`
  // is the row's index before the move, `ok` null until the action answers.
  const lastMove = useRef<{
    id: string;
    direction: "up" | "down";
    from: number;
    ok: boolean | null;
  } | null>(null);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const id = window.location.hash.replace(/^#slot-/, "");
    if (!id || id === window.location.hash) return;
    const el = document.getElementById(`slot-${id}`);
    if (!el) return;
    el.scrollIntoView({ block: "center" });
    // A one-off visual cue for an element that exists only after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHighlight(id);
    const t = setTimeout(() => setHighlight(null), 2000);
    return () => clearTimeout(t);
  }, []);

  // After the move settles (the transition is over, so the refreshed list
  // is what's shown): speak the confirmed position and put focus back.
  useEffect(() => {
    const done = lastMove.current;
    if (isPending || !done || done.ok === null) return;
    const i = exercises.findIndex((x) => x.id === done.id);
    // A confirmed move whose refreshed list hasn't been shown yet: wait for
    // it, so the words and the arrows' states are the server's new order.
    if (done.ok && i === done.from) return;
    lastMove.current = null;
    if (done.ok) {
      if (i >= 0) {
        setAnnouncement(
          reorderPositionLabel(
            exercises[i].exerciseName,
            i + 1,
            exercises.length,
          ),
        );
      }
    }
    // Put focus back only if it is still with the list (or was dropped to
    // the page when the arrows were disabled): never pull a lifter back
    // who moved on while the move was saving.
    const active = document.activeElement;
    const list = listRef.current;
    if (active && active !== document.body && !list?.contains(active)) return;
    const button = (dir: "up" | "down") =>
      document.querySelector<HTMLButtonElement>(
        `[data-move="${done.id}-${dir}"]`,
      );
    const same = button(done.direction);
    const other = button(done.direction === "up" ? "down" : "up");
    const target =
      same && !same.disabled ? same : other && !other.disabled ? other : same;
    target?.focus();
  }, [isPending, exercises]);

  function move(e: PlannedExerciseDto, direction: "up" | "down") {
    // Cleared first, so the same words after the next move are spoken again.
    setAnnouncement("");
    const from = exercises.findIndex((x) => x.id === e.id);
    const pending = { id: e.id, direction, from, ok: null as boolean | null };
    lastMove.current = pending;
    startTransition(async () => {
      let ok = false;
      try {
        const result = await moveSessionExerciseAction({
          sessionExerciseId: e.id,
          direction,
        });
        ok = result.ok;
        if (!result.ok) {
          toast.error(result.error.message, { duration: Infinity });
        }
      } catch {
        // The request itself failed (offline, server down): nothing moved.
        toast.error(REORDER_FAILED, { duration: Infinity });
      }
      // Settled by the effect once the transition is over: a failure
      // announces nothing and puts focus back on the pressed arrow.
      if (lastMove.current === pending) pending.ok = ok;
    });
  }

  function toggleReorder() {
    lastMove.current = null;
    setAnnouncement("");
    setReorder((r) => !r);
  }

  return (
    <div className="space-y-4">
      <div className="flex min-h-9 items-center justify-between gap-3">
        <p className="text-sm text-text-secondary tabular-nums">{dayLine}</p>
        {exercises.length > 1 && (
          <Button variant="outline" size="sm" onClick={toggleReorder}>
            {reorder ? "Done" : "Reorder"}
          </Button>
        )}
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <ol
        ref={listRef}
        className="layered-card divide-y divide-edge overflow-hidden rounded-card"
      >
        {exercises.map((e, i) =>
          reorder ? (
            <li
              key={e.id}
              className="flex min-h-14 items-center gap-2 pr-1 pl-4"
            >
              <span className="w-5 text-xs text-text-secondary tabular-nums">
                {i + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">
                {e.exerciseName}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="size-11"
                data-move={`${e.id}-up`}
                disabled={i === 0 || isPending}
                aria-label={`Move ${e.exerciseName} up`}
                onClick={() => move(e, "up")}
              >
                <ArrowUp className="size-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-11"
                data-move={`${e.id}-down`}
                disabled={i === exercises.length - 1 || isPending}
                aria-label={`Move ${e.exerciseName} down`}
                onClick={() => move(e, "down")}
              >
                <ArrowDown className="size-5" />
              </Button>
            </li>
          ) : (
            <li
              key={e.id}
              id={`slot-${e.id}`}
              className={cn(
                plannedRowClass(e),
                highlight === e.id && "ring-2 ring-ring",
              )}
            >
              <button
                type="button"
                onClick={() => setEditing(e)}
                className="flex min-h-16 w-full items-center gap-3 px-3 py-2 text-left focus-visible:-outline-offset-2"
                aria-label={`Edit ${e.exerciseName}`}
              >
                <PlannedExerciseRowContent e={e} />
                <ChevronRight
                  aria-hidden
                  className="size-4 shrink-0 text-text-secondary"
                />
              </button>
            </li>
          ),
        )}
      </ol>

      {editing && (
        <PlannedExerciseDialog
          key={editing.id}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          exercise={{
            name: editing.exerciseName,
            primaryMuscleLabel: editing.primaryMuscleLabel,
            equipmentLabel: editing.equipmentLabel,
            isArchived: editing.isArchived,
          }}
          mode={{
            kind: "edit",
            sessionExerciseId: editing.id,
            sessionName,
            replaceHref: `/plan/${mesocycleId}/sessions/${sessionId}/add?replace=${editing.id}`,
            plannedSets: editing.plannedSets,
            targetRepMin: editing.targetRepMin,
            targetRepMax: editing.targetRepMax,
          }}
        />
      )}
    </div>
  );
}
