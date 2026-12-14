import { ProfileScreen } from "../../../profile/ProfileScreen";

/**
 * Y1 You, your profile (Overload 2.0 B spec §11; design §6.1; was Pitch 27C
 * design §3.3 and M1 More): the handle with Help and Settings, your header
 * and counts, Friend requests and Shared with me, and the Highlights ·
 * Blocks · Workouts tabs. The route stays `more`, so links, the tour and
 * navigation state hold.
 */
export default function MoreScreen() {
  return <ProfileScreen />;
}
