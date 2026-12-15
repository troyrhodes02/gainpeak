import { useLocalSearchParams } from "expo-router";
import {
  isSectionParam,
  SHOWN_TO_FRIENDS_SECTION,
} from "../../../profile/showcase-links";
import { MyProfileScreen } from "../../../social/MyProfileScreen";

/**
 * Pitch 27B N2 My profile (public fields and privacy), pushed from More.
 * Overload 2.0 C: `?section=shown-to-friends` opens it at Shown to friends
 * (You's "Change" and "Choose what friends see").
 */
export default function Route() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  return (
    <MyProfileScreen
      toShownToFriends={isSectionParam(section, SHOWN_TO_FRIENDS_SECTION)}
    />
  );
}
