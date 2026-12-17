import { TOUR_TAB_PATHS, type TourTab } from "./types";

/**
 * Reading the root navigation state for the tour (Pitch 21k spec §7.4). Pure
 * over the shape React Navigation keeps: a stack of routes, each with an
 * optional nested state. The tour uses it to refuse a launch while anything
 * sits over the tabs (a workout, a form: RD-6), and to never enter a tab whose
 * stack the lifter left open, which would pop it (RD-5).
 */

export type NavRoute = {
  readonly name: string;
  readonly params?: Readonly<Record<string, unknown>>;
  readonly state?: NavState;
};
export type NavState = {
  readonly index?: number;
  readonly routes: readonly NavRoute[];
};

/** The signed-in shell's group in the root stack (`src/app/(tabs)`). */
export const TABS_ROUTE = "(tabs)";
/** Expo Router's own wrapper around the app's root layout. */
export const ROUTER_ROOT = "__root";

/** The app's root stack: Expo Router's `__root` wrapper, unwrapped. */
function appRoot(state: NavState | undefined): NavState | undefined {
  if (!state) return undefined;
  const only = state.routes.length === 1 ? state.routes[0] : undefined;
  if (only?.name === ROUTER_ROOT) return only.state;
  return state;
}

function focused(state: NavState | undefined): NavRoute | undefined {
  if (!state || state.routes.length === 0) return undefined;
  const i = state.index ?? state.routes.length - 1;
  return state.routes[i];
}

/**
 * True when something other than the tabs is on top of the root stack, or the
 * state is not known yet (treated as unsafe).
 */
export function overTabs(raw: NavState | undefined): boolean {
  const state = appRoot(raw);
  if (!state) return true;
  const top = focused(state);
  if (!top) return true;
  if (top.name !== TABS_ROUTE) return true;
  // The tabs route is focused; anything stacked after it is still on top.
  return (state.index ?? state.routes.length - 1) !== state.routes.length - 1;
}

function tabsState(state: NavState | undefined): NavState | undefined {
  return appRoot(state)?.routes.find((r) => r.name === TABS_ROUTE)?.state;
}

/**
 * True when the tab can be entered without popping anything: it was never
 * opened (no nested state yet), or its stack holds only its root screen.
 */
export function tabAtRoot(state: NavState | undefined, tab: TourTab): boolean {
  const tabs = tabsState(state);
  if (!tabs) return true;
  const route = tabs.routes.find((r) => r.name === tab);
  if (!route?.state) return true;
  return route.state.routes.length <= 1;
}

/**
 * True when the focused tab is `tab` and every screen stacked above its root
 * is one `allowed` accepts, with the top one among them: Help & guides over
 * You (Overload 2.0 A5, RD-A5-16), reached from You's "?" or from Settings →
 * Take a tour, possibly with a Help topic or article above it. A tour started
 * there goes back to You's root first: it pops only the read-only screens the
 * lifter started it from, never a form, and never another tab's stack.
 */
export function onlyAboveTabRoot(
  state: NavState | undefined,
  tab: TourTab,
  allowed: (screen: string) => boolean,
): boolean {
  // The focused tab, not the first route of that name: it is where the
  // lifter is.
  const route = focused(tabsState(state));
  if (route?.name !== tab) return false;
  const routes = route.state?.routes;
  if (!routes || routes.length < 2) return false;
  const top = route.state?.index ?? routes.length - 1;
  if (top !== routes.length - 1) return false;
  return routes.slice(1).every((r) => allowed(r.name));
}

/**
 * Params React Navigation and Expo Router keep on a route for themselves
 * (nested-navigation instructions and `__…` internals): never part of an href.
 */
const NAVIGATION_PARAMS = new Set([
  "screen",
  "params",
  "initial",
  "state",
  "#",
]);

/**
 * The href that opens a screen of a tab's stack again (GainPeak 2.0 E6,
 * RD-E-80): its route name with each `[param]` filled from its params
 * (`help/[articleId]` + `{ articleId: "x" }` → `/more/help/x`), a trailing
 * `index` dropped, and every other plain param kept as a query string
 * (`?section=tours`). Null when a dynamic segment has no value.
 */
export function routeHref(tab: TourTab, route: NavRoute): string | null {
  const params = route.params ?? {};
  const used = new Set<string>();
  const segments: string[] = [];
  for (const part of route.name.split("/")) {
    const dynamic = /^\[(?:\.\.\.)?([^\]]+)\]$/.exec(part);
    if (!dynamic) {
      segments.push(part);
      continue;
    }
    const key = dynamic[1];
    const value = params[key];
    const values = Array.isArray(value) ? value : [value];
    if (
      values.length === 0 ||
      values.some((v) => typeof v !== "string" || !v)
    ) {
      return null;
    }
    used.add(key);
    segments.push(values.map((v) => encodeURIComponent(v as string)).join("/"));
  }
  if (segments[segments.length - 1] === "index") segments.pop();
  const query = Object.entries(params)
    .filter(
      ([key, value]) =>
        !used.has(key) &&
        !key.startsWith("__") &&
        !NAVIGATION_PARAMS.has(key) &&
        typeof value === "string",
    )
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(value as string)}`,
    )
    .join("&");
  const path = [TOUR_TAB_PATHS[tab], ...segments].join("/");
  return query ? `${path}?${query}` : path;
}

/**
 * The screens stacked above the focused tab's root, bottom first, as hrefs
 * (GainPeak 2.0 E6, RD-E-80): where a tour started from Help goes back to.
 * Empty when `tab` isn't the focused tab, its stack is at its root, a screen
 * isn't one `allowed` accepts (Help and Settings only, a second safeguard
 * behind the start's own check), or a screen can't be named again.
 */
export function screensAboveTabRoot(
  state: NavState | undefined,
  tab: TourTab,
  allowed: (screen: string) => boolean,
): string[] {
  const route = focused(tabsState(state));
  if (route?.name !== tab) return [];
  const routes = route.state?.routes ?? [];
  const hrefs: string[] = [];
  for (const r of routes.slice(1)) {
    if (!allowed(r.name)) return [];
    const href = routeHref(tab, r);
    if (!href) return [];
    hrefs.push(href);
  }
  return hrefs;
}

/** An href's pathname, as `usePathname` reports it (no query string). */
export function hrefPath(href: string): string {
  const q = href.indexOf("?");
  return q < 0 ? href : href.slice(0, q);
}
