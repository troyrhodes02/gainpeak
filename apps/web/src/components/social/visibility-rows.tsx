"use client";

import { useId, type ReactNode } from "react";
import { ShieldCheck } from "lucide-react";
import type { ProfileVisibilityValue } from "@overload/shared/enums";
import {
  SHOWCASE_CATEGORIES,
  type ShowcaseCategory,
} from "@overload/shared/profile/showcase";
import { VISIBILITY_COPY } from "@overload/shared/profile/visibility-copy";
import { SectionLabel } from "@/components/layered/section-label";
import { SegmentedControl } from "@/components/layered/segmented-control";
import { ProfileNote } from "@/components/profile/notes";
import { ReadFailedLine } from "@/components/profile/read-failed-line";
import {
  SHOWN_TO_FRIENDS_ID,
  WHAT_FRIENDS_SEE_HREF,
  WHAT_FRIENDS_SEE_SIDE_HREF,
} from "@/components/profile/showcase-links";

export type VisibilityValues = Record<ShowcaseCategory, ProfileVisibilityValue>;
/** A row's save: in flight, or just saved ("Saved" for 2 s). */
export type VisibilityRowState = "saving" | "saved";

const SEGMENTS = [
  { key: "only_me", label: VISIBILITY_COPY.onlyMe },
  { key: "friends", label: VISIBILITY_COPY.friends },
] as const;

const isVisibility = (v: string): v is ProfileVisibilityValue =>
  v === "only_me" || v === "friends";

/**
 * SHOWN TO FRIENDS (Overload 2.0 C, spec §10.2; design §6.1, §8, §10;
 * `p3s-states-*` frame 8's layout, cut to the three categories OD-16
 * approved): its own section label and card, outside the shipped form's
 * Save, so nothing reads as waiting for Save (RD-C-25). One row per
 * category in design order, each Only me | Friends (never accent-filled,
 * RD-C-26), with the words saying exactly what a friend would see; the
 * footer note and the link to What friends see. A row with a save in flight
 * is `busy`: its control ignores every choice until the save settles
 * (RD-C-54). The view holds no state and calls nothing: `VisibilitySection`
 * owns the saves, and the gallery draws the states from mock values.
 */
export function VisibilityRows({
  values,
  rows = {},
  spoken = {},
  failed = false,
  onChoose,
  anchor = true,
}: {
  values: VisibilityValues;
  rows?: Partial<Record<ShowcaseCategory, VisibilityRowState>>;
  /** What the status region says after a save, per row (design §10). */
  spoken?: Partial<Record<ShowcaseCategory, string>>;
  /** The last save failed: the banner at the top of the section. */
  failed?: boolean;
  onChoose?: (
    category: ShowcaseCategory,
    value: ProfileVisibilityValue,
  ) => void;
  /** Carries the page's `#shown-to-friends` anchor (the gallery's copies don't). */
  anchor?: boolean;
}) {
  const uid = useId();
  return (
    <VisibilityShell failed={failed} anchor={anchor}>
      <ul
        data-testid="visibility-rows"
        className="layered-card overflow-hidden rounded-card p-0 text-card-foreground [&>li+li]:border-t [&>li+li]:border-edge"
      >
        {VISIBILITY_COPY.rowOrder.map((category) => {
          const { title, help } = VISIBILITY_COPY.rows[category];
          const state = rows[category];
          const helpId = `${uid}-${category}-help`;
          return (
            <li
              key={category}
              data-testid={`visibility-row-${category}`}
              className="grid gap-2.5 px-4 py-3.5 lg:flex lg:items-center lg:gap-6"
            >
              <div className="grid min-w-0 flex-1 gap-0.5">
                <h3 className="text-base leading-[22px] font-semibold">
                  {title}
                </h3>
                <p
                  id={helpId}
                  className="text-[13px] leading-[18px] text-text-secondary"
                >
                  {help}
                </p>
                <p
                  role="status"
                  data-testid={`visibility-status-${category}`}
                  className="text-[13px] leading-[18px] text-text-secondary"
                >
                  {state === "saving" ? (
                    VISIBILITY_COPY.saving
                  ) : state === "saved" ? (
                    <>
                      <span aria-hidden>{VISIBILITY_COPY.saved}</span>
                      <span className="sr-only">
                        {spoken[category] ?? VISIBILITY_COPY.saved}
                      </span>
                    </>
                  ) : null}
                </p>
              </div>
              <SegmentedControl
                mode="radio"
                segments={SEGMENTS}
                value={values[category]}
                label={VISIBILITY_COPY.controlLabel(title)}
                describedBy={helpId}
                busy={state === "saving"}
                onChange={(v) => {
                  if (isVisibility(v)) onChoose?.(category, v);
                }}
                className="w-full shrink-0 lg:w-[240px]"
              />
            </li>
          );
        })}
      </ul>
    </VisibilityShell>
  );
}

/**
 * The section when the settings could not be read (design §6.1, §8): its
 * line with Retry and never a control, so nothing can be turned on from a
 * guessed state (A6 fail closed).
 */
export function VisibilityLoadFailed({ anchor = true }: { anchor?: boolean }) {
  return (
    <VisibilityShell anchor={anchor}>
      <ReadFailedLine
        message={VISIBILITY_COPY.loadFailed}
        testId="visibility-failed"
        className="px-1"
      />
    </VisibilityShell>
  );
}

/** Three rows in shape while the section loads (design §6.1). */
export function VisibilitySkeleton({ anchor = true }: { anchor?: boolean }) {
  return (
    <VisibilityShell anchor={anchor}>
      <div
        aria-busy="true"
        data-testid="visibility-loading"
        className="layered-card grid gap-0 rounded-card p-0"
      >
        {SHOWCASE_CATEGORIES.map((c) => (
          <div key={c} aria-hidden className="grid gap-2.5 px-4 py-3.5">
            <span className="h-[22px] w-32 rounded-md bg-surface-inset" />
            <span className="h-[18px] w-full rounded-md bg-surface-inset" />
            <span className="h-11 w-full rounded-control bg-surface-inset lg:w-[240px]" />
          </div>
        ))}
      </div>
    </VisibilityShell>
  );
}

function VisibilityShell({
  failed = false,
  anchor,
  children,
}: {
  failed?: boolean;
  anchor: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={anchor ? SHOWN_TO_FRIENDS_ID : undefined}
      data-testid="shown-to-friends"
      className="grid scroll-mt-6 gap-2"
    >
      <div className="px-1">
        <SectionLabel>{VISIBILITY_COPY.sectionLabel}</SectionLabel>
      </div>
      {failed ? (
        <p
          role="alert"
          data-testid="visibility-save-failed"
          className="rounded-panel bg-destructive/5 px-3.5 py-3 text-sm leading-5 font-semibold text-destructive-text ring-1 ring-destructive/40 ring-inset"
        >
          {VISIBILITY_COPY.saveFailed}
        </p>
      ) : null}
      {children}
      <ProfileNote
        icon={ShieldCheck}
        strong={VISIBILITY_COPY.footer.strong}
        rest={VISIBILITY_COPY.footer.rest}
        action={{
          label: VISIBILITY_COPY.seeWhatFriendsSee,
          chevron: true,
          href: WHAT_FRIENDS_SEE_HREF,
          wideHref: WHAT_FRIENDS_SEE_SIDE_HREF,
        }}
        testId="visibility-footer"
      />
    </section>
  );
}
