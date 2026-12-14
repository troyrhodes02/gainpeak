import { useQueries, useQuery } from "@tanstack/react-query";
import type { HistoryMonthDto } from "@overload/shared/contracts/history";
import {
  PROFILE_SUMMARY_PATH,
  type ProfileSummaryDto,
} from "@overload/shared/contracts/profile";
import { useApi } from "./ApiProvider";
import type { ApiError } from "./errors";
import { historyMonthPath, OVERVIEW_STALE_MS } from "./training";

/**
 * Overload 2.0 B — your own profile's summary (spec §9.1 E1, §11.2): the
 * three counts, the achievements, finished workouts per block and the
 * Highlights, computed on the server on every read from this account's own
 * rows and served only to its bearer token. It resolves no plan, so a failed
 * plan check never affects it (RD-B-43).
 *
 * The key is literal (`"profile-summary"`) and also named in
 * `markDerivedStale` (./training), `invalidateGoalReads` (./goals), the block
 * writes (./library) and `useInvalidateSocial` (./social), which mark it
 * stale after every write that can change a value in it (RD-B-52). Literal
 * there too, so the modules stay free of an import cycle.
 */
export const PROFILE_KEYS = {
  summary: ["profile-summary"] as const,
  /** A Workouts-tab month; null is this month (RD-B-113). */
  month: (month: string | null) =>
    ["profile-month", month ?? "current"] as const,
  months: ["profile-month"] as const,
};

/** E1 `GET /me/profile-summary`; `staleTime: 0`, re-read when You is shown. */
export function useProfileSummary() {
  const api = useApi();
  return useQuery<ProfileSummaryDto, ApiError>({
    queryKey: PROFILE_KEYS.summary,
    staleTime: 0,
    queryFn: ({ signal }) =>
      api.request<ProfileSummaryDto>(PROFILE_SUMMARY_PATH, { signal }),
  });
}

/**
 * Your profile's Workouts months (design §6.5; RD-B-11, RD-B-12): the
 * shipped `GET /history/calendar` read under its own key,
 * `["profile-month", m]` (RD-B-113). History's `["history-month"]` reads are
 * refetched at once by training and cardio writes, and the cardio save waits
 * for them; the profile's months are only marked stale (`markDerivedStale`)
 * and re-read when You is shown, so no write refetches or waits on them.
 * Null is this month.
 */
export function useProfileMonths(months: readonly (string | null)[]) {
  const api = useApi();
  return useQueries({
    queries: months.map((month) => ({
      staleTime: OVERVIEW_STALE_MS,
      queryKey: PROFILE_KEYS.month(month),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        api.request<HistoryMonthDto>(historyMonthPath(month), { signal }),
    })),
  });
}
