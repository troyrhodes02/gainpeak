import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * A 44 px hit area around a smaller control (A1 contract §5 "sm 36 (sm only
 * with a 44 hit area)"; Overload 2.0 A6, RD-A6-25): an invisible pseudo-element
 * 4 px past each edge, so a 36 px button keeps its look and takes a 44 px tap.
 */
const HIT_AREA_44 = "relative after:absolute after:-inset-1 after:content-['']";

/**
 * The Balanced button (GainPeak design.md §3.5): a pill, Geist 600 for the
 * primary label, a solid accent fill for the one primary action (no glow and
 * no inset highlight: OD-15, OVE-347), secondary as 14 px text inside an
 * inset `edgeStrong` ring with no fill, and quiet as 14 px `textSecondary`
 * with no fill. Hover and press deepen a filled button a
 * little (a brightness filter: the white label stays above 4.5:1 in both
 * themes); press also scales by 0.98 within the tap preset, and not at all
 * with reduced motion. Disabled filled and secondary buttons are
 * `surfaceInset` with `textSecondary` (A1-16), never a fade, as on iPhone. Sizes: sm 36 (keep a 44 hit
 * area around it), default 44, lg 48 (the desktop primary), xl 52 (the phone
 * primary). Keyboard focus is the global 2 px outline at a 2 px offset
 * (globals.css), which forced-colors mode keeps (Overload 2.0 A6, RD-A6-19).
 */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-[15px] font-medium transition-[color,background-color,filter,transform] duration-[120ms] ease-out active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 disabled:pointer-events-none disabled:text-text-secondary disabled:brightness-100 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary font-semibold text-primary-foreground hover:brightness-95 active:brightness-90 disabled:bg-surface-inset",
        destructive:
          "bg-destructive font-semibold text-destructive-foreground hover:brightness-95 active:brightness-90 disabled:bg-surface-inset",
        // The everyday bordered button takes the Balanced secondary shape
        // too (GainPeak E3, design.md §3.5, §7 rule 5): no fill, an inset
        // 1 px edgeStrong ring, at its own 15 px.
        outline:
          "text-foreground inset-ring inset-ring-edge-strong hover:bg-surface-raised disabled:bg-surface-inset",
        // Balanced secondary (r3.js 205): no fill, an inset 1 px edgeStrong ring.
        secondary:
          "text-[14px] text-foreground inset-ring inset-ring-edge-strong hover:bg-surface-raised disabled:bg-surface-inset",
        // Balanced quiet (r3.js 203): 14 px in textSecondary, icon included.
        quiet:
          "text-[14px] text-text-secondary hover:bg-surface-raised hover:text-foreground",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-accent-text underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-9 px-3.5 text-sm " + HIT_AREA_44,
        default: "h-11 px-5 py-2",
        lg: "h-12 px-6",
        xl: "h-13 px-7 text-[17px]",
        icon: "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants, HIT_AREA_44 };
