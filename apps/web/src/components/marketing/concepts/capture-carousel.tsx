"use client";

import { useRef, useSyncExternalStore, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const noop = () => () => {};

/**
 * Concept C's minimal carousel (GainPeak 2.0 phase F, F2): a native
 * horizontal scroller with snap points (swipe, trackpad and the keyboard's
 * arrow keys once focused), labelled as a region. With JavaScript, two glass
 * capsule buttons page it by one slide; without, they are not drawn and the
 * scroller still works. No blur or perspective on the slides; smooth
 * scrolling only without Reduce Motion (concepts.css).
 */
export function CaptureCarousel({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // True after hydration, false on the server: no setState in an effect.
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

  function page(dir: -1 | 1) {
    const el = ref.current;
    if (!el) return;
    const slide = el.firstElementChild as HTMLElement | null;
    const by = slide
      ? slide.getBoundingClientRect().width + 16
      : el.clientWidth;
    el.scrollBy({ left: dir * by });
  }

  return (
    <div className={cn("relative", className)}>
      <div
        ref={ref}
        role="region"
        aria-label={label}
        tabIndex={0}
        className="lc-carousel flex gap-4 overflow-x-auto px-4 pb-2 md:px-6 lg:px-8"
      >
        {children}
      </div>
      {hydrated ? (
        <div className="glass layered-float absolute right-4 -bottom-6 flex items-center gap-1 rounded-full p-1 md:right-6 lg:right-8">
          <button
            type="button"
            onClick={() => page(-1)}
            aria-label="Previous screen"
            className="inline-flex size-11 items-center justify-center rounded-full text-foreground hover:bg-surface-raised"
          >
            <ChevronLeft aria-hidden strokeWidth={2} className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => page(1)}
            aria-label="Next screen"
            className="inline-flex size-11 items-center justify-center rounded-full text-foreground hover:bg-surface-raised"
          >
            <ChevronRight aria-hidden strokeWidth={2} className="size-5" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
