import type { WeightUnit } from "@overload/shared/units/weight-unit";
import type { SuggestedLoadDto } from "@overload/shared/progression/types";
import { suggestedLoadLabel } from "@overload/shared/progression/suggested-load";

/**
 * The display-only suggested working load (spec §7; design §SuggestedLoad). A
 * `+5` hint on a Progress call, or the 90% scheduled-deload load. It is advice,
 * never applied; it never pre-fills set entry. Renders nothing when there is no
 * working-weight context (R31, R36, R28).
 */
export function SuggestedLoad({
  suggestion,
  unit,
}: {
  suggestion: SuggestedLoadDto;
  /** Weight Units: the hint reads in the account's unit ("Try 102.5 kg"). */
  unit: WeightUnit;
}) {
  const label = suggestedLoadLabel(suggestion, unit);
  if (!label) return null;
  return (
    <span className="text-sm tabular-nums text-muted-foreground">{label}</span>
  );
}
