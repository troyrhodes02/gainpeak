/**
 * Numbered pagination (GainPeak 2.0 E5a, PAG-01; RD-E-70). One pure model for
 * the server reads, the mobile API and both clients' pager controls: page
 * math, clamping, the visible page-number window, and the words.
 *
 * A page is 1-based. `totalPages` is at least 1 (an empty list is one empty
 * page), so a requested page is always clamped into [1, totalPages] and a
 * reader never answers "page 9 of 3". Pages REPLACE each other; nothing here
 * appends or accumulates.
 */

/** Workouts, exercise sessions, rep records and blocks (RD-E-70). */
export const DEFAULT_PAGE_SIZE = 10;
/** Friends, requests and shared items (RD-E-70; used from E5b). */
export const SOCIAL_PAGE_SIZE = 20;
/** No read ever returns more than this many items in one page. */
export const MAX_PAGE_SIZE = 50;

/** What a paged read says about the page it returned. */
export type PageMeta = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

/** A paged read: the page's items and its numbers (RD-E-70 shape). */
export type Paged<T> = PageMeta & { items: T[] };

const POSITIVE_INT = /^[1-9]\d{0,8}$/;

/**
 * A `?page=` (or `?pageSize=`) value as a positive whole number, or null for
 * anything else: absent, empty, zero, negative, fractional, not a number, a
 * repeated parameter (an array), or absurdly long.
 */
export function parsePositiveInt(raw: unknown): number | null {
  if (typeof raw !== "string") return null;
  const v = raw.trim();
  return POSITIVE_INT.test(v) ? Number(v) : null;
}

/** A page size kept within [1, MAX_PAGE_SIZE]; `fallback` when absent. */
export function clampPageSize(
  size: number | null | undefined,
  fallback: number = DEFAULT_PAGE_SIZE,
): number {
  const n = size ?? fallback;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(n)));
}

/**
 * The numbers of the page that `requested` asks for in a list of `total`
 * items: the page clamped into [1, totalPages] (a page past the end is the
 * last page; nothing or junk is page 1).
 */
export function pageMeta(
  total: number,
  requested: number | null | undefined,
  pageSize: number = DEFAULT_PAGE_SIZE,
): PageMeta {
  const size = clampPageSize(pageSize);
  const count = Math.max(0, Math.floor(Number.isFinite(total) ? total : 0));
  const totalPages = Math.max(1, Math.ceil(count / size));
  const want =
    requested !== null && requested !== undefined && Number.isFinite(requested)
      ? Math.floor(requested)
      : 1;
  const page = Math.min(totalPages, Math.max(1, want));
  return { page, pageSize: size, total: count, totalPages };
}

/** The rows to skip for a page (`skip` in a bounded query). */
export function pageOffset(meta: Pick<PageMeta, "page" | "pageSize">): number {
  return (meta.page - 1) * meta.pageSize;
}

/**
 * One page of a list already in memory (a computed list, such as rep records
 * or an exercise's sessions, whose whole is needed for its derived values).
 */
export function slicePage<T>(
  items: readonly T[],
  requested: number | null | undefined,
  pageSize: number = DEFAULT_PAGE_SIZE,
): Paged<T> {
  const meta = pageMeta(items.length, requested, pageSize);
  const from = pageOffset(meta);
  return { ...meta, items: items.slice(from, from + meta.pageSize) };
}

/** One slot of the page-number row: a page, or an ellipsis for a gap. */
export type PageSlot =
  | { kind: "page"; page: number; current: boolean }
  | { kind: "gap"; key: "gap-start" | "gap-end" };

/**
 * The page numbers a pager shows (design.md §10.1; preview.tsx): at most five
 * numbers — the first, the current page and its neighbours, and the last —
 * with an ellipsis wherever numbers are skipped. Worst case on a phone:
 * ‹ 1 … 3 4 5 … 7 › (seven 44 px targets and two narrow ellipses, 336 px).
 * Empty when there is one page or none: the control is hidden then.
 */
export function pageSlots(current: number, totalPages: number): PageSlot[] {
  if (!Number.isFinite(totalPages) || totalPages <= 1) return [];
  const last = Math.floor(totalPages);
  const page = Math.min(last, Math.max(1, Math.floor(current)));
  const nums = [...new Set([1, page - 1, page, page + 1, last])]
    .filter((n) => n >= 1 && n <= last)
    .sort((a, b) => a - b);
  const out: PageSlot[] = [];
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1) {
      out.push({ kind: "gap", key: n <= page ? "gap-start" : "gap-end" });
    }
    out.push({ kind: "page", page: n, current: n === page });
  });
  return out;
}

/** Whether a pager shows at all: only with more than one page. */
export function showsPager(meta: Pick<PageMeta, "totalPages">): boolean {
  return meta.totalPages > 1;
}

/** The pager's words, shared so both clients say the same thing. */
export const PAGER_COPY = {
  /** The navigation landmark's name. */
  label: "Pagination",
  previous: "Previous",
  next: "Next",
  previousPage: "Previous page",
  nextPage: "Next page",
  page: (n: number) => `Page ${n}`,
} as const;

/** "Page 2 of 7": spoken on change and shown under the phone pager. */
export function pageLabel(page: number, totalPages: number): string {
  return `Page ${page} of ${totalPages}`;
}

/** "2 of 7": the numbers collapsed at the largest text sizes. */
export function pageShortLabel(page: number, totalPages: number): string {
  return `${page} of ${totalPages}`;
}

/**
 * "Showing 11–20 of 64": the desktop pager's lead (design.md §10.1). A page
 * of one item says "Showing 11 of 11", never "11–11".
 */
export function pageRangeLabel(meta: PageMeta): string {
  if (meta.total === 0) return "Showing 0 of 0";
  const from = pageOffset(meta) + 1;
  const to = Math.min(meta.total, meta.page * meta.pageSize);
  if (from === to) return `Showing ${from} of ${meta.total}`;
  return `Showing ${from}–${to} of ${meta.total}`;
}
