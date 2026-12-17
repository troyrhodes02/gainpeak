import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { parsePositiveInt } from "@overload/shared/pagination/pager";

/**
 * A paged list's page in the screen's route params (GainPeak 2.0 E5b;
 * RD-E-70, as E5a's History archive keeps `archivePage`): read once when
 * the screen mounts, written with `router.setParams` on every change, so a
 * row opened from page 2 and closed again returns to page 2. Page 1 leaves
 * the param out; anything that isn't a page is page 1.
 */
export function usePageParam(name = "page"): [number, (page: number) => void] {
  const params = useLocalSearchParams<Record<string, string | undefined>>();
  const [page, setPageState] = useState<number>(
    () => parsePositiveInt(params?.[name]) ?? 1,
  );
  const setPage = (next: number) => {
    setPageState(next);
    router.setParams?.({ [name]: next > 1 ? String(next) : undefined });
  };
  return [page, setPage];
}
