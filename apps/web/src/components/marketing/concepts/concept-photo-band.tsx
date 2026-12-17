import type { ReactNode } from "react";
import {
  PHOTO_BANDS,
  PHOTO_SCRIM,
  scrimGradient,
  type PhotoSlot,
} from "@/lib/marketing/photo-bands";
import { cn } from "@/lib/utils";

/**
 * The landing photo band for the concepts (GainPeak 2.0 phase F, F2): the
 * live `PhotoBand` (E7; RD-E-30, RD-E-31) with the concepts' hooks. Same
 * images, same `<picture>` (wide from 768 px, the tall crop below, lazy,
 * pre-sized), the same measured scrims (`PHOTO_SCRIM`, so
 * landing-photo-contrast.test.ts still describes it), the same forced-dark
 * scope, `photo-band-boost` and forced-colors fallback. Added:
 *
 * - `className` on the section (A's curved sheet edges, C's overlaps);
 * - `photoClassName` on the photograph (A's scroll-linked ease, `lc-band-photo`);
 * - `contentClassName` on the content box (extra room under the text where a
 *   capture overlaps the band's edge).
 */

const CONTAINER = "mx-auto w-full max-w-300 px-4 md:px-6 lg:px-8";

const TALL_SCRIM = scrimGradient("to bottom", PHOTO_SCRIM.tall);
const WIDE_SCRIM = [
  scrimGradient("to right", PHOTO_SCRIM.wideSide),
  scrimGradient("to top", PHOTO_SCRIM.wideBottom),
].join(", ");

export function ConceptPhotoBand({
  slot,
  labelledBy,
  children,
  className,
  photoClassName,
  contentClassName,
}: {
  slot: PhotoSlot;
  labelledBy: string;
  children: ReactNode;
  className?: string;
  photoClassName?: string;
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
