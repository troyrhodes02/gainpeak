import FriendsListSlot from "./friends-list-slot";

/** The Friends list beside `/people` itself (GainPeak 2.0 E5b; RD-E-79). */
export default function FriendsListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <FriendsListSlot params={Promise.resolve({})} searchParams={searchParams} />
  );
}
