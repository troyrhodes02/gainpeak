import { PersonNotFound } from "@/components/social/person-profile";

/**
 * Not found under `/people/[username]` (Overload 2.0 B, spec §10.1, §12;
 * design §6.9; 27B RD-29): the profile and the send page call `notFound()`
 * for a missing, hidden, suspended or blocking account. Next renders this
 * beside the Friends list (inside the people layout) with the not-found
 * status, so every one of those cases answers with the same words, markup
 * and status, and none shows Between you. It reads nothing and takes no
 * argument.
 */
export default function PersonNotFoundPage() {
  return <PersonNotFound />;
}
