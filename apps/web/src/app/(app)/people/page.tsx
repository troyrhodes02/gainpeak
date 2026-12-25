import { Users } from "lucide-react";
import { requireAccount } from "@/lib/data/account";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { IconTile } from "@/components/layered/grouped-list";

export const metadata = { title: "Friends · GainPeak" };

/**
 * Friends (Overload 2.0 B, spec §10.1; design §6.6; RD-B-38). The list
 * itself is the layout's, beside every page under `/people`. Here, below
 * 1024 px, nothing more: the list is the screen. From 1024 px the pane
 * says "Choose someone to see their profile." rather than opening anyone
 * the lifter didn't choose.
 */
export default async function PeoplePage() {
  await requireAccount();
  return (
    <div
      data-testid="choose-person"
      className="grid min-h-[420px] place-content-center justify-items-center gap-3 text-center"
    >
      <IconTile icon={Users} />
      <p className="text-[15px] leading-5 text-text-secondary">
        {PROFILE_COPY.choosePerson}
      </p>
    </div>
  );
}
