import Link from "next/link";
import { EyeOff, UserPlus } from "lucide-react";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { SOCIAL_COPY } from "@overload/shared/social/copy";
import { IconTile } from "@/components/layered/grouped-list";
import { ProfileNote } from "@/components/profile/notes";
import { Button } from "@/components/ui/button";
import { FIND_PEOPLE_HREF } from "./person-profile";

/** Profile & privacy, where the lifter turns search on (Pitch 27C). */
export const PROFILE_PRIVACY_HREF = "/settings/privacy";

/**
 * No friends yet (design §6.6, §6.9; `p3s-states-*` frame 5; Pitch 27C
 * RD-15): one plain sentence, Find people, and, when the lifter is hidden
 * from search, a note saying so with the way to change it. The note is
 * about the lifter's own setting only.
 */
export function FriendsEmpty({ hidden }: { hidden: boolean }) {
  return (
    <div data-testid="friends-empty" className="grid gap-6">
      <div className="grid justify-items-center gap-3 px-3 pt-16 pb-4 text-center lg:pt-10">
        <IconTile icon={UserPlus} />
        <h2 className="text-[17px] leading-[22px] font-medium tracking-[-0.01em]">
          {PROFILE_COPY.noFriendsTitle}
        </h2>
        <p className="max-w-[320px] text-[15px] leading-5 text-text-secondary">
          {PROFILE_COPY.noFriendsBody}
        </p>
        <Button asChild size="sm" className="mt-1">
          <Link href={FIND_PEOPLE_HREF}>
            <UserPlus aria-hidden strokeWidth={2} />
            {SOCIAL_COPY.findPeople}
          </Link>
        </Button>
      </div>
      {hidden ? (
        <ProfileNote
          icon={EyeOff}
          rest={PROFILE_COPY.hiddenNotice}
          action={{
            label: PROFILE_COPY.hiddenLink,
            href: PROFILE_PRIVACY_HREF,
          }}
          testId="hidden-notice"
        />
      ) : null}
    </div>
  );
}
