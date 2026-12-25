"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { ChevronLeft, UserPlus } from "lucide-react";
import { SOCIAL_COPY } from "@overload/shared/social/copy";
import { cn } from "@/lib/utils";
import { FIND_PEOPLE_HREF, HEADER_CAPSULE } from "./person-profile";

/** Back from Friends on a phone: You, where its row lives (design §7). */
export const YOU_HREF = "/you";

/**
 * Friends' frame (Overload 2.0 B, spec §10.1 `people/layout.tsx`; design
 * §6.6, §9; `p3s-friends-*`, `p3w-dFriends-*`; RD-B-22, RD-B-38).
 *
 * - Below 1024 px: `/people` is the list (with its header: back, "Friends",
 *   and the add button to Find people); every page under it is a full page
 *   of its own, with its own header.
 * - From 1024 px: the title "Friends" with a Find people pill, then the list
 *   (400) beside a pane holding the page (a profile, Find people, the send
 *   picker, Blocked accounts, or "Choose someone…" on `/people`).
 *
 * The list and the page are rendered on the server and handed here as
 * props; this island only decides which shows at which width from the
 * pathname. It reads nothing.
 */
export function PeopleShell({
  list,
  children,
}: {
  list: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const root = pathname === "/people" || pathname === "/people/";
  const Title = root ? "h1" : "p";
  return (
    <div
      data-wide-page
      data-people-root={root || undefined}
      className="mx-auto grid w-full gap-4 md:max-w-[720px] lg:max-w-[1200px] lg:gap-5"
    >
      <div
        data-testid="friends-header"
        className={cn(
          "grid grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2 lg:flex lg:justify-between",
          !root && "hidden",
        )}
      >
        <Link
          href={YOU_HREF}
          aria-label="Back"
          className={cn(HEADER_CAPSULE, "lg:hidden")}
        >
          <ChevronLeft aria-hidden strokeWidth={2} className="size-5" />
        </Link>
        <Title className="text-center text-[17px] leading-[22px] font-semibold tracking-[-0.01em] lg:text-left lg:text-[30px] lg:leading-[34px] lg:font-medium lg:tracking-[-0.025em]">
          {SOCIAL_COPY.friends}
        </Title>
        <Link
          href={FIND_PEOPLE_HREF}
          aria-label={SOCIAL_COPY.findPeople}
          className={cn(HEADER_CAPSULE, "lg:hidden")}
        >
          <UserPlus aria-hidden strokeWidth={1.75} className="size-5" />
        </Link>
        <Link
          href={FIND_PEOPLE_HREF}
          className="relative hidden h-11 items-center gap-2 rounded-full bg-accent-soft px-5 text-[15px] font-semibold text-accent-text hover:ring-1 hover:ring-accent-edge hover:ring-inset lg:inline-flex"
        >
          <UserPlus aria-hidden strokeWidth={2} className="size-4" />
          {SOCIAL_COPY.findPeople}
        </Link>
      </div>
      <div className="lg:grid lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start lg:gap-5">
        <div
          data-testid="friends-pane"
          className={cn(root ? "block" : "hidden lg:block")}
        >
          {list}
        </div>
        <div
          data-testid="person-pane"
          className={cn(
            "min-w-0 lg:layered-card lg:rounded-card lg:p-7",
            root ? "hidden lg:block" : "block",
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
