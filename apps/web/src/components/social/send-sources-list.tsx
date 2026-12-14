"use client";

import type { SendSourceItem, SendSources } from "@/lib/profile/send-sources";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { GroupedList, IconTile, Row } from "@/components/layered/grouped-list";
import { SectionLabel } from "@/components/layered/section-label";
import { KIND_ICON } from "@/components/profile/inbox-rows";

const SECTIONS = [
  ["thisBlock", PROFILE_COPY.thisBlocksWorkouts],
  ["recent", PROFILE_COPY.recentWorkouts],
  ["blocks", PROFILE_COPY.blocksSection],
] as const;

/** A source row's key, also its `data-send-source` (focus returns to it). */
export function sourceKey(item: SendSourceItem): string {
  return `${item.kind}:${item.sourceId}`;
}

/** Whether the lifter has anything at all to send. */
export function hasSendSources(s: SendSources): boolean {
  return s.thisBlock.length + s.recent.length + s.blocks.length > 0;
}

/**
 * S1's three sections (Overload 2.0 B, design §6.10; RD-B-60): THIS BLOCK'S
 * WORKOUTS (sent as a workout), RECENT WORKOUTS (sent as the structure) and
 * BLOCKS (sent as a block), each a grouped list of the lifter's own
 * sources; a section with nothing in it is omitted, and with nothing at all,
 * one line. Choosing a row hands it to `onPick`; nothing here sends.
 */
export function SendSourcesList({
  sources,
  onPick,
  disabled = false,
}: {
  sources: SendSources;
  onPick: (item: SendSourceItem) => void;
  disabled?: boolean;
}) {
  if (!hasSendSources(sources)) {
    return (
      <p
        data-testid="nothing-to-send"
        className="px-1 text-sm leading-5 text-text-secondary"
      >
        {PROFILE_COPY.nothingToSend}
      </p>
    );
  }
  return (
    <div className="grid gap-4">
      {SECTIONS.map(([key, title]) =>
        sources[key].length === 0 ? null : (
          <section
            key={key}
            data-testid={`send-section-${key}`}
            className="grid gap-2"
          >
            <div className="px-1">
              <SectionLabel>{title}</SectionLabel>
            </div>
            <GroupedList>
              {sources[key].map((item) => (
                <Row
                  key={sourceKey(item)}
                  data={{ "data-send-source": sourceKey(item) }}
                  onClick={() => onPick(item)}
                  disabled={disabled}
                  lead={<IconTile icon={KIND_ICON[item.kind]} />}
                  title={item.title}
                  subtitle={item.subtitle}
                />
              ))}
            </GroupedList>
          </section>
        ),
      )}
    </div>
  );
}
