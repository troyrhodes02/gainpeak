/**
 * @jest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { ProgressionDemo } from "@/components/marketing/concepts/progression-demo";
import { buildProgressionDemo } from "@/lib/marketing/concepts/progression-demo";

/**
 * GainPeak 2.0 phase F, F2: the LANDING-02 island (concepts.md §5). A native
 * radio group (keyboard, touch and mouse by the browser), every scenario in
 * the markup so CSS can show the checked one without JavaScript, a polite
 * announcement on a switch and never on first render, and the demo-only
 * odometer, which rolls on a switch and not under Reduce Motion.
 */

const demo = buildProgressionDemo();

let reduce = false;
beforeAll(() => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  window.matchMedia = ((query: string) => ({
    matches: query.includes("reduce") ? reduce : false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
});

let root: Root | null = null;
let host: HTMLDivElement;
function mount(variant: "stage" | "compact" | "glass" = "stage") {
  host = document.createElement("div");
  document.body.appendChild(host);
  const r = createRoot(host);
  root = r;
  act(() => r.render(<ProgressionDemo data={demo} variant={variant} />));
}
afterEach(() => {
  if (root) {
    const r = root;
    act(() => r.unmount());
    host.remove();
    root = null;
  }
  reduce = false;
});

const radios = () => [
  ...host.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
];
const live = () => host.querySelector('[aria-live="polite"]')!.textContent;
const choose = (id: string) =>
  act(() => {
    host.querySelector<HTMLInputElement>(`[data-lc-choice="${id}"]`)!.click();
  });

it("server markup holds every scenario, the label and the radios (the no-JS version)", () => {
  const html = renderToStaticMarkup(<ProgressionDemo data={demo} />);
  expect(html.match(/type="radio"/g)).toHaveLength(3);
  expect(html.match(/data-lc-panel="/g)).toHaveLength(3);
  expect(html).toContain("Example — sample numbers, not your data");
  for (const s of demo.scenarios) {
    expect(html).toContain(s.recommendation.evidence);
  }
  // Progress is checked to begin with, and nothing is announced.
  expect(html).toMatch(
    /value="progress"[^>]*checked=""|checked=""[^>]*value="progress"/,
  );
  expect(html).not.toContain("data-lc-touched");
});

it("is one named radio group with a legend, Progress first", () => {
  mount();
  const r = radios();
  expect(r.map((x) => x.value)).toEqual(["progress", "hold", "deload"]);
  expect(new Set(r.map((x) => x.name)).size).toBe(1);
  expect(r[0].checked).toBe(true);
  expect(host.querySelector("fieldset legend")?.textContent).toBe(
    "Sample history",
  );
  expect(live()).toBe("");
});

it("a switch checks the radio, announces the call and its reason, and arms the settle", () => {
  mount();
  choose("deload");
  expect(radios()[2].checked).toBe(true);
  expect(live()).toBe(
    "Example: Deload. Lower the weight next time. Why: A set below 6 reps, 2 sessions running.",
  );
  expect(host.querySelector(".lc-demo")?.hasAttribute("data-lc-touched")).toBe(
    true,
  );
});

it("the odometer rolls from the last scenario's number to the new one", () => {
  mount();
  choose("hold");
  const strips = [
    ...host.querySelectorAll<HTMLElement>(
      '[data-lc-panel="hold"] [data-digit]',
    ),
  ];
  expect(strips.map((s) => s.dataset.digit).join("")).toBe("185");
  expect(strips.every((s) => s.hasAttribute("data-roll"))).toBe(true);
  expect(strips.map((s) => s.style.getPropertyValue("--d")).join("")).toBe(
    "185",
  );
  // The number is read once, as text, not digit strip by digit strip.
  const odo = strips[0].closest("[aria-hidden]")!.parentElement!;
  expect(odo.querySelector(".sr-only")?.textContent).toBe("185");
});

it("Reduce Motion: the switch is instant (no roll)", () => {
  reduce = true;
  mount();
  choose("hold");
  const strips = host.querySelectorAll<HTMLElement>(
    '[data-lc-panel="hold"] [data-digit]',
  );
  expect([...strips].some((s) => s.hasAttribute("data-roll"))).toBe(false);
});

it("compact and glass keep the same choices, with the sets behind Show the sets", () => {
  for (const v of ["compact", "glass"] as const) {
    mount(v);
    expect(radios()).toHaveLength(3);
    expect(host.querySelectorAll("details summary")).toHaveLength(3);
    const r = root!;
    act(() => r.unmount());
    host.remove();
    root = null;
  }
});
