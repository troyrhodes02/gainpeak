import Link from "next/link";
import { Layers } from "lucide-react";
import type { MesocycleSummaryDto } from "@overload/shared/contracts/plan";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { blockMetaLine } from "@overload/shared/profile/blocks";
import { PLAN_LIBRARY_ANCHOR } from "@overload/shared/plan/library";
import { GroupedList, IconTile, Row } from "@/components/layered/grouped-list";
import { Tag } from "@/components/layered/tag";
import { Button } from "@/components/ui/button";

/**
 * One block (design §6.4; `p3w-dProfile-*`): the layers tile, the name, its
 * meta line ("Week 4 of 6 · Upper/lower · 4 sessions", RD-B-48), a neutral
 * status tag and a chevron. Opens the block on Plan.
 */
export function BlockRow({
  block,
  todayIso,
  finishedWorkouts,
}: {
  block: MesocycleSummaryDto;
  todayIso: string;
  /** Finished workouts in this block; undefined when the summary failed. */
  finishedWorkouts: number | undefined;
}) {
  const tag =
    PROFILE_COPY.blockTags[
      block.status === "active"
        ? "active"
        : block.status === "draft"
          ? "draft"
          : "archived"
    ];
  return (
    <Row
      href={`/plan/${block.id}`}
      lead={<IconTile icon={Layers} />}
      title={block.name}
      subtitle={blockMetaLine(block, todayIso, finishedWorkouts)}
      trail={<Tag tone="neutral">{tag}</Tag>}
    />
  );
}

/** The Plan Library on the web, where View all blocks lands (RD-E-72). */
export const ALL_BLOCKS_HREF = `/plan#${PLAN_LIBRARY_ANCHOR}`;

/**
 * The Blocks list (design §6.4): one grouped card, or "No blocks yet." with
 * Build a block. `blockWorkouts` is the summary's finished workouts per
 * block; null when the summary failed, so an archived line leaves its count
 * out rather than show a zero.
 *
 * GainPeak 2.0 E5b (PROFILE-01; design.md §10.4; RD-E-72, RD-E-78): on You
 * it holds at most three blocks (the active one, then the most recently
 * changed) and ends with a quiet **View all blocks ›** row to the Plan
 * Library, which pages every block (`viewAll`).
 */
export function BlocksList({
  blocks,
  todayIso,
  blockWorkouts,
  viewAll = false,
}: {
  blocks: readonly MesocycleSummaryDto[];
  todayIso: string;
  blockWorkouts: Record<string, number> | null;
  /** End with View all blocks (You's compact section). */
  viewAll?: boolean;
}) {
  if (blocks.length === 0) {
    return (
      <div className="grid justify-items-center gap-3.5 px-2 py-7 text-center">
        <p className="text-sm leading-5 text-text-secondary">
          {PROFILE_COPY.blocksEmpty}
        </p>
        <Button asChild size="sm">
          <Link href="/plan">{PROFILE_COPY.buildBlock}</Link>
        </Button>
      </div>
    );
  }
  return (
    <GroupedList>
      {blocks.map((b) => (
        <BlockRow
          key={b.id}
          block={b}
          todayIso={todayIso}
          finishedWorkouts={
            blockWorkouts === null ? undefined : (blockWorkouts[b.id] ?? 0)
          }
        />
      ))}
      {viewAll ? (
        <Row
          href={ALL_BLOCKS_HREF}
          title={PROFILE_COPY.viewAllBlocks}
          titleClassName="text-accent-text"
        />
      ) : null}
    </GroupedList>
  );
}
