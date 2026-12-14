import { icons } from "@overload/shared/design/icons";
import type {
  InvitationSummaryDto,
  PersonDto,
  SocialCountsDto,
} from "@overload/shared/contracts/social";
import { PROFILE_COPY, personName } from "@overload/shared/profile/copy";
import { SOCIAL_COPY } from "@overload/shared/social/copy";
import { GroupedList } from "../ui/GroupedList";
import { badgeText } from "./profile-model";
import { CountBadge, ProfileRow } from "./ProfileRow";

/**
 * What the two rows know. Each part is null when its read failed or is
 * still loading: the row keeps its title with no subtitle and no badge
 * (design §8), never a zero.
 */
export type InboxData = {
  /** Incoming friend requests (`GET /friends` `incoming`). */
  requests: PersonDto[] | null;
  /** Pending incoming invitations, newest first (`GET /invitations`). */
  pending: InvitationSummaryDto[] | null;
  /** The shipped badge counts (`GET /social/counts`). */
  counts: SocialCountsDto | null;
};

/** Pending incoming invitations, newest first. */
export function pendingIncoming(
  incoming: readonly InvitationSummaryDto[],
): InvitationSummaryDto[] {
  return incoming
    .filter((i) => i.status === "pending")
    .sort(
      (a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0),
    );
}

/**
 * The two rows under your header (design §6.1 item 3; `p3s-me-*`; RD-B-20,
 * RD-B-49), one grouped card:
 *
 * - **Friend requests** (user-plus tile): the first two requesters named
 *   ("Tess Ng and Ben", "Tess Ng, Ben and 1 more") and a badge; with none
 *   waiting, "Friends · No requests waiting" and no badge. Opens Friends.
 * - **Shared with me** (inbox tile): the newest pending invitation's title
 *   and sender, and a badge; with none, "Nothing waiting". Opens Shared.
 *
 * Both keep their destinations and the tour's `more-friends` and
 * `more-shared` anchors whatever they say. A badge is spoken after the
 * title ("2 new").
 */
export function InboxRows({
  data,
  onFriends,
  onShared,
}: {
  data: InboxData;
  onFriends: () => void;
  onShared: () => void;
}) {
  const requestTotal =
    data.requests === null
      ? null
      : (data.counts?.incomingRequests ?? data.requests.length);
  const hasRequests = (requestTotal ?? data.counts?.incomingRequests ?? 0) > 0;
  const friendsTitle = hasRequests
    ? PROFILE_COPY.friendRequests
    : PROFILE_COPY.friendsRow;
  const friendsSubtitle =
    data.requests === null || requestTotal === null
      ? undefined
      : hasRequests
        ? PROFILE_COPY.requestNames(
            data.requests.map(personName),
            requestTotal,
          ) || undefined
        : PROFILE_COPY.noRequests;
  const friendsBadge = badgeText(requestTotal);

  const pendingTotal =
    data.pending === null
      ? null
      : (data.counts?.pendingInvitations ?? data.pending.length);
  const newest = data.pending?.[0] ?? null;
  const sharedSubtitle =
    data.pending === null
      ? undefined
      : newest
        ? PROFILE_COPY.sharedNewest(newest.title, personName(newest.person))
        : PROFILE_COPY.nothingWaiting;
  const sharedBadge = badgeText(pendingTotal);

  const spoken = (
    title: string,
    subtitle: string | undefined,
    badge: number | null,
  ) =>
    [
      title,
      badge && badge > 0 ? PROFILE_COPY.badgeLabel(badge) : null,
      subtitle,
    ]
      .filter(Boolean)
      .join(", ");

  return (
    <GroupedList>
      <ProfileRow
        testID="inbox-friends"
        iconTile={icons.addFriend.sf}
        title={friendsTitle}
        subtitle={friendsSubtitle}
        trailing={friendsBadge ? <CountBadge text={friendsBadge} /> : null}
        tourAnchor="more-friends"
        accessibilityLabel={spoken(friendsTitle, friendsSubtitle, requestTotal)}
        onPress={onFriends}
      />
      <ProfileRow
        testID="inbox-shared"
        iconTile={icons.sharedInbox.sf}
        title={SOCIAL_COPY.sharedWithMe}
        subtitle={sharedSubtitle}
        trailing={sharedBadge ? <CountBadge text={sharedBadge} /> : null}
        tourAnchor="more-shared"
        accessibilityLabel={spoken(
          SOCIAL_COPY.sharedWithMe,
          sharedSubtitle,
          pendingTotal,
        )}
        onPress={onShared}
      />
    </GroupedList>
  );
}
