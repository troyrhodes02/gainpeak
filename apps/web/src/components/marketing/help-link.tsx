import Link from "next/link";
import { ChevronRight, CircleQuestionMark } from "lucide-react";
import { helpArticle } from "@overload/shared/help/catalog";
import type { LandingHelpArticleId } from "@/lib/marketing/copy";

/**
 * A landing section's Help link (Overload 2.0 D, design §5; spec §8.4,
 * RD-D-66): the `help` icon, the design's short label, and a chevron, to the
 * public article at `/help/<id>`. The id is typed, so a misspelling fails the
 * typecheck; an id the web catalogue no longer holds throws at render, and the
 * unit test catches it first. The label says what it opens, never "Learn more".
 */
export function HelpLink({
  article,
  label,
}: {
  article: LandingHelpArticleId;
  label: string;
}) {
  const found = helpArticle(article, "web");
  if (!found) {
    throw new Error(
      `The landing links a Help article that isn't on the web: ${article}`,
    );
  }
  return (
    <Link
      href={`/help/${found.id}`}
      className="inline-flex min-h-11 items-center gap-2 self-start rounded-md text-[15px] leading-[21px] font-medium text-accent-text underline-offset-4 hover:underline"
    >
      <CircleQuestionMark
        aria-hidden
        strokeWidth={1.75}
        className="size-5 shrink-0"
      />
      {label}
      <ChevronRight aria-hidden strokeWidth={2} className="size-4 shrink-0" />
    </Link>
  );
}
