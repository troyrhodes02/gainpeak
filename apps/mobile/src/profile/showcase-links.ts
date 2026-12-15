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

/** A route's `section` parameter, when it names `section`. */
export function isSectionParam(value: unknown, section: string): boolean {
  const v = Array.isArray(value) ? value[0] : value;
  return v === section;
}

/** How long after the jump VoiceOver focus moves to the section's label. */
export const SECTION_FOCUS_MS = 150;
