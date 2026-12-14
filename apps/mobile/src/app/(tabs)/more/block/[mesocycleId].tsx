import { useLocalSearchParams } from "expo-router";
import { BlockScreen } from "../../../../plan/BlockScreen";

/**
 * L2 Block in the You stack (Overload 2.0 B design §6.4, §7): a block opened
 * from your profile's Blocks tab or a finished-block achievement, so Back
 * returns to You.
 */
export default function YouBlockRoute() {
  const { mesocycleId } = useLocalSearchParams<{ mesocycleId: string }>();
  return <BlockScreen mesocycleId={String(mesocycleId)} stack="more" />;
}
