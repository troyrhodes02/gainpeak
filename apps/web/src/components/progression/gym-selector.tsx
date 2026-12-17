"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/**
 * Which gym's record book a machine or cable exercise's history shows
 * (Exercise History & PR Intelligence design doc Screen 2; spec §7.2, R5).
 * Rendered only when the exercise has history at two or more scopes.
 * Switching replaces `?gym=` (keeping any other param, e.g. `from`, but
 * dropping the session and rep-record pages, so the new gym's book opens on
 * its first page) and re-renders the whole page on the server for that gym —
 * no figure from two gyms is ever shown together. Pure navigation; no data
 * access.
 */
/** The page params a gym change resets (`sessions` is the pre-E5a "all"). */
const GYM_RESET_PARAMS = ["sessionsPage", "recordsPage", "sessions"];

/** The page's URL for another gym: `?gym=` set, the pages back to the first. */
export function gymHref(
  pathname: string,
  current: string,
  gym: string,
): string {
  const params = new URLSearchParams(current);
  params.set("gym", gym);
  // Another gym's book starts on its first page (GainPeak 2.0 E5a).
  for (const page of GYM_RESET_PARAMS) params.delete(page);
  return `${pathname}?${params.toString()}`;
}

export function GymSelector({
  options,
  value,
}: {
  options: { value: string; label: string }[];
  value: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function onChange(next: string) {
    router.replace(gymHref(pathname, searchParams.toString(), next));
  }

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        size="sm"
        className="w-[12rem]"
        aria-label="Gym for this history"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
