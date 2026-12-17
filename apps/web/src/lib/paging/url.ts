import { parsePositiveInt } from "@overload/shared/pagination/pager";

/**
 * Paged lists' state in web URLs (GainPeak 2.0 E5b; RD-E-70): a list's page
 * lives in a search parameter (`?page=2`, or `?friendsPage=2` where a screen
 * has several lists), so paging is a plain link, Back walks the pages and a
 * page is bookmarkable. Lenient, as every web URL here (E5a): a value that
 * isn't a page is page 1, never an error page. A plain module: server pages
 * and client islands build the same URLs.
 */

const first = (v: unknown) => (Array.isArray(v) ? v[0] : v);

/** A page parameter as a page number; null when absent or not a page. */
export function readPage(
  sp: Record<string, unknown>,
  name = "page",
): number | null {
  return parsePositiveInt(first(sp[name]));
}

/** A text parameter (the Friends search), trimmed; "" when absent. */
export function readText(sp: Record<string, unknown>, name: string): string {
  const v = first(sp[name]);
  return typeof v === "string" ? v.trim().slice(0, 64) : "";
}

/**
 * `path?a=1&b=2#anchor`, keeping only the parameters with a value; a page of
 * 1 (or null) is left out, so page 1 has one URL.
 */
export function pagedHref(
  path: string,
  params: Record<string, string | number | null | undefined>,
  anchor?: string,
): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === null || v === undefined || v === "") continue;
    if (typeof v === "number" && v <= 1 && /page$/i.test(k)) continue;
    q.set(k, String(v));
  }
  const qs = q.toString();
  return `${path}${qs ? `?${qs}` : ""}${anchor ? `#${anchor}` : ""}`;
}
