import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import {
  DeleteAccountBillingNote,
  DeleteAccountForm,
} from "@/components/settings/delete-account-form";
import { accountInventory } from "@/lib/accounts/deletion";
import { requireAccountForDataRights } from "@/lib/data/account";

export const metadata: Metadata = {
  title: "Delete account — GainPeak",
};

export const instant = false;

/**
 * Account deletion from the eligibility gate (Launch readiness design §4–§5).
 * The Settings delete page is inside the app shell, which the gate keeps an
 * incomplete or under-13 account out of; this is the same inventory and the
 * same password confirmation in the gate's frame (like /suspended).
 */
export default async function EligibilityDeleteAccountPage() {
  const { account, suspended } = await requireAccountForDataRights();
  if (suspended) redirect("/suspended/delete-account");
  const inventory = await accountInventory(account);

  return (
    <AuthCard>
      <div className="space-y-6 pb-32 md:pb-0">
        <div className="space-y-2">
          <h1 className="text-[23px] leading-7 font-medium tracking-[-0.022em]">
            Delete your account
          </h1>
          <p className="text-sm">
            This permanently deletes your account and everything in it. It
            can&apos;t be undone.
          </p>
          <DeleteAccountBillingNote />
        </div>
        <DeleteAccountForm inventory={inventory} cancelHref="/eligibility" />
      </div>
    </AuthCard>
  );
}
