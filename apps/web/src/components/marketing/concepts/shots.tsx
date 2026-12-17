import { preload } from "react-dom";
import {
  SHOTS,
  type ShotForm,
  type ShotId,
  type ShotSources,
} from "@/lib/marketing/screenshots";
import { cn } from "@/lib/utils";

/**
 * Concept-only screenshot frames (GainPeak 2.0 phase F, F2). The live frames
 * (`components/marketing/screenshot-frame.tsx`) are reused as they are
 * wherever a concept draws the live frame; these are the variants the
 * concepts need that the live file does not offer, built the same way: real
 * captures from the manifest only, one <picture> per frame with a dark
 * <source> and the light <img>, explicit dimensions, and always lazy (a frame
 * hidden at this width then never downloads); the hero's visible frame is
 * preloaded per width and scheme with `preloadShot`, as the live hero does
 * (RD-D-92).
 */

const DARK = "(prefers-color-scheme: dark)";
const LIGHT = "(prefers-color-scheme: light)";

/** Preload one form of a shot, at high priority, for a width query and both schemes. */
export function preloadShot(shot: ShotId, form: ShotForm, width: string) {
  const sources = SHOTS[shot][form];
  if (!sources) return;
  for (const [scheme, image] of [
    [LIGHT, sources.light],
    [DARK, sources.dark],
  ] as const) {
    preload(image.src, {
      as: "image",
      fetchPriority: "high",
      media: `${width} and ${scheme}`,
    });
  }
}

export function ShotPicture({
  sources,
  alt,
  priority,
}: {
  sources: ShotSources;
  alt: string;
  priority?: boolean;
}) {
  const { light, dark } = sources;
  return (
    <picture>
      <source
        media={DARK}
        srcSet={dark.src}
        width={dark.width}
        height={dark.height}
      />
      <img
        src={light.src}
        width={light.width}
        height={light.height}
        alt={alt}
        loading="lazy"
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        className="block h-auto w-full"
        // Element Timing: the capture script reads the hero frame's paint
        // time from this, beside LCP (concepts.md §7).
        {...(priority ? { elementtiming: "lc-hero" } : {})}
      />
    </picture>
  );
}

/**
 * Concept C's phone frame: the 8 px rim is glass (opaque `glassSolid` under
 * Reduce Transparency, without blur support and in forced colours, in
 * concepts.css); the screen itself is never translucent.
 */
export function GlassPhoneShot({
  shot,
  alt,
  priority,
  className,
}: {
  shot: ShotId;
  alt?: string;
  priority?: boolean;
  className?: string;
}) {
  const entry = SHOTS[shot];
  const sources = entry.phone;
  if (!sources) return null;
  return (
    <div
      data-shot={shot}
      data-form="phone"
      className={cn("glass layered-float rounded-[36px] p-2", className)}
    >
      <div className="overflow-hidden rounded-[28px] bg-canvas">
        <ShotPicture
          sources={sources}
          alt={alt ?? entry.alt}
          priority={priority}
        />
      </div>
    </div>
  );
}

/** A desktop capture in the Balanced card frame, or a glass-rimmed one (C). */
export function DesktopShot({
  shot,
  glass = false,
  alt,
  priority,
  className,
}: {
  shot: ShotId;
  glass?: boolean;
  alt?: string;
  priority?: boolean;
  className?: string;
}) {
  const entry = SHOTS[shot];
  const sources = entry.desktop;
  if (!sources) return null;
  return (
    <div
      data-shot={shot}
      data-form="desktop"
      className={cn(
        glass
          ? "glass layered-float rounded-[28px] p-1.5"
          : "layered-card overflow-hidden rounded-card",
        className,
      )}
    >
      <div className={cn(glass && "overflow-hidden rounded-[22px]")}>
        <ShotPicture
          sources={sources}
          alt={alt ?? entry.alt}
          priority={priority}
        />
      </div>
    </div>
  );
}

/** Whether a shot has a capture in this form (so a frame is never empty). */
export function hasShot(shot: ShotId, form: ShotForm): boolean {
  return SHOTS[shot][form] !== null;
}
