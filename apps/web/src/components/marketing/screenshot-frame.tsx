import { preload } from "react-dom";
import {
  SHOTS,
  type ShotForm,
  type ShotId,
  type ShotSources,
} from "@/lib/marketing/screenshots";
import { cn } from "@/lib/utils";

/**
 * One product screenshot in a token frame (Overload 2.0 D, design §4; spec
 * §9.5). Real captures of the demo account only. A form that hasn't been
 * captured renders the shipped labelled pending frame at the capture's size,
 * so nothing moves when PR 3 fills it, and never a drawing.
 *
 * - Phone: radius 36 with an 8 px `surfaceRaised` rim (a token frame, not a
 *   drawn device).
 * - Desktop: the radius-20 Layered card.
 *
 * ONE <picture> per frame: a dark <source> and the light <img>, each with its
 * own dimensions, so one file per visible frame downloads and the box is
 * reserved before it arrives. Public pages follow the system appearance, which is what the
 * media query reads. Card elevation only: no tilt, no glare, no glow.
 */

const DARK = "(prefers-color-scheme: dark)";
const LIGHT = "(prefers-color-scheme: light)";

function Picture({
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
      {/* Static, pre-sized captures: a plain img with explicit dimensions —
          no image service is needed for a handful of files. Always lazy: a
          frame hidden at this width (display: none) then never downloads,
          and the hero's visible frame is preloaded per width and scheme
          (ScreenshotPair, RD-D-92). */}
      <img
        src={light.src}
        width={light.width}
        height={light.height}
        alt={alt}
        loading="lazy"
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        className="block h-auto w-full"
      />
    </picture>
  );
}

/**
 * The shipped pending frame's words and label, at the form's size. Under a
 * pair's phone frame (`underlay`), the words sit in the left part of the
 * desktop frame that stays visible (RD-D-91).
 */
function Pending({ form, underlay }: { form: ShotForm; underlay?: boolean }) {
  return (
    <div
      role="img"
      aria-label="Screenshot not yet captured"
      className={cn(
        "flex items-center justify-center p-6 text-center text-sm text-text-secondary",
        form === "phone" ? "aspect-[390/844]" : "aspect-[1440/900]",
        underlay && "pr-[40%]",
      )}
    >
      Screenshot coming — captured from demo data before launch.
    </div>
  );
}

export function ScreenshotFrame({
  shot,
  form,
  alt,
  priority,
  underlay,
  className,
}: {
  shot: ShotId;
  form: ShotForm;
  /** Replaces the manifest's alt (the second image of a pair). */
  alt?: string;
  /** Fetched at high priority (the hero's largest visible frame). */
  priority?: boolean;
  /** A desktop frame partly covered by a pair's phone frame. */
  underlay?: boolean;
  className?: string;
}) {
  const entry = SHOTS[shot];
  const sources = entry[form];
  const content = sources ? (
    <Picture sources={sources} alt={alt ?? entry.alt} priority={priority} />
  ) : (
    <Pending form={form} underlay={underlay} />
  );

  if (form === "phone") {
    return (
      <div
        data-shot={shot}
        data-form={form}
        className={cn(
          "rounded-[36px] bg-surface-raised p-2 shadow-card ring-1 ring-card-ring",
          className,
        )}
      >
        <div className="overflow-hidden rounded-[28px] bg-canvas">
          {content}
        </div>
      </div>
    );
  }
  return (
    <div
      data-shot={shot}
      data-form={form}
      className={cn("layered-card overflow-hidden rounded-card", className)}
    >
      {content}
    </div>
  );
}

const PAIR_BREAKPOINT = {
  // Tailwind needs whole class names, so each breakpoint spells them out.
  md: { single: "md:hidden", pair: "hidden md:block", minWidth: 768 },
  lg: { single: "lg:hidden", pair: "hidden lg:block", minWidth: 1024 },
} as const;

/**
 * Preloads the frame a visitor sees first, at high priority, for exactly the
 * width and scheme it shows at (RD-D-92): the phone capture below `from`, the
 * desktop capture from it. Every <img> stays lazy, so the form CSS hides never
 * downloads; the preload makes the visible one start at once.
 */
function preloadVisible(shot: ShotId, form: ShotForm, width: string) {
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

/**
 * A desktop capture with a phone capture over its lower right corner (design
 * §5.1, §5.4, §10). Below `from`, only the phone capture shows, centered and
 * at most 300 px wide. Each image is described on its own (design §12): when
 * both forms show the same screen, the phone image says so. With `priority`
 * (the hero), the visible frame is preloaded per width: the phone below
 * `from`, the desktop from it.
 */
export function ScreenshotPair({
  desktop,
  phone,
  from,
  priority,
}: {
  desktop: ShotId;
  phone: ShotId;
  from: keyof typeof PAIR_BREAKPOINT;
  priority?: boolean;
}) {
  const bp = PAIR_BREAKPOINT[from];
  if (priority) {
    preloadVisible(phone, "phone", `(max-width: ${bp.minWidth - 1}px)`);
    preloadVisible(desktop, "desktop", `(min-width: ${bp.minWidth}px)`);
  }
  const phoneAlt =
    desktop === phone
      ? `${SHOTS[phone].alt} The same screen at phone width.`
      : undefined;
  return (
    <div className="w-full">
      <div className={cn("mx-auto w-full max-w-75", bp.single)}>
        <ScreenshotFrame shot={phone} form="phone" priority={priority} />
      </div>
      <div className={cn("relative w-full pb-18 lg:pb-14", bp.pair)}>
        <div className="w-full lg:w-[92%]">
          <ScreenshotFrame
            shot={desktop}
            form="desktop"
            priority={priority}
            underlay
          />
        </div>
        <div className="absolute right-0 bottom-0 w-[36%]">
          <ScreenshotFrame shot={phone} form="phone" alt={phoneAlt} />
        </div>
      </div>
    </div>
  );
}

/** A frame that is the desktop capture at `from` and up, and the phone capture below it. */
export function ScreenshotSwitch({
  shot,
  from,
}: {
  shot: ShotId;
  from: keyof typeof PAIR_BREAKPOINT;
}) {
  const bp = PAIR_BREAKPOINT[from];
  return (
    <div className="w-full">
      <div className={cn("mx-auto w-full max-w-75", bp.single)}>
        <ScreenshotFrame shot={shot} form="phone" />
      </div>
      <div className={cn("w-full", bp.pair)}>
        <ScreenshotFrame shot={shot} form="desktop" />
      </div>
    </div>
  );
}

/** A single phone capture, at most 300 px wide (design §10). */
export function PhoneShot({ shot }: { shot: ShotId }) {
  return (
    <div className="mx-auto w-full max-w-75">
      <ScreenshotFrame shot={shot} form="phone" />
    </div>
  );
}
