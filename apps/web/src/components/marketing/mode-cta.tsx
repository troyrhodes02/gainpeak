import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getMarketingContext } from "@/lib/marketing/context";
import { resolveCta, TRIAL_NOTE, type ResolvedCta } from "@/lib/marketing/cta";
import { cn } from "@/lib/utils";

/**
 * The server-resolved call to action (design doc §6.9; spec §6; Overload 2.0
 * D §8.5). Every public button comes from resolveCta over the request's real
 * signup mode, billing switch, and session — never a hard-coded launch state.
 * The parts stream behind button-sized skeletons so nothing shifts while the
 * server decides.
 *
 * Each placement is wrapped in `data-visual-mask`: its words depend on the
 * deployment's signup mode and billing state, so the public-page baselines
 * mask it and the unit tests cover the states (RD-D-37).
 */

export type CtaPlacement =
  "hero" | "header" | "header-compact" | "free-card" | "pro-card";

/**
 * The phone header's short labels (RD-D-67), keyed by resolveCta's label, so
 * both actions fit beside the lockup at 390 px. Everything else keeps
 * resolveCta's words; the hrefs are always resolveCta's.
 */
export const COMPACT_LABELS: Readonly<Record<string, string>> = {
  "Create an account": "Create account",
  "Join with an invite code": "Join",
};

export function compactLabel(label: string): string {
  return COMPACT_LABELS[label] ?? label;
}

async function resolved(): Promise<ResolvedCta> {
  return resolveCta(await getMarketingContext());
}

async function ModeCtaInner({
  placement,
  align,
  onPhoto,
}: {
  placement: CtaPlacement;
  align: "start" | "center";
  onPhoto: boolean;
}) {
  const cta = await resolved();

  if (placement === "header") {
    return (
      <>
        {cta.secondary ? (
          <Button asChild variant="quiet" size="sm">
            <Link href={cta.secondary.href}>{cta.secondary.label}</Link>
          </Button>
        ) : null}
        <Button asChild size="sm">
          <Link href={cta.primary.href}>{cta.primary.label}</Link>
        </Button>
      </>
    );
  }

  if (placement === "header-compact") {
    // Below md (RD-D-9, RD-D-67): no menu button. "Sign in" as a text button
    // with a 44 px target, then the primary action as a small primary button.
    // Closed mode's primary is Sign in itself; signed in shows Open Overload.
    return (
      <>
        {cta.secondary ? (
          <Button
            asChild
            variant="link"
            className="h-11 px-2 text-[15px] font-medium"
          >
            <Link href={cta.secondary.href}>
              {compactLabel(cta.secondary.label)}
            </Link>
          </Button>
        ) : null}
        <Button asChild size="sm">
          <Link href={cta.primary.href}>{compactLabel(cta.primary.label)}</Link>
        </Button>
      </>
    );
  }

  if (placement === "pro-card") {
    // Billing off: no Pro action at all — the card's "Not on sale yet" note
    // carries the availability (RD-5).
    return cta.pro ? (
      <Button asChild className="h-11 w-full sm:w-auto">
        <Link href={cta.pro.href}>{cta.pro.label}</Link>
      </Button>
    ) : null;
  }

  if (placement === "free-card") {
    return (
      <div className="space-y-3">
        <Button asChild className="h-11 px-5">
          <Link href={cta.primary.href}>{cta.primary.label}</Link>
        </Button>
        {/* On /pricing the trial has its own explanation above the plans, so
            the Free card shows only the invite or closed notes (OVE-118). */}
        {cta.note && cta.note !== TRIAL_NOTE ? (
          <Note cta={cta} align="start" />
        ) : null}
      </div>
    );
  }

  // The landing (hero and the closing card): the primary action, "Sign in"
  // beside it when it isn't already the primary, and the state's note under
  // them (design §5.1, §5.11). Primary 52 tall on phones, 48 on desktop.
  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        align === "center" ? "items-center text-center" : "items-start",
      )}
    >
      <div
        className={cn(
          "flex w-full flex-wrap gap-3 sm:w-auto",
          align === "center" && "justify-center",
        )}
      >
        <Button asChild size="xl" className="w-full sm:w-auto md:h-12">
          <Link href={cta.primary.href}>{cta.primary.label}</Link>
        </Button>
        {cta.secondary ? (
          <Button
            asChild
            variant="secondary"
            size="xl"
            className={cn(
              "w-full sm:w-auto md:h-12",
              // Over a photo band (E7): the secondary's no-fill shape takes the
              // opaque glassSolid fill (preview.tsx §6), so the photo never
              // shows through its label. Solid already: no blur, nothing for
              // Reduce Transparency to remove.
              onPhoto && "bg-glass-solid",
            )}
          >
            <Link href={cta.secondary.href}>{cta.secondary.label}</Link>
          </Button>
        ) : null}
      </div>
      {cta.note ? <Note cta={cta} align={align} /> : null}
    </div>
  );
}

function Note({ cta, align }: { cta: ResolvedCta; align: "start" | "center" }) {
  return (
    <p
      className={cn(
        "text-sm leading-5 text-text-secondary",
        align === "center" && "max-w-md",
      )}
    >
      {cta.note}
      {cta.closed ? (
        <>
          {" "}
          <Link
            href="/help#contact"
            className="text-accent-text underline-offset-4 hover:underline"
          >
            Contact support
          </Link>
        </>
      ) : null}
    </p>
  );
}

function CtaSkeleton({ placement }: { placement: CtaPlacement }) {
  if (placement === "header" || placement === "header-compact")
    return <Skeleton className="h-9 w-28" />;
  if (placement === "pro-card")
    return <Skeleton className="h-11 w-full sm:w-56" />;
  return (
    <div className="space-y-3" aria-hidden>
      <Skeleton className="h-11 w-full sm:w-48" />
      <Skeleton className="h-4 w-56" />
    </div>
  );
}

const WRAP: Record<CtaPlacement, string | undefined> = {
  header: "flex items-center gap-2",
  "header-compact": "flex items-center gap-1",
  hero: undefined,
  "free-card": undefined,
  "pro-card": undefined,
};

export function ModeCta({
  placement,
  align = "start",
  onPhoto = false,
}: {
  placement: CtaPlacement;
  /** The landing's closing card centers its actions. */
  align?: "start" | "center";
  /** Over a landing photo band (E7): the secondary action takes the glassSolid fill. */
  onPhoto?: boolean;
}) {
  return (
    <div data-visual-mask className={WRAP[placement]}>
      <Suspense fallback={<CtaSkeleton placement={placement} />}>
        <ModeCtaInner placement={placement} align={align} onPhoto={onPhoto} />
      </Suspense>
    </div>
  );
}
