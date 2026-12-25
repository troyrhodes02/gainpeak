import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * The GainPeak lockup (Overload 2.0 phase E1; RD-E-23, design.md §8): the
 * Twin Peak symbol beside "GainPeak" set live in the app's Geist, in the
 * `text` colour. The symbol is `public/brand/gainpeak-mark.svg`, derived from
 * the master by `npm run brand:derive` (its viewBox is the ink box plus a
 * small margin, 834 × 472), and is wide, so it is sized by height.
 *
 * Sizes (design.md §8): `xs` the Today brand row (mark 14 tall); `sm` the
 * sidebar, rail and admin (mark 16, word 17 / 600 / −0.015em, gap 10); `md`
 * the marketing header (mark 18, word 18 / 600); `lg` the auth card (mark
 * 28, word 24 / 600). The mark alone carries `alt="GainPeak"`; beside the
 * word it is decorative.
 */
const SIZES = {
  xs: { mark: 14, word: "text-[17px]" },
  sm: { mark: 16, word: "text-[17px]" },
  md: { mark: 18, word: "text-[18px]" },
  lg: { mark: 28, word: "text-2xl" },
} as const;

/**
 * The mark's width over its height (the SVG's own viewBox). The mark is
 * wide, not square, deliberately: it is the symbol's ink box plus a small
 * margin (RD-E-25). tests/unit/brand-mark-aspect.test.ts reads the files.
 */
export const MARK_ASPECT = 834 / 472;

export function GainPeakLockup({
  size = "sm",
  markOnly = false,
  className,
}: {
  size?: keyof typeof SIZES;
  /** The mark alone (the tablet rail, the Today row), named for assistive tech. */
  markOnly?: boolean;
  className?: string;
}) {
  const { mark, word } = SIZES[size];
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Image
        src="/brand/gainpeak-mark.svg"
        alt={markOnly ? "GainPeak" : ""}
        width={Math.round(mark * MARK_ASPECT)}
        height={mark}
        priority
        unoptimized
        className="shrink-0"
      />
      {markOnly ? null : (
        <span
          className={cn(
            "leading-none font-semibold tracking-[-0.015em] text-foreground",
            word,
          )}
        >
          GainPeak
        </span>
      )}
    </span>
  );
}
