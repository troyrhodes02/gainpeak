/**
 * The Friends list slot's fallback (GainPeak 2.0 E5b). The slot's page and
 * catch-all page match every path under `/people`, so this renders only if a
 * future route escapes it: no list rather than an error.
 */
export default function FriendsListDefault() {
  return null;
}
