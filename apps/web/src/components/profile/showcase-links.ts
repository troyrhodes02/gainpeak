/**
 * Overload 2.0 C (design §6.1, §6.3, §7): the two places that link to each
 * other. Profile & privacy's Shown to friends section ("Change", "Choose
 * what friends see"), and You's What friends see card ("See what friends
 * see").
 */
export const SHOWN_TO_FRIENDS_ID = "shown-to-friends";
export const SHOWN_TO_FRIENDS_HREF = `/settings/privacy#${SHOWN_TO_FRIENDS_ID}`;
export const WHAT_FRIENDS_SEE_ID = "what-friends-see";
export const WHAT_FRIENDS_SEE_HREF = `/you#${WHAT_FRIENDS_SEE_ID}`;
