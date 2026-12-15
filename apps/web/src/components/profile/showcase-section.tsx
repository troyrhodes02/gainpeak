import { CalendarCheck, Layers, Trophy } from "lucide-react";
import type { ShowcaseDto } from "@overload/shared/contracts/visibility";
import { VISIBILITY_COPY } from "@overload/shared/profile/visibility-copy";
import { IconTile } from "@/components/layered/grouped-list";
import { cn } from "@/lib/utils";

/**
 * The showcase (Overload 2.0 C, spec §7.3, §10.2; design §4, §6.2, §6.3,
 * §10; `p3s-friendOptIn-*`'s layout, cut as design §14 records): exactly the
 * server's `ShowcaseDto` and nothing else, drawn the same way for a friend
 * and for your own preview (design principle 4). It reads only the DTO's
 * keys, each named here: `recentBests[].exerciseName`, `workoutCount` and
 * `currentBlock.week` / `.weeks` (README OD-16). No weight, reps, date, gym,
 * block name or link is ever drawn: the tiles show "New best set" and the
 * lift's name, the rows a week and a count, and nothing opens (the friend's
 * pages are theirs alone). A category the DTO omits is simply not drawn, so
 * a category that is off and one with nothing to show look the same
 * (RD-C-10). The caller decides when there is nothing at all
 * (`isShowcaseEmpty`) and draws no section then.
 *
 * Tiles: two columns on a phone (one at 200 % zoom), four across when
 * `wideTiles` and the section itself is at least 42rem wide (a container
 * query, not the viewport: from 1024 px a friend's profile sits in a pane
 * beside the list, which is ~324 px at 1024 and ~740 px at 1440; RD-C-91).
 * Each tile and row is read as one sentence (design §10); the glyphs are
 * hidden.
 */
export function ShowcaseSection({
  showcase,
  wideTiles = false,
}: {
  showcase: ShowcaseDto;
  wideTiles?: boolean;
}) {
  const bests = showcase.recentBests ?? [];
  const block = showcase.currentBlock;
  const count = showcase.workoutCount;
  const rows = block !== undefined || count !== undefined;
  return (
    <div data-testid="showcase" className="@container grid gap-2.5">
      {bests.length > 0 ? (
        <div className="grid gap-2">
          <ul
            data-testid="showcase-bests"
            className={cn(
              "grid grid-cols-1 gap-2.5 min-[340px]:grid-cols-2",
              wideTiles && "@2xl:grid-cols-4",
            )}
          >
            {bests.map((b) => (
              <li
                key={b.exerciseName}
                data-testid="showcase-best"
                className="layered-card grid min-h-[84px] content-start gap-1.5 rounded-panel px-3.5 py-3 text-card-foreground"
              >
                <span className="sr-only">
                  {VISIBILITY_COPY.bestSpoken(b.exerciseName)}
                </span>
                <span
                  aria-hidden
                  className="flex items-center gap-1.5 text-[13px] leading-[18px] font-semibold text-record-text"
                >
                  <Trophy strokeWidth={2} className="size-3.5 shrink-0" />
                  {VISIBILITY_COPY.newBestSet}
                </span>
                <span
                  aria-hidden
                  title={b.exerciseName}
                  className="line-clamp-2 text-[17px] leading-[22px] font-semibold break-words"
                >
                  {b.exerciseName}
                </span>
              </li>
            ))}
          </ul>
          <p
            aria-hidden
            className="px-1 text-[13px] leading-[18px] text-text-secondary"
          >
            {VISIBILITY_COPY.bestsWindow}
          </p>
        </div>
      ) : null}
      {rows ? (
        <ul className="layered-card overflow-hidden rounded-card p-0 text-card-foreground [&>li+li]:border-t [&>li+li]:border-edge">
          {block !== undefined ? (
            <ShowcaseRow
              testId="showcase-block"
              icon={Layers}
              title={VISIBILITY_COPY.blockWeek(block.week, block.weeks)}
              subtitle={VISIBILITY_COPY.currentBlock}
              spoken={VISIBILITY_COPY.blockSpoken(block.week, block.weeks)}
            />
          ) : null}
          {count !== undefined ? (
            <ShowcaseRow
              testId="showcase-count"
              icon={CalendarCheck}
              title={VISIBILITY_COPY.workoutCount(count)}
              subtitle={VISIBILITY_COPY.finishedBeforeToday}
              spoken={VISIBILITY_COPY.countSpoken(count)}
            />
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}

/** A showcase row (design §4): an icon tile, a title and a subtitle; it opens nothing. */
function ShowcaseRow({
  testId,
  icon,
  title,
  subtitle,
  spoken,
}: {
  testId: string;
  icon: typeof Layers;
  title: string;
  subtitle: string;
  spoken: string;
}) {
  return (
    <li
      data-testid={testId}
      className="flex min-h-[60px] items-center gap-3 px-4 py-2"
    >
      <span className="sr-only">{spoken}</span>
      <IconTile icon={icon} />
      <span aria-hidden className="grid min-w-0 flex-1 gap-0.5">
        <span className="text-base leading-[22px] font-semibold tabular-nums">
          {title}
        </span>
        <span className="text-[13px] leading-[18px] text-text-secondary">
          {subtitle}
        </span>
      </span>
    </li>
  );
}

/** The section's shape while it loads (design §6.2, §8): two tiles. */
export function ShowcaseSkeleton() {
  return (
    <div
      aria-busy="true"
      data-testid="showcase-loading"
      className="grid grid-cols-1 gap-2.5 min-[340px]:grid-cols-2"
    >
      {[0, 1].map((k) => (
        <span
          key={k}
          aria-hidden
          className="h-[84px] rounded-panel bg-surface-inset"
        />
      ))}
    </div>
  );
}
