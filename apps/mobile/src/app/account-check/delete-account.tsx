import { Linking } from "react-native";
import { useAppConfig } from "../../api/queries";
import { DeleteAccountScreen } from "../../account/DeleteAccountScreen";
import { ACCOUNT_CHECK_HOME } from "../../eligibility/AccountCheckScreen";

/**
 * Launch readiness (GAIN-376): deletion stays reachable from the account
 * check (the server exempts it from the gate). Help isn't reachable there,
 * so Contact support writes to the support address.
 */
export default function Route() {
  const address = useAppConfig().data?.supportEmail ?? null;
  return (
    <DeleteAccountScreen
      exportHref={`${ACCOUNT_CHECK_HOME}/export`}
      onContact={
        address ? () => void Linking.openURL(`mailto:${address}`) : undefined
      }
    />
  );
}
