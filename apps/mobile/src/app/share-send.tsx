import { useLocalSearchParams } from "expo-router";
import { usernameParam } from "@overload/shared/social/validate";
import { SendInOverloadScreen } from "../social/SendInOverloadScreen";

/**
 * Pitch 27B N6: Send in Overload (a modal over the share modal). Overload
 * 2.0 B (spec §11.1): an optional `to` opens it straight on the shipped
 * confirmation for that username, from a person's Send a workout sheet.
 * Without `to` (every link 1.0.0 (2–5) opens) it is unchanged.
 */
export default function ShareSendRoute() {
  const { kind, id, title, to } = useLocalSearchParams<{
    kind?: string;
    id?: string;
    title?: string;
    to?: string;
  }>();
  return (
    <SendInOverloadScreen
      kind={kind === "structure" || kind === "block" ? kind : "template"}
      id={String(id ?? "")}
      title={String(title ?? "this workout")}
      to={to === undefined ? null : usernameParam(String(to))}
    />
  );
}
