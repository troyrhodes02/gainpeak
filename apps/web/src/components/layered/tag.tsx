import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type TagTone =
  "progress" | "deload" | "record" | "accent" | "attention" | "neutral";

const TONES: Record<TagTone, string> = {
  progress: "h-[26px] bg-progress-fill pr-2.5 pl-2 text-progress-text",
  // The faint amber edge (r3.js line 179) is an edge, not light (OD-15).
  deload:
    "bg-deload-fill text-deload-text inset-ring inset-ring-deload-segment/30",
  record: "bg-record-fill text-record-text",
  accent: "bg-accent-soft text-accent-text",
  attention: "border border-attention text-attention",
  neutral: "bg-surface-raised text-text-secondary",
};

/**
 * A Balanced tag (GainPeak design.md §3.8): a pill, 13 px semibold, from the
 * status pairs, 24 tall (the progress tag 26, r3.js line 150; the deload tag
 * keeps a faint amber inset ring, line 179). Always words, never color alone.
 * A plain hold has no tag.
 */
export function Tag({
  tone = "neutral",
  icon,
  children,
  className,
}: {
  tone?: TagTone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-[13px] font-semibold whitespace-nowrap [&_svg]:size-3.5",
        TONES[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}
