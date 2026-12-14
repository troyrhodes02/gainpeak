import { useQuery } from "@tanstack/react-query";
import {
  PROFILE_SUMMARY_PATH,
  type ProfileSummaryDto,
} from "@overload/shared/contracts/profile";
import { useApi } from "./ApiProvider";
import type { ApiError } from "./errors";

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
