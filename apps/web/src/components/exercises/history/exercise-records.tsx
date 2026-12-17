import type {
  ExerciseRecordsDto,
  RecordSetDto,
} from "@overload/shared/progression/history-types";
import { ChevronRight } from "lucide-react";
import { loadValueIn, weightValueIn } from "@overload/shared/units/dto";
import {
  formatStoredWeight,
  storedWeightSpoken,
  unitLabel,
  unitSpoken,
} from "@overload/shared/units/format";
import type { WeightUnit } from "@overload/shared/units/weight-unit";
import { RecordTile } from "@/components/layered/record-tile";
import { Pagination } from "@/components/layered/pagination";
import {
  DEFAULT_PAGE_SIZE,
  slicePage,
} from "@overload/shared/pagination/pager";

/**
 * The records of one scope (Exercise History design §4.3; Overload 2.0 A4
 * design §6 H5, RD-A4-10): four record tiles — Best set, Best e1RM (an
 * estimate, and says so), Heaviest weight, and Rep records as a count with
 * its load range — then "All rep records" for the full frontier table. A
 * record is never a reward: no tag colour, badge or "new" marker (AC-3). On
 * Free the withheld tiles say "Part of Pro" and render no number. Tiles sit
 * two across, four across from 1024 px.
 *
 * A tile is locked only from a resolved read, where a null Best e1RM or Rep
 * records means withheld (RD-A6-6). With `planUnknown` (Overload 2.0 A6,
 * RD-A6-48) the plan was never checked, so neither Pro tile is drawn: Best
 * set and Heaviest weight stay, and nothing reads "Part of Pro".
 *
 * Weight Units (A4c design Screen 7): every weight and the e1RM read in the
 * account's unit, from the server's per-unit fields. Records are still found
 * on the canonical pounds, so the same sets are records in either unit.
 */
