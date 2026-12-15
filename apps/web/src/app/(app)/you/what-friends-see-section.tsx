import type { ShowcaseDto } from "@overload/shared/contracts/visibility";
import { WhatFriendsSee } from "@/components/profile/what-friends-see";
import type { Settled } from "./reads";

/**
 * What friends see, streamed (Overload 2.0 C, spec §10.1; design §6.3,
 * §8): the page starts the one `getMyShowcase` read and draws this inside
 * its own `<Suspense>`, so the preview never holds up the profile. The
 * page draws it twice (under the tabs, and in the desktop side column) from
 * the same read.
 */
export async function YouWhatFriendsSee({
  read,
  id,
}: {
  read: Promise<Settled<ShowcaseDto>>;
  id?: string;
}) {
  return <WhatFriendsSee read={await read} id={id} />;
}
