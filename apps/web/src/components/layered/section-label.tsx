import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * A Balanced section header (GainPeak design.md §3.2, r3.js lines 232–233
 * and 235): no longer an uppercase label.
 *
 * - `title` (the default for a heading): the `sectionTitle` role, 17 px at
 *   500, −0.01em, sentence case, in the text color ("Goals", "Recent"), with
 *   an optional trailing 14 px link in `accentText`.
 * - `label`: the in-card label, 12.5 px at 500 in `textSecondary`, sentence
 *   case ("Up next", "This workout"). The default for `as="p"`, where a
 *   heading follows the label (the landing's sections).
 */
export function SectionLabel({
  children,
  action,
  as: Tag = "h2",
  variant,
}: {
  children: string;
  action?: { label: string; href: string };
  /** "p" where a heading follows the label (the landing's sections). */
  as?: "h2" | "h3" | "p";
  variant?: "title" | "label";
}) {
  const look = variant ?? (Tag === "p" ? "label" : "title");
  return (
    <div className="flex min-h-6 items-baseline justify-between gap-3">
      <Tag
        className={cn(
          look === "title"
            ? "text-[17px] leading-[22px] font-medium tracking-[-0.01em] text-foreground"
            : "text-[12.5px] leading-4 font-medium text-text-secondary",
        )}
      >
        {children}
      </Tag>
      {action ? (
        <Link
          href={action.href}
          className="text-[14px] font-medium text-accent-text hover:underline"
        >
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}
