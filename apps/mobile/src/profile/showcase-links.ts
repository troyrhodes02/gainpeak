/**
 * Overload 2.0 C (design §6.1, §6.3, §7): the two places that link to each
 * other on the iPhone, both in the You stack. Profile & privacy's Shown to
 * friends section ("Change" and "Choose what friends see" on You open it
 * there), and You's What friends see card ("See what friends see" in
 * Profile & privacy goes back to it). Each opens with `?section=`, which
 * jumps once to the section and then moves VoiceOver to its label, as Help
 * does with `?section=contact` (A5).
 */
export const SHOWN_TO_FRIENDS_SECTION = "shown-to-friends";
export const WHAT_FRIENDS_SEE_SECTION = "what-friends-see";

/** Profile & privacy, at Shown to friends (pushed on You). */
export const SHOWN_TO_FRIENDS_HREF = `/more/profile-social?section=${SHOWN_TO_FRIENDS_SECTION}`;

/**
 * Back to You, at What friends see (`router.dismissTo`: You is the root of
 * the stack Profile & privacy was pushed on). `nonce` makes each tap a new
 * link, so a second tap jumps again (as RD-B-117's calendar link).
 */
export function whatFriendsSeeHref(nonce: string): string {
  return `/more?section=${WHAT_FRIENDS_SEE_SECTION}&n=${encodeURIComponent(nonce)}`;
}

/**
 * A route parameter's first value: a repeated parameter (`?n=1&n=2`) arrives
 * as an array, a fresh one on every render, so it is read as its first
 * string and compared by value.
 */
export function firstParam(value: unknown): string | undefined {
  const v: unknown = Array.isArray(value) ? value[0] : value;
  return typeof v === "string" ? v : undefined;
}

/** A route's `section` parameter, when it names `section`. */
export function isSectionParam(value: unknown, section: string): boolean {
  return firstParam(value) === section;
}

/** How long after the jump VoiceOver focus moves to the section's label. */
export const SECTION_FOCUS_MS = 150;

/**
 * How long after the jump a late layout of the section (the screen above it
 * still settling) moves the view to it again, unless the lifter has touched
 * the screen first.
 */
export const SECTION_SETTLE_MS = 1000;
