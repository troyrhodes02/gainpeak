/**
 * @jest-environment jsdom
 */
/**
 * GainPeak 2.0 E6 (RD-E-80): the web tour looks for a step's target when
 * the page changes, not on a fixed timer, and gives up after a bounded wait
 * so a missing target is skipped rather than waited on forever.
 */
import { TOUR_FALLBACK_CHECK_MS, findNow, waitForTarget } from "@/lib/tour/dom";
import type { TourStep } from "@/lib/tour/steps";

const step: TourStep = {
  id: "plan",
  route: "/plan",
  targets: [{ anchor: "page-plan" }],
  title: "Plan",
  body: "Your plan.",
};

beforeAll(() => {
  // jsdom has no layout: every element is "on screen".
  jest
    .spyOn(Element.prototype, "getBoundingClientRect")
    .mockImplementation(
      () => ({ top: 0, left: 0, width: 10, height: 10 }) as DOMRect,
    );
});
afterEach(() => {
  document.body.innerHTML = "";
  window.history.pushState(null, "", "/");
});

function addTarget() {
  const h = document.createElement("h1");
  h.setAttribute("data-tour", "page-plan");
  document.body.appendChild(h);
  return h;
}

describe("findNow", () => {
  it("needs the step's route and an available target", () => {
    addTarget();
    expect(findNow(step)).toBeNull(); // wrong route
    window.history.pushState(null, "", "/plan");
    expect(findNow(step)).toMatchObject({ anchor: "page-plan" });
  });

  it("a note needs only its route", () => {
    window.history.pushState(null, "", "/plan");
    expect(findNow({ ...step, kind: "note", targets: [] })).toEqual({
      note: true,
      body: "Your plan.",
    });
  });
});

describe("waitForTarget", () => {
  it("answers at once when the target is already there", async () => {
    window.history.pushState(null, "", "/plan");
    const el = addTarget();
    const found = await waitForTarget(step, {
      timeoutMs: 5000,
      signal: new AbortController().signal,
    });
    expect(found).toMatchObject({ el });
  });

  it("finds a target that mounts later on the next frame after the DOM changes, well before the safety-net check", async () => {
    window.history.pushState(null, "", "/plan");
    const started = Date.now();
    const pending = waitForTarget(step, {
      timeoutMs: 5000,
      signal: new AbortController().signal,
    });
    setTimeout(addTarget, 5);
    const found = await pending;
    expect(found).not.toBeNull();
    expect(Date.now() - started).toBeLessThan(TOUR_FALLBACK_CHECK_MS);
  });

  it("gives up after the bounded wait when the target never appears", async () => {
    jest.useFakeTimers();
    try {
      window.history.pushState(null, "", "/plan");
      let result: unknown = "pending";
      void waitForTarget(step, {
        timeoutMs: 5000,
        signal: new AbortController().signal,
      }).then((r) => {
        result = r;
      });
      await jest.advanceTimersByTimeAsync(4999);
      expect(result).toBe("pending");
      await jest.advanceTimersByTimeAsync(2);
      expect(result).toBeNull();
      // Nothing is left running.
      expect(jest.getTimerCount()).toBe(0);
    } finally {
      jest.useRealTimers();
    }
  });

  it("an abort answers null at once and stops looking", async () => {
    window.history.pushState(null, "", "/plan");
    const controller = new AbortController();
    const pending = waitForTarget(step, {
      timeoutMs: 5000,
      signal: controller.signal,
    });
    controller.abort();
    expect(await pending).toBeNull();
  });
});
