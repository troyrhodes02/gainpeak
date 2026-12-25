import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * The top light line (GainPeak design.md §3.4, r3.js line 133): 1 px at the
 * top of a hero, fading out toward both ends. Exactly three things carry it:
 * Today's workout card, the workout's exercise card (both `hero`, inset 28)
 * and the current set (inset 24). Never the Spotlight or any other card.
 */
export function TopLight({ inset = "card" }: { inset?: "card" | "editor" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute top-0 h-px bg-linear-to-r from-transparent via-top-light to-transparent",
        inset === "card" ? "inset-x-7" : "inset-x-6",
      )}
    />
  );
}

/**
 * The Balanced card (GainPeak design.md §3.4): the flat surface (no
 * gradient), an inner top highlight in dark, the 1 px edge ring and the one
 * soft card elevation, at the card radius (24) with 16 px padding. `hero`
 * adds the top light line that marks Today's workout card and the workout's
 * exercise card.
 */
export function LayeredCard({
  className,
  hero = false,
  ...props
}: ComponentProps<"div"> & { hero?: boolean }) {
  return (
    <div
      data-slot="layered-card"
      className={cn(
        "layered-card relative rounded-card p-4 text-card-foreground",
        className,
      )}
      {...props}
    >
      {hero ? <TopLight /> : null}
      {props.children}
    </div>
  );
}

/**
 * The inset panel (design.md §3.4): the raised surface with an inset 1 px
 * edge and no highlight, at the panel radius (16). The recommendation and
 * next time. `current` is the set being entered (design.md §3.6): raised in
 * dark and the plain surface in light, at the editor radius (20), with a 1 px
 * accentEdge ring, a 4 px selectionHalo ring and the top light line. Edges,
 * never light (OD-15).
 */
export function Panel({
  className,
  current = false,
  ...props
}: ComponentProps<"div"> & { current?: boolean }) {
  return (
    <div
      data-slot="panel"
      className={cn(
        current
          ? "current-set relative rounded-editor p-2.5"
          : "layered-panel rounded-panel px-3.5 py-3",
        className,
      )}
      {...props}
    >
      {current ? <TopLight inset="editor" /> : null}
      {props.children}
    </div>
  );
}
