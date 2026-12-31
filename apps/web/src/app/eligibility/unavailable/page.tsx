import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { requireAccountForEligibility } from "@/lib/data/account";
import { supportEmail } from "@/lib/accounts/support-email";
import { signOutAction } from "@/app/login/actions";

export const metadata: Metadata = {
  title: "Account unavailable — GainPeak",
};

export const instant = false;

/**
 * An account recorded as under 13 (Launch readiness design §5; spec RD-3,
 * RD-9). Restricted in every enforcement mode; nothing is deleted
 * automatically (the owner reviews it, runbook). Delete stays available.
 */
export default async function EligibilityUnavailablePage() {
  const { eligibility } = await requireAccountForEligibility();
  if (eligibility.state !== "under_13") redirect("/");
  const email = supportEmail();

  return (
    <AuthCard>
      <h1 className="text-[23px] leading-7 font-medium tracking-[-0.022em]">
        This account isn&apos;t available
      </h1>
      <p className="text-sm text-muted-foreground">
        GainPeak is for people 13 and older, so this account can&apos;t be used.
        Nothing has been deleted. If this is a mistake, email {email}.
      </p>
      <div className="space-y-2">
        <Button asChild variant="outline" className="h-11 w-full">
          <a href={`mailto:${email}`}>Contact support</a>
        </Button>
        <Button asChild variant="ghost" className="h-11 w-full">
          <Link href="/eligibility/delete-account">Delete your account</Link>
        </Button>
      </div>
      <form action={signOutAction}>
        <Button type="submit" variant="outline" className="h-11 w-full">
          Sign out
        </Button>
      </form>
    </AuthCard>
  );
}
