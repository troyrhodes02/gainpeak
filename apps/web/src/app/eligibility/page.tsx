import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { requireAccountForEligibility } from "@/lib/data/account";
import { signOutAction } from "@/app/login/actions";
import { EligibilityForm } from "./eligibility-form";

export const metadata: Metadata = {
  title: "Before you continue — GainPeak",
};

// Reads the auth session and the account's state at request time.
export const instant = false;

/**
 * The gate for an existing account (Launch readiness design §4; GAIN-376).
 * requireAccount() sends an incomplete account here while enforcement is on;
 * an account can also finish here at any time. Nothing else of the app is
 * reachable from it except help, the account's data rights and sign-out.
 * Finishing here finishes on the iPhone too: the state is the account's.
 */
export default async function EligibilityPage() {
  const { account, eligibility } = await requireAccountForEligibility();
  if (eligibility.state === "under_13") redirect("/eligibility/unavailable");
  if (eligibility.state === "complete") redirect("/");
  const askAge = eligibility.needs.includes("age");
  const askGuardian = eligibility.needs.includes("guardian");
  const termsOnly = !askAge && !askGuardian;

  return (
    <AuthCard>
      <div className="space-y-2">
        <h1 className="text-[23px] leading-7 font-medium tracking-[-0.022em]">
          {termsOnly ? "We've updated our Terms" : "Before you continue"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {termsOnly
            ? "Read what changed and agree to continue."
            : "GainPeak asks everyone to confirm their age and agree to its Terms of Service."}
        </p>
      </div>
      <EligibilityForm
        askAge={askAge}
        askGuardian={askGuardian}
        termsVersion={eligibility.termsVersion}
        privacyVersion={eligibility.privacyVersion}
        timeZone={account.timeZone}
      />
      <nav
        aria-label="Other options"
        className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-muted-foreground"
      >
        <Link href="/help" className="underline">
          Help
        </Link>
        <a href="/settings/export" download className="underline">
          Download your data
        </a>
        <Link href="/eligibility/delete-account" className="underline">
          Delete account
        </Link>
        <form action={signOutAction}>
          <button type="submit" className="underline">
            Sign out
          </button>
        </form>
      </nav>
    </AuthCard>
  );
}
