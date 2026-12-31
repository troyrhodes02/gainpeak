import { ExportScreen } from "../../account/ExportScreen";

/**
 * Launch readiness (GAIN-376): the export stays reachable from the account
 * check (the server exempts it from the gate).
 */
export default function Route() {
  return <ExportScreen />;
}
