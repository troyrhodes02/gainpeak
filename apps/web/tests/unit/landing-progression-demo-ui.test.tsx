/**
 * @jest-environment jsdom
 */
import { act } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { LandingMotion } from "@/components/marketing/landing-motion";
import { ProgressionDemo } from "@/components/marketing/progression-demo";
import { buildProgressionDemo } from "@/lib/marketing/progression-demo";

/**
 * GainPeak 2.0 phase F, F3: the landing's progression demo and motion root
 * in a DOM (design.md §5; spec RD-F-35 to RD-F-38). The demo is server
 * markup that works through native radios (CSS picks the panel); its one
 * script announces a switch and never the first render; a choice made
 * before hydration stands; every session row says what read it; the reveal
 * root hides nothing until armed and shows a focused element at once.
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
afterEach(() => {
  if (root) {
    const r = root;
    act(() => r.unmount());
    root = null;
  }
  host?.remove();
  reduce = false;
});

/** Server-render the demo, then hydrate it (as the landing does). */
function hydrateDemo(beforeHydration?: () => void) {
  host = document.createElement("div");
  document.body.appendChild(host);
  host.innerHTML = renderToString(<ProgressionDemo data={demo} />);
  beforeHydration?.();
  act(() => {
    root = hydrateRoot(host, <ProgressionDemo data={demo} />, {
      onRecoverableError: (e) => {
        throw e;
      },
    });
  });
}

const radios = () => [
  ...host.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
];
const live = () => host.querySelector('[aria-live="polite"]')!.textContent;
const choose = (id: string) =>
  act(() => {
    host.querySelector<HTMLInputElement>(`[data-demo-choice="${id}"]`)!.click();
  });

it("the server markup holds every scenario, the label and native radios (the no-JS version)", () => {
  const html = renderToStaticMarkup(<ProgressionDemo data={demo} />);
  expect(html.match(/type="radio"/g)).toHaveLength(3);
  expect(html.match(/data-demo-panel="/g)).toHaveLength(3);
  expect(html).toContain("Example — sample numbers, not your data");
  for (const s of demo.scenarios) {
    expect(html).toContain(s.recommendation.evidence);
  }
  expect(html).toMatch(
    /value="progress"[^>]*checked=""|checked=""[^>]*value="progress"/,
  );
  expect(html).not.toContain("data-demo-touched");
});

it("is one named radio group with a legend, Progress first, silent on first render", () => {
  hydrateDemo();
  const r = radios();
  expect(r.map((x) => x.value)).toEqual(["progress", "hold", "deload"]);
  expect(new Set(r.map((x) => x.name)).size).toBe(1);
  expect(r[0].checked).toBe(true);
  expect(host.querySelector("fieldset legend")?.textContent).toBe(
    "Sample history",
  );
  expect(live()).toBe("");
});

it("a switch announces the call, its action and reason, and arms the settle", () => {
  hydrateDemo();
  choose("deload");
  expect(radios()[2].checked).toBe(true);
  expect(live()).toBe(
    "Example: Deload. Lower the weight next time. Why: A set below 6 reps, 2 sessions running.",
  );
  expect(
    host.querySelector("[data-demo]")?.hasAttribute("data-demo-touched"),
  ).toBe(true);
});

it("a choice made before hydration stands", () => {
  hydrateDemo(() => {
    host.querySelector<HTMLInputElement>('[data-demo-choice="hold"]')!.checked =
      true;
  });
  expect(radios()[1].checked).toBe(true);
  expect(live()).toBe("");
  choose("progress");
  expect(live()).toBe(demo.scenarios[0].announcement);
});

it("tells screen readers which sessions each call read, including the trend check", () => {
  const html = renderToStaticMarkup(<ProgressionDemo data={demo} />);
  const progress = html.slice(
    html.indexOf('data-demo-panel="progress"'),
    html.indexOf('data-demo-panel="hold"'),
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
    html.indexOf('data-demo-panel="hold"'),
    html.indexOf('data-demo-panel="deload"'),
  );
  expect(hold).toContain('Week 1<span class="sr-only">, not read</span>');
  expect(hold).not.toContain("trend check");
});

it("phones get one result card with the sets behind Show the sets; 1024 px gets the three steps", () => {
  hydrateDemo();
  const panel = host.querySelector('[data-demo-panel="progress"]')!;
  const card = panel.querySelector(".lg\\:hidden")!;
  const summary = card.querySelector("details summary")!;
  expect(summary.textContent).toBe("Show the sets");
  expect(summary.querySelector("svg")?.getAttribute("class")).toContain(
    "group-open:rotate-90",
  );
  expect(card.textContent).toContain(demo.scenarios[0].recommendation.action);
  const steps = panel.querySelector(".max-lg\\:hidden")!;
  expect(steps.textContent).toContain("1 · Logged sets");
  expect(steps.textContent).toContain("2 · The call");
  expect(steps.textContent).toContain("3 · Next time");
});

it("Show the sets stays open (or closed) across scenarios", () => {
  hydrateDemo();
  const sets = () => [
    ...host.querySelectorAll<HTMLDetailsElement>("details[data-demo-sets]"),
  ];
  expect(sets()).toHaveLength(3);
  expect(sets().every((d) => !d.open)).toBe(true);
  act(() => {
    sets()[0].open = true;
    sets()[0].dispatchEvent(new Event("toggle"));
  });
  expect(sets().every((d) => d.open)).toBe(true);
  act(() => {
    sets()[1].open = false;
    sets()[1].dispatchEvent(new Event("toggle"));
  });
  expect(sets().every((d) => !d.open)).toBe(true);
});

describe("LandingMotion", () => {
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

  function mount(belowFold: boolean) {
    const original = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = () =>
      ({ top: belowFold ? window.innerHeight + 500 : 10 }) as DOMRect;
    try {
      host = document.createElement("div");
      document.body.appendChild(host);
      const r = createRoot(host);
      root = r;
      act(() =>
        r.render(
          <LandingMotion>
            <div data-reveal="" id="outer">
              <div data-reveal="" id="inner">
                <a href="#x">A link</a>
              </div>
            </div>
          </LandingMotion>,
        ),
      );
    } finally {
      HTMLElement.prototype.getBoundingClientRect = original;
    }
  }

  it("what is on screen at arming is shown first, so nothing visible blinks", () => {
    mount(false);
    expect(host.querySelector("#inner")!.hasAttribute("data-in")).toBe(true);
    expect(observed).toEqual([]);
  });

  it("Reduce Motion: never armed, so nothing is ever hidden", () => {
    reduce = true;
    mount(true);
    expect(host.querySelector(".landing")!.hasAttribute("data-armed")).toBe(
      false,
    );
  });

  it("a focused control inside a hidden reveal shows it at once", () => {
    mount(true);
    const inner = host.querySelector("#inner")!;
    const outer = host.querySelector("#outer")!;
    expect(host.querySelector(".landing")!.hasAttribute("data-armed")).toBe(
      true,
    );
    expect(inner.hasAttribute("data-in")).toBe(false);
    expect(observed).toContain(inner);
    act(() => {
      host
        .querySelector("a")!
        .dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    });
    expect(inner.hasAttribute("data-in")).toBe(true);
    expect(outer.hasAttribute("data-in")).toBe(true);
    expect(observed).not.toContain(inner);
  });
});
