/**
 * Pins `Date` (and only `Date`) to `at`, then lets it run on in real time, so
 * a write the code stamps "now" lands where a test needs it whatever today's
 * date is. Timers, microtasks and the database are untouched. Undo with
 * `jest.useRealTimers()`.
 *
 * Overload 2.0 A5 (OVE-366): the invitation's cutover is a release-note date
 * that is re-dated at Production, so its tests never rely on "now" being on
 * either side of it.
 */
export function pinDateTo(at: Date): void {
  jest.useFakeTimers({
    now: at,
    advanceTimers: true,
    doNotFake: [
      "hrtime",
      "nextTick",
      "performance",
      "queueMicrotask",
      "requestAnimationFrame",
      "cancelAnimationFrame",
      "requestIdleCallback",
      "cancelIdleCallback",
      "setImmediate",
      "clearImmediate",
      "setInterval",
      "clearInterval",
      "setTimeout",
      "clearTimeout",
    ],
  });
}

/*
 * Overload 2.0 C (review N6): a test that builds "today"-relative data and
 * then reads it must not straddle UTC midnight. `pinRunDay` pins `Date` to
 * noon UTC of the day the test starts (time still runs on from there), and
 * returns that day; a helper that pins a past instant for a write calls
 * `resumeRunDay` afterwards, which returns to the run day's noon instead of
 * the real clock. `releaseRunDay` ends it (call it in afterEach).
 */
let runDayNoon: Date | null = null;

export function pinRunDay(): string {
  const day = new Date().toISOString().slice(0, 10);
  runDayNoon = new Date(`${day}T12:00:00.000Z`);
  pinDateTo(runDayNoon);
  return day;
}

export function resumeRunDay(): void {
  if (runDayNoon) pinDateTo(runDayNoon);
  else jest.useRealTimers();
}

export function releaseRunDay(): void {
  runDayNoon = null;
  jest.useRealTimers();
}
