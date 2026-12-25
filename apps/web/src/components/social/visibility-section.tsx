"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import { setVisibilityAction } from "@/app/(app)/settings/privacy/actions";
import type { VisibilitySettingsDto } from "@overload/shared/contracts/visibility";
import type { ProfileVisibilityValue } from "@overload/shared/enums";
import {
  SETTINGS_KEY,
  SHOWCASE_CATEGORIES,
  type ShowcaseCategory,
} from "@overload/shared/profile/showcase";
import { VISIBILITY_COPY } from "@overload/shared/profile/visibility-copy";
import {
  VisibilityRows,
  type VisibilityRowState,
  type VisibilityValues,
} from "./visibility-rows";

/** How long "Saved" stays under a row (design §6.1). */
export const SAVED_MS = 2000;

function toValues(settings: VisibilitySettingsDto): VisibilityValues {
  return Object.fromEntries(
    SHOWCASE_CATEGORIES.map((c) => [c, settings[SETTINGS_KEY[c]]]),
  ) as VisibilityValues;
}

/**
 * Shown to friends, live (Overload 2.0 C, spec §8.7, §10.2; design §6.1,
 * §8; RD-C-25, RD-C-54). Choosing a segment saves that one category at once
 * through `setVisibilityAction` (the account is the auth session's, never
 * this island's): the segment moves at once and the row reads "Saving…"
 * with its control busy, so one row's writes can never overtake each other;
 * then "Saved" for 2 s, written to the row's status region. A failed save
 * (refused, or the request itself failing) moves that segment back to the
 * value last stored and shows the banner. Each row is its own write; only
 * the row's own answer moves the row, so one save never undoes another
 * row's choice. It starts from the server's values only (`initial`); it
 * never renders from a guessed state.
 */
export function VisibilitySection({
  initial,
}: {
  initial: VisibilitySettingsDto;
}) {
  const [values, setValues] = useState<VisibilityValues>(() =>
    toValues(initial),
  );
  const [rows, setRows] = useState<
    Partial<Record<ShowcaseCategory, VisibilityRowState>>
  >({});
  const [spoken, setSpoken] = useState<
    Partial<Record<ShowcaseCategory, string>>
  >({});
  const [failed, setFailed] = useState(false);
  // What the server last confirmed, per row: where a failed save returns.
  const stored = useRef<VisibilityValues>(toValues(initial));
  // Rows with a save in flight, read synchronously so a second choice in
  // the same tick is refused too (RD-C-54).
  const pending = useRef(new Set<ShowcaseCategory>());
  const timers = useRef(
    new Map<ShowcaseCategory, ReturnType<typeof setTimeout>>(),
  );
  useEffect(() => {
    const all = timers.current;
    return () => all.forEach((t) => clearTimeout(t));
  }, []);

  function setRow(c: ShowcaseCategory, state: VisibilityRowState | null) {
    setRows((r) => {
      const next = { ...r };
      if (state) next[c] = state;
      else delete next[c];
      return next;
    });
  }

  function choose(c: ShowcaseCategory, value: ProfileVisibilityValue) {
    if (pending.current.has(c) || value === values[c]) return;
    pending.current.add(c);
    const t = timers.current.get(c);
    if (t) clearTimeout(t);
    setValues((v) => ({ ...v, [c]: value }));
    setRow(c, "saving");
    setFailed(false);
    startTransition(async () => {
      let saved: ProfileVisibilityValue | null = null;
      try {
        const r = await setVisibilityAction(c, value);
        if (r.ok) saved = r.data[SETTINGS_KEY[c]];
      } catch {
        saved = null; // the request itself failed (offline, server down)
      }
      pending.current.delete(c);
      if (saved) {
        stored.current = { ...stored.current, [c]: saved };
        const confirmed = saved;
        setValues((v) => ({ ...v, [c]: confirmed }));
        setSpoken((s) => ({
          ...s,
          [c]: VISIBILITY_COPY.savedSpoken(
            VISIBILITY_COPY.rows[c].title,
            confirmed,
          ),
        }));
        setRow(c, "saved");
        timers.current.set(
          c,
          setTimeout(() => setRow(c, null), SAVED_MS),
        );
      } else {
        const back = stored.current[c];
        setValues((v) => ({ ...v, [c]: back }));
        setRow(c, null);
        setFailed(true);
      }
    });
  }

  return (
    <VisibilityRows
      values={values}
      rows={rows}
      spoken={spoken}
      failed={failed}
      onChoose={choose}
    />
  );
}
