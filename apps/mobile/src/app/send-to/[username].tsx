import { useLocalSearchParams } from "expo-router";
import { usernameParam } from "@overload/shared/social/validate";
import { SendPickerScreen } from "../../social/SendPickerScreen";

/**
 * Overload 2.0 B S1: Send a workout to one person, a sheet over their
 * profile (spec §11.1; RD-B-119). A malformed username is the not-found
 * state, as on the profile.
 */
export default function SendToRoute() {
  const { username } = useLocalSearchParams<{ username: string }>();
  return (
    <SendPickerScreen username={usernameParam(String(username ?? "")) ?? ""} />
  );
}
