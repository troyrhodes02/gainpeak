import type { ReactNode } from "react";
import { requireAccount } from "@/lib/data/account";
import { PeopleShell } from "@/components/social/people-shell";

/**
 * Friends (Overload 2.0 B, spec §10.1, §10.2; design §6.6, §9; RD-B-22,
 * RD-B-31, RD-B-38): the list beside every page under `/people` from
 * 1024 px, and the list alone on `/people` below it.
 *
 * GainPeak 2.0 E5b (RD-E-79): the list is the `@list` slot
 * (`@list/page.tsx` and `@list/[...rest]/page.tsx`), which reads the URL's page and search
 * params a layout never sees; this layout only frames it beside the page.
 */
export default async function PeopleLayout({
  children,
  list,
}: {
  children: ReactNode;
  list: ReactNode;
}) {
  await requireAccount();
  return <PeopleShell list={list}>{children}</PeopleShell>;
}
