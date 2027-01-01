import Link from "next/link";
import { SAFETY_LEARN_MORE, SAFETY_LINE } from "@overload/shared/legal/safety";

/** The help article the safety line opens (design §8). */
export const SAFETY_ARTICLE_ID = "how-calls-work";

/**
 * The training-safety line (Launch readiness GAIN-379; design §8): one quiet
 * line beside a call, never on set rows, during set entry, or as a banner.
 * "Learn more" opens the how-calls-work article: in the help sheet when the
 * caller passes `onLearnMore`, otherwise as a link to the Help page.
 */
export function SafetyNote({
  onLearnMore,
  className,
}: {
  onLearnMore?: () => void;
  className?: string;
}) {
  const more =
    "font-medium text-foreground underline underline-offset-4 hover:text-accent-text";
  return (
    <p
      className={className ?? "text-[13px] leading-[18px] text-text-secondary"}
      data-safety-note=""
    >
      {SAFETY_LINE}{" "}
      {onLearnMore ? (
        <button type="button" onClick={onLearnMore} className={more}>
          {SAFETY_LEARN_MORE}
        </button>
      ) : (
        <Link href={`/you/help/${SAFETY_ARTICLE_ID}`} className={more}>
          {SAFETY_LEARN_MORE}
        </Link>
      )}
    </p>
  );
}
