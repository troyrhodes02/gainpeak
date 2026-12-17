/**
 * @jest-environment jsdom
 */
import { act } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { MotionRoot } from "@/components/marketing/concepts/motion-root";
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

it("a choice made before hydration stands, and the island adopts it", () => {
  host = document.createElement("div");
  document.body.appendChild(host);
  host.innerHTML = renderToString(<ProgressionDemo data={demo} />);
  // The visitor picks Hold before the JavaScript arrives.
  host.querySelector<HTMLInputElement>('[data-lc-choice="hold"]')!.checked =
    true;
  act(() => {
    root = hydrateRoot(host, <ProgressionDemo data={demo} />, {
      onRecoverableError: (e) => {
        throw e;
      },
    });
  });
  expect(radios()[1].checked).toBe(true);
  expect(live()).toBe("");
  // The island knows Hold is current: picking Progress rolls from 185.
  choose("progress");
  expect(live()).toBe(demo.scenarios[0].announcement);
  const strips = host.querySelectorAll<HTMLElement>(
    '[data-lc-panel="progress"] [data-digit]',
  );
  expect([...strips].every((x) => x.hasAttribute("data-roll"))).toBe(true);
});

it("tells screen readers which sessions each call read, including the trend check", () => {
  const html = renderToStaticMarkup(<ProgressionDemo data={demo} />);
  const progress = html.slice(
    html.indexOf('data-lc-panel="progress"'),
    html.indexOf('data-lc-panel="hold"'),
  );
  expect(progress).toContain(
    'Week 1<span class="sr-only">, read by the trend check</span>',
  );
  expect(progress).toContain(
    'Week 2<span class="sr-only">, read by the call</span>',
  );
  expect(progress).toContain(demo.scenarios[0].trendNote);
  expect(progress).toContain(
    "Dashed: an earlier session the trend check reads",
  );
  const hold = html.slice(
    html.indexOf('data-lc-panel="hold"'),
    html.indexOf('data-lc-panel="deload"'),
  );
  expect(hold).toContain('Week 1<span class="sr-only">, not read</span>');
  expect(hold).not.toContain("trend check");
});

it("Show the sets carries a visible open/closed chevron", () => {
  mount("compact");
  const summary = host.querySelector("details summary")!;
  expect(summary.textContent).toBe("Show the sets");
  expect(summary.querySelector("svg")?.getAttribute("class")).toContain(
    "group-open:rotate-90",
  );
});

describe("MotionRoot", () => {
  let observed: Element[] = [];
  beforeEach(() => {
    observed = [];
    (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver =
      class {
        observe(el: Element) {
          observed.push(el);
        }
        unobserve(el: Element) {
          observed = observed.filter((x) => x !== el);
        }
        disconnect() {}
      };
  });

  it("a focused control inside a hidden reveal shows it at once", () => {
    const original = HTMLElement.prototype.getBoundingClientRect;
    // Everything starts below the fold, so it is hidden once armed.
    HTMLElement.prototype.getBoundingClientRect = () =>
      ({ top: window.innerHeight + 500 }) as DOMRect;
    try {
      host = document.createElement("div");
      document.body.appendChild(host);
      const r = createRoot(host);
      root = r;
      act(() =>
        r.render(
          <MotionRoot>
            <div data-lc-reveal="" id="outer">
              <div data-lc-reveal="" id="inner">
                <a href="#x">A link</a>
              </div>
            </div>
          </MotionRoot>,
        ),
      );
    } finally {
      HTMLElement.prototype.getBoundingClientRect = original;
    }
    const lc = host.querySelector(".lc")!;
    const outer = host.querySelector("#outer")!;
    const inner = host.querySelector("#inner")!;
    expect(lc.hasAttribute("data-lc-armed")).toBe(true);
    expect(inner.hasAttribute("data-lc-in")).toBe(false);
    expect(observed).toContain(inner);
    act(() => {
      host
        .querySelector("a")!
        .dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    });
    expect(inner.hasAttribute("data-lc-in")).toBe(true);
    expect(outer.hasAttribute("data-lc-in")).toBe(true);
    expect(observed).not.toContain(inner);
  });
});
