import "server-only";
import { unstable_rethrow } from "next/navigation";

/**
 * Overload 2.0 B — your profile's reads (spec §10.1; design §8; RD-B-32).
 * Each read on You fails on its own: the page shows that part's line with
 * Retry and renders every other part. Framework control flow (a redirect,
 * not-found, a dynamic-rendering bailout) is rethrown, never swallowed.
 */

/** A read's outcome: its value, or that it failed. */
export type Settled<T> = { ok: true; value: T } | { ok: false };

/** The fixed name of a read in the log line; never an id or a value. */
export type ProfileRead =
  | "social"
  | "summary"
  | "library"
  | "friends"
  | "invitations"
  | "counts"
  // You's four recent finished workouts (GainPeak 2.0 E5b, RD-E-78).
  | "workouts"
  // Friends and a person's profile (B PR 4).
  | "person"
  | "sources"
  // Overload 2.0 C: your settings, your preview and a friend's showcase.
  | "visibility"
  | "showcase"
  | "personShowcase";

/** An error's class name, reduced to identifier characters (never a message). */
function errorName(error: unknown): string {
  const name = error instanceof Error ? error.name : "";
  return /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(name) ? name : "Error";
}

/**
 * Runs one read. A failure logs `[o2b] read <name> <error name>` (never the
 * account, an id, a URL, an email or the error's message: CLAUDE.md
 * personal data) and settles as `{ ok: false }`.
 */
export async function settle<T>(
  read: ProfileRead,
  run: Promise<T>,
): Promise<Settled<T>> {
  try {
    return { ok: true, value: await run };
  } catch (error) {
    unstable_rethrow(error);
    console.error(`[o2b] read ${read} ${errorName(error)}`);
    return { ok: false };
  }
}
