/**
 * Overload 2.0 A2: the You page's words (design.md §5), shared so the web and
 * the iPhone say the same thing. Overload 2.0 B replaced A2's owner note
 * with the profile's owner note on both clients (RD-B-18, RD-B-57; since
 * Overload 2.0 C, `PROFILE_COPY.ownerNoteShowcase`, RD-C-78), and
 * removed "Friends and requests" once Help named the new rows ("Friends",
 * "Friend requests", `PROFILE_COPY`; RD-B-110, RD-B-135).
 */
export const YOU_COPY = {
  title: "You",
  noName: "Your profile",
  hiddenLabel: "Hidden from search",
  findFriends: "Find friends",
} as const;
