import type { WeightDto } from "@overload/shared/contracts/units";
import { formatStoredWeightWithUnit } from "@overload/shared/units/format";
import { cn } from "@/lib/utils";

/**
 * "Logged as 225 lb" (A4c design Screen 4; GainPeak preview §5): under a
 * weight field that shows a saved set in the other unit, how it was
 * entered. Shown only while the field still reads the stored weight; the
 * field names it in `aria-describedby` through `id`.
 */
export function LoggedAsLine({
  id,
  stored,
  className,
}: {
  id: string;
  stored: WeightDto;
  className?: string;
}) {
  return (
    <p
      id={id}
      className={cn("text-[13px] text-text-secondary tabular-nums", className)}
    >
      Logged as {formatStoredWeightWithUnit(stored[stored.unit], stored.unit)}
    </p>
  );
}
