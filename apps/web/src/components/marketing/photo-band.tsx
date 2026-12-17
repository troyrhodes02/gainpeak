import type { ReactNode } from "react";
import {
  PHOTO_BANDS,
  PHOTO_SCRIM,
  scrimGradient,
  type PhotoSlot,
} from "@/lib/marketing/photo-bands";
import { cn } from "@/lib/utils";

/**
 * A full-bleed landing band over a photograph (GainPeak 2.0 E7; spec
 * RD-E-30, RD-E-31; design.md §9). A server component.
 *
 * - Dark in both themes: the section takes the `dark` token scope, so its
 *   canvas, text and buttons are the dark ones over any page appearance.
 * - The image is decorative: `alt=""` inside an `aria-hidden` layer, so it
 *   adds nothing to the reading order. One <picture>: the wide frame from
 *   768 px, the tall 2:3 crop under it, each with its own dimensions, lazy
 *   (every band is below the fold) and filling a box its content sizes, so
 *   nothing shifts when it arrives.
 * - The scrims are CSS gradients of the `canvas` token (lib/marketing/
 *   photo-bands.ts, measured by tests/unit/landing-photo-contrast.test.ts):
 *   the text-safe area is the left 55% from 768 px and the part above the
 *   reserved photo zone on phones. No backdrop blur.
 * - Increase Contrast and Reduce Transparency add a further flat canvas
 *   layer (`photo-band-boost`); forced colors drop the photo and its scrims,
 *   leaving the system's colours.
 */

const CONTAINER = "mx-auto w-full max-w-300 px-4 md:px-6 lg:px-8";

const TALL_SCRIM = scrimGradient("to bottom", PHOTO_SCRIM.tall);
const WIDE_SCRIM = [
  scrimGradient("to right", PHOTO_SCRIM.wideSide),
  scrimGradient("to top", PHOTO_SCRIM.wideBottom),
].join(", ");

export function PhotoBand({
  slot,
  labelledBy,
  children,
  className,
  photoClassName,
  contentClassName,
}: {
  slot: PhotoSlot;
  /** The id of the band's h2. */
  labelledBy: string;
  children: ReactNode;
  /** The landing's sheet shape (curved top, overlap, stacking; F3). */
  className?: string;
  /** The photograph's own motion hook (the landing's scroll ease; F3). */
  photoClassName?: string;
  /** Extra room for the next sheet's overlap (F3). */
  contentClassName?: string;
}) {
  const band = PHOTO_BANDS[slot];
  return (
    <section
      aria-labelledby={labelledBy}
      data-band={slot}
      className={cn(
        "dark relative isolate overflow-hidden bg-canvas text-foreground",
        className,
      )}
    >
      <div aria-hidden className="absolute inset-0 -z-10 forced-colors:hidden">
        <picture>
          <source
            media="(min-width: 768px)"
            srcSet={band.wide.src}
            width={band.wide.width}
            height={band.wide.height}
          />
          <img
            src={band.tall.src}
            width={band.tall.width}
            height={band.tall.height}
            alt=""
            loading="lazy"
            decoding="async"
            className={cn(
              "absolute inset-0 size-full object-cover",
              band.positionClass,
              photoClassName,
            )}
          />
        </picture>
        <div
          className="absolute inset-0 md:hidden"
          style={{ backgroundImage: TALL_SCRIM }}
        />
        <div
          className="absolute inset-0 max-md:hidden"
          style={{ backgroundImage: WIDE_SCRIM }}
        />
        <div className="photo-band-boost absolute inset-0" />
      </div>
      {/* Phones: the bottom 80vw (PHONE_PHOTO_ZONE_VW) is the photo's zone.
          768 px and up: the text column stays inside the left 55%. */}
      <div
        className={cn(
          CONTAINER,
          "flex flex-col pt-16 pb-[80vw] md:min-h-140 md:justify-center md:py-24 lg:min-h-160",
          contentClassName,
        )}
      >
        <div className="w-full max-w-130 md:max-w-[min(55%,32.5rem)]">
          {children}
        </div>
      </div>
    </section>
  );
}
