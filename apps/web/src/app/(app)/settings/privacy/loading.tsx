import { Skeleton } from "@/components/ui/skeleton";
import { VisibilitySkeleton } from "@/components/social/visibility-rows";

/**
 * Profile & privacy's skeleton: back link, title and line, the form's first
 * card, Shown to friends in shape (Overload 2.0 C design §6.1), the form's
 * second card.
 */
export default function Loading() {
  return (
    <section
      data-wide-page
      className="mx-auto grid w-full max-w-[720px] gap-5"
      aria-busy="true"
      aria-label="Loading profile and privacy"
    >
      <Skeleton className="h-5 w-20" />
      <Skeleton className="h-[34px] w-56" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-72 w-full rounded-card" />
      <VisibilitySkeleton />
      <Skeleton className="h-48 w-full rounded-card" />
    </section>
  );
}
