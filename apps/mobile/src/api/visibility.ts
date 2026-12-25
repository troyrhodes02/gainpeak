import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  SetVisibilityRequestDto,
  ShowcaseDto,
  VisibilitySettingsDto,
} from "@overload/shared/contracts/visibility";
import type { ProfileVisibilityValue } from "@overload/shared/enums";
import {
  pathOfCategory,
  SETTINGS_KEY,
  SHOWCASE_CATEGORIES,
  type ShowcaseCategory,
} from "@overload/shared/profile/showcase";
import { useApi } from "./ApiProvider";
import type { ApiError } from "./errors";

/**
 * Overload 2.0 C — what you show friends, and what a friend shows you (spec
 * §9.1 E1–E4, §11; design §6.1–§6.3, §18; RD-C-38, RD-C-54). The four PR 1
 * endpoints, nothing else: your own settings, one category's write, your own
 * preview, and a friend's showcase by username. The app never sends or
 * receives an account id, and every answer is drawn as the server sent it.
 *
 * The keys are literal (`"visibility"`, `"my-showcase"`, `"showcase"`) and
 * also named in `markDerivedStale` (./training), the block writes
 * (./library) and `useInvalidateSocial` (./social), so the modules stay free
 * of an import cycle.
 */
export const VISIBILITY_KEYS = {
  settings: ["visibility"] as const,
  myShowcase: ["my-showcase"] as const,
  showcaseAll: ["showcase"] as const,
  showcase: (username: string) => ["showcase", username] as const,
};

const enc = encodeURIComponent;

/**
 * E1 `GET /me/visibility`: your three choices. A read that answers while a
 * row's save is still in flight (a foreground re-read, say) keeps that row's
 * value on screen: the answer may be from before the write, and the save's
 * own answer decides it. The other rows take the read.
 */
export function useMyVisibility() {
  const api = useApi();
  const client = useQueryClient();
  return useQuery<VisibilitySettingsDto, ApiError>({
    queryKey: VISIBILITY_KEYS.settings,
    queryFn: async ({ signal }) => {
      const read = await api.request<VisibilitySettingsDto>("/me/visibility", {
        signal,
      });
      const shown = client.getQueryData<VisibilitySettingsDto>(
        VISIBILITY_KEYS.settings,
      );
      if (!shown) return read;
      const kept = { ...read };
      for (const c of SHOWCASE_CATEGORIES) {
        if (client.isMutating({ mutationKey: ["visibility", c] }) > 0) {
          kept[SETTINGS_KEY[c]] = shown[SETTINGS_KEY[c]];
        }
      }
      return kept;
    },
  });
}

type SetContext = { previous: ProfileVisibilityValue | undefined };

/**
 * E2 `PUT /me/visibility/{category}`: one category, absolute, safe to retry.
 * Every write of one category runs in one TanStack mutation scope
 * (`"visibility-" + category`), so a later choice is sent only after the
 * earlier one settled and can never overtake it (RD-C-54). The settings
 * read moves at once (optimistic) for this category alone; a failure puts
 * this category back, and a success takes this category's stored value from
 * the answer. Neither touches another category, so two rows saving at once
 * never undo each other. Once nothing else is saving, the settings are read
 * again; your preview (`["my-showcase"]`) is marked after every write.
 */
export function useSetVisibility(category: ShowcaseCategory) {
  const api = useApi();
  const client = useQueryClient();
  const key = SETTINGS_KEY[category];
  const setOne = (value: ProfileVisibilityValue) =>
    client.setQueryData<VisibilitySettingsDto>(VISIBILITY_KEYS.settings, (s) =>
      s ? { ...s, [key]: value } : s,
    );
  return useMutation<
    VisibilitySettingsDto,
    ApiError,
    ProfileVisibilityValue,
    SetContext
  >({
    mutationKey: ["visibility", category],
    scope: { id: `visibility-${category}` },
    mutationFn: (visibility) =>
      api.request<VisibilitySettingsDto>(
        `/me/visibility/${pathOfCategory(category)}`,
        {
          method: "PUT",
          body: { visibility } satisfies SetVisibilityRequestDto,
        },
      ),
    onMutate: async (visibility) => {
      await client.cancelQueries({ queryKey: VISIBILITY_KEYS.settings });
      const previous = client.getQueryData<VisibilitySettingsDto>(
        VISIBILITY_KEYS.settings,
      )?.[key];
      setOne(visibility);
      return { previous };
    },
    onError: (_error, visibility, context) => {
      const now = client.getQueryData<VisibilitySettingsDto>(
        VISIBILITY_KEYS.settings,
      )?.[key];
      // Back to what was there, unless a later choice of this row already
      // replaced it (that one's own answer decides).
      const later =
        client.isMutating({ mutationKey: ["visibility", category] }) > 1;
      if (context?.previous && now === visibility && !later) {
        setOne(context.previous);
      }
    },
    onSuccess: (stored) => {
      setOne(stored[key]);
    },
    onSettled: () => {
      // This mutation still counts as saving here; read the settings again
      // only when no other row's save is in flight, so its optimistic value
      // is never replaced by an answer from before its write.
      if (client.isMutating({ mutationKey: ["visibility"] }) <= 1) {
        void client.invalidateQueries({ queryKey: VISIBILITY_KEYS.settings });
      }
      void client.invalidateQueries({ queryKey: VISIBILITY_KEYS.myShowcase });
    },
  });
}

/**
 * E3 `GET /me/showcase`: exactly what an accepted friend receives from you
 * (design principle 4). `staleTime: 0`; You re-reads it when shown and when a
 * write marks it while You is in view (RD-C-38). Off only while you are
 * known to have no username (RD-C-90: then friends receive nothing).
 */
export function useMyShowcase({ enabled = true }: { enabled?: boolean } = {}) {
  const api = useApi();
  return useQuery<ShowcaseDto, ApiError>({
    queryKey: VISIBILITY_KEYS.myShowcase,
    staleTime: 0,
    enabled,
    queryFn: ({ signal }) =>
      api.request<ShowcaseDto>("/me/showcase", { signal }),
  });
}

/**
 * E4 `GET /people/{username}/showcase`: a friend's showcase. Asked for only
 * while the profile reads `friends` (the server answers `{}` to every other
 * relationship anyway); `staleTime: 0` (RD-C-38).
 */
export function useShowcase(
  username: string,
  { enabled }: { enabled: boolean },
) {
  const api = useApi();
  return useQuery<ShowcaseDto, ApiError>({
    queryKey: VISIBILITY_KEYS.showcase(username),
    staleTime: 0,
    enabled: enabled && username !== "",
    queryFn: ({ signal }) =>
      api.request<ShowcaseDto>(`/people/${enc(username)}/showcase`, {
        signal,
      }),
  });
}
