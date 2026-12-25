/**
 * Overload 2.0 C (design §6.1, §6.3, §7): the two places that link to each
 * other. Profile & privacy's Shown to friends section ("Change", "Choose
 * what friends see"), and You's What friends see card ("See what friends
 * see").
 */
export const SHOWN_TO_FRIENDS_ID = "shown-to-friends";
export const SHOWN_TO_FRIENDS_HREF = `/settings/privacy#${SHOWN_TO_FRIENDS_ID}`;
/**
 * You draws What friends see in one place per width (RD-C-83, RD-C-89):
 * under the tabs below 1024 px, and in the side column from 1024 px. Each
 * place has its own anchor, outside its streamed content, and the link to
 * it is drawn once per width, so it always lands on the copy you can see.
 */
export const WHAT_FRIENDS_SEE_ID = "what-friends-see";
export const WHAT_FRIENDS_SEE_HREF = `/you#${WHAT_FRIENDS_SEE_ID}`;
export const WHAT_FRIENDS_SEE_SIDE_ID = "what-friends-see-side";
export const WHAT_FRIENDS_SEE_SIDE_HREF = `/you#${WHAT_FRIENDS_SEE_SIDE_ID}`;
