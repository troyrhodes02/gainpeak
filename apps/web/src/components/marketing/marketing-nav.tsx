"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/**
 * The public header's links at md+ (OVE-119; Overload 2.0 D §8.5, RD-D-47):
 * Pricing · Help · Changelog, with Changelog hidden at 768–1023. The lockup
 * links home. Below md there are no links and no menu button (RD-D-9): the
 * footer and the page carry them.
 */
export const SITE_LINKS = [
  { href: "/pricing", label: "Pricing", from: "md" },
  { href: "/help", label: "Help", from: "md" },
  { href: "/changelog", label: "Changelog", from: "lg" },
] as const;

function isCurrent(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteLinks() {
  const pathname = usePathname();
  return (
    <ul className="hidden items-center gap-1 md:flex">
      {SITE_LINKS.map((l) => {
        const current = isCurrent(pathname, l.href);
        return (
          <li key={l.href} className={cn(l.from === "lg" && "hidden lg:block")}>
            <Link
              href={l.href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-md px-2 text-[15px] font-medium hover:text-foreground",
                current ? "text-foreground" : "text-text-secondary",
              )}
            >
              {l.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