export function ExerciseRecords({
  records,
  scopeName,
  planUnknown = false,
  recordsPage = null,
  recordsHref,
  unit,
}: {
  records: ExerciseRecordsDto;
  /** The account's unit. */
  unit: WeightUnit;
  /** The gym, for a machine or cable; null otherwise. */
  scopeName: string | null;
  /** The page could not check the plan: no Pro tile is drawn (RD-A6-48). */
  planUnknown?: boolean;
  /**
   * GainPeak 2.0 E5a (RD-E-75): the rep-record page asked for
   * (`?recordsPage=`); null for none. The tiles count every record; only the
   * table pages, ten rows at a time. The frontier is capped at
   * REP_RECORDS_MAX (6), so today it is always one page and no pager shows.
   */
  recordsPage?: number | null;
  /** The URL of a rep-record page (keeps the page's other parameters). */
  recordsHref?: (page: number) => string;
}) {
  const heading = (
    <h2
      id="records-heading"
      className="px-1 text-[17px] leading-[22px] font-medium tracking-[-0.01em] text-foreground"
    >
      Records
      {scopeName ? <span> · {scopeName}</span> : null}
    </h2>
  );
  const footnote = (
    <p className="px-1 text-[13px] text-text-secondary">
      Working sets of finished workouts. Deload weeks don&apos;t count.
    </p>
  );

  if (records.kind === "bodyweight") {
    return (
      <section aria-labelledby="records-heading" className="grid gap-2">
        {heading}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <RecordTile
            label="Most reps in a set"
            value={records.mostReps.reps}
            unit="reps"
            note={records.mostReps.dateLabel}
            spoken={`Most reps in a set, ${records.mostReps.reps} reps, ${records.mostReps.dateLabel}`}
          />
        </div>
        {footnote}
      </section>
    );
  }

  const { bestSet, heaviest, bestE1rm, repRecords } = records;
  const repPage = repRecords
    ? slicePage(repRecords, recordsPage, DEFAULT_PAGE_SIZE)
    : null;
  // The load range, ordered on the canonical pounds and printed in `unit`.
  const sorted = [...(repRecords ?? [])].sort(
    (a, b) => a.weightLbs - b.weightLbs,
  );
  const lightest = sorted[0];
  const heaviestRecord = sorted[sorted.length - 1];
  const inUnit = (r: RecordSetDto) =>
    formatStoredWeight(weightValueIn(r, unit));
  const range =
    !lightest || !heaviestRecord
      ? null
      : lightest.weightLbs === heaviestRecord.weightLbs
        ? `at ${inUnit(lightest)} ${unitLabel(unit)}`
        : `${inUnit(lightest)}–${inUnit(heaviestRecord)} ${unitLabel(unit)}`;
  const e1rm =
    bestE1rm === null
      ? null
      : loadValueIn(bestE1rm, records.bestE1rmByUnit, unit);
  const spokenSet = (set: RecordSetDto) =>
    `${storedWeightSpoken(weightValueIn(set, unit), unit)} for ${set.reps}`;
  return (
    <section aria-labelledby="records-heading" className="grid gap-2">
      {heading}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <RecordTile
          label="Best set"
          value={<SetText set={bestSet} unit={unit} />}
          unit={unitLabel(unit)}
          note={bestSet.dateLabel}
          spoken={`Best set, ${spokenSet(bestSet)}, ${bestSet.dateLabel}`}
        />
        {planUnknown ? null : (
          <RecordTile
            label="Best e1RM · estimate"
            locked={bestE1rm === null}
            value={e1rm ?? undefined}
            unit={unitLabel(unit)}
            note={
              <>
                from <SetText set={bestSet} unit={unit} />
              </>
            }
            spoken={`Best e1RM, an estimate, ${e1rm === null ? "" : unitSpoken(e1rm, unit)}, from ${formatStoredWeight(weightValueIn(bestSet, unit))} for ${bestSet.reps}`}
          />
        )}
        <RecordTile
          label="Heaviest weight"
          value={<SetText set={heaviest} unit={unit} />}
          note={heaviest.dateLabel}
          spoken={`Heaviest weight, ${spokenSet(heaviest)}, ${heaviest.dateLabel}`}
        />
        {planUnknown ? null : (
          <RecordTile
            label="Rep records"
            locked={repRecords === null}
            value={repRecords?.length}
            note={range}
            spoken={`Rep records, ${repRecords?.length ?? 0}${range ? `, ${range}` : ""}`}
          />
        )}
      </div>
      {/* The rep-record frontier is Pro (null when withheld on Free). */}
      {!planUnknown && repRecords !== null && repRecords.length > 0 ? (
        <details
          className="layered-card group rounded-card"
          open={recordsPage !== null || undefined}
        >
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-card px-4 text-[15px] font-semibold text-accent-text [&::-webkit-details-marker]:hidden">
            All rep records
            <ChevronRight
              aria-hidden
              className="size-4 transition-transform group-open:rotate-90 motion-reduce:transition-none"
            />
          </summary>
          <div className="px-4 pb-3">
            <table className="w-full text-[15px] tabular-nums">
              <caption className="pb-1 text-left text-[13px] text-text-secondary">
                Rep records · most reps at this weight or heavier
              </caption>
              <thead>
                <tr className="text-[13px] text-text-secondary">
                  <th scope="col" className="pb-0.5 text-left font-normal">
                    Weight
                  </th>
                  <th scope="col" className="pb-0.5 text-right font-normal">
                    Reps
                  </th>
                  <th scope="col" className="pb-0.5 text-right font-normal">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody>
                {(repPage?.items ?? []).map((r) => (
                  <tr
                    key={`${r.weightLbs}-${r.reps}`}
                    className="border-t border-edge"
                  >
                    <td className="py-2">
                      {inUnit(r)} {unitLabel(unit)}
                    </td>
                    <td className="py-2 text-right">{r.reps}</td>
                    <td className="py-2 text-right text-[13px] text-text-secondary">
                      {r.dateLabel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {repPage && recordsHref ? (
              <Pagination
                meta={repPage}
                label="Rep record pages"
                hrefFor={recordsHref}
              />
            ) : null}
          </div>
        </details>
      ) : null}
      {footnote}
    </section>
  );
}

function SetText({ set, unit }: { set: RecordSetDto; unit: WeightUnit }) {
  return (
    <>
      {formatStoredWeight(weightValueIn(set, unit))} × {set.reps}
    </>
  );
}
