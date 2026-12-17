/**
 * GainPeak 2.0 phase F, F2: the three landing concept previews (brief §4, §5;
 * concepts.md). The previews are gated like the design-system gallery, say
 * only what the live landing says, keep its calls to action, and the
 * LANDING-02 demo's verdicts are the real engine's, on labelled sample data.
 */
import fs from "node:fs";
import path from "node:path";
import { STALL_WINDOW_SESSIONS } from "@overload/shared/progression/config";
import { evaluateReactiveDecision } from "@overload/shared/progression/engine";
import type { MarketingContext } from "@/lib/marketing/cta";
import {
  DEMO_LABEL,
  DEMO_SAMPLES,
  buildProgressionDemo,
  evaluateSample,
  samplePerformances,
  splitAction,
} from "@/lib/marketing/concepts/progression-demo";
import { previewRoutesAllowed } from "@/lib/env/preview-routes";
import {
  CONCEPTS,
  MEASURED_NOTE,
  PROPOSED_HYBRID,
} from "@/lib/marketing/concepts/catalog";

const mockContext = jest.fn<Promise<MarketingContext>, []>();
jest.mock("@/lib/marketing/context", () => ({
  getMarketingContext: () => mockContext(),
}));

const notFound = jest.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
jest.mock("next/navigation", () => ({
  notFound: () => notFound(),
  usePathname: () => "/design-system/landing",
}));

const WEB = path.resolve(__dirname, "..", "..");

async function renderHtml(node: React.ReactNode): Promise<string> {
  const { renderToReadableStream } = await import("react-dom/server");
  const stream = await renderToReadableStream(node);
  await stream.allReady;
  return new Response(stream).text();
}

const text = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");

const PAGES = {
  index: () => import("@/app/design-system/landing/page"),
  a: () => import("@/app/design-system/landing/cinematic-flow/page"),
  b: () => import("@/app/design-system/landing/product-story/page"),
  c: () => import("@/app/design-system/landing/glass-depth/page"),
} as const;

const publicCtx: MarketingContext = {
  signedIn: false,
  signupMode: "public",
  billingEnabled: false,
};

async function render(which: keyof typeof PAGES, ctx = publicCtx) {
  mockContext.mockResolvedValue(ctx);
  const Page = (await PAGES[which]()).default;
  return renderHtml(<Page />);
}

const env = { VERCEL_ENV: process.env.VERCEL_ENV, VERCEL: process.env.VERCEL };
function setEnv(vars: { VERCEL_ENV?: string; VERCEL?: string }) {
  for (const k of ["VERCEL_ENV", "VERCEL"] as const) {
    if (vars[k] === undefined) delete process.env[k];
    else process.env[k] = vars[k];
  }
}
afterEach(() => {
  setEnv(env);
  notFound.mockClear();
});

describe("LANDING-02: the demo's verdicts are the real engine's (brief §5)", () => {
  const demo = buildProgressionDemo();
  const byId = Object.fromEntries(demo.scenarios.map((s) => [s.id, s]));

  it("is labelled as sample data, with the landing's Free/Pro words", () => {
    expect(demo.label).toBe(DEMO_LABEL);
    expect(DEMO_LABEL).toBe("Example — sample numbers, not your data");
    expect(demo.planNote).toBe("Logging is free. The call is Pro.");
    expect(demo.exercise).toBe("Barbell Bench Press");
    expect(demo.prescription).toBe("3 sets · 6–8 reps");
  });

  it("Progress: two sessions at the top, e1RM rising → try 5 lb more", () => {
    const p = byId.progress;
    expect(p.state).toBe("progress");
    expect(p.tag).toBe("progress");
    expect(p.recommendation.action).toBe("Try 190 lb next time (+5 lb)");
    expect(p.recommendation.evidence).toBe(
      "8 reps on every set, 2 sessions running",
    );
    expect(p.action).toEqual({
      before: "Try ",
      value: "190",
      after: " lb next time (+5 lb)",
    });
  });

  it("Hold: at the top only last time → stay, with no tag", () => {
    const h = byId.hold;
    expect(h.state).toBe("hold");
    expect(h.tag).toBeNull();
    expect(h.recommendation.action).toBe("Stay at 185 lb next time");
    expect(h.recommendation.evidence).toBe(
      "8 on every set last time; progress needs 2 sessions running",
    );
    expect(h.action.value).toBe("185");
  });

  it("Deload: a set below the minimum twice running → lower, no amount", () => {
    const d = byId.deload;
    expect(d.state).toBe("deload");
    expect(d.tag).toBe("deload");
    expect(d.recommendation.action).toBe("Lower the weight next time");
    expect(d.recommendation.evidence).toBe(
      "A set below 6 reps, 2 sessions running",
    );
    expect(d.action).toEqual({
      before: "Lower the weight next time",
      value: null,
      after: "",
    });
  });

  it("every state equals the engine's own call on the same sample", () => {
    for (const s of demo.scenarios) {
      const perfs = samplePerformances(DEMO_SAMPLES[s.id].sessions);
      expect(evaluateReactiveDecision(perfs).state).toBe(s.state);
    }
  });

  it("the verdict follows the data: one 7 in the last Progress session holds instead", () => {
    const changed = DEMO_SAMPLES.progress.sessions.map((x, i, all) =>
      i === all.length - 1 ? { ...x, reps: [8, 8, 7] } : x,
    );
    const { decision, recommendation } = evaluateSample(changed);
    expect(decision.state).toBe("hold");
    expect(recommendation?.action).toBe("Stay at 185 lb next time");
  });

  it("the odometer's split always rejoins to the builder's sentence", () => {
    for (const s of demo.scenarios) {
      expect(s.action.before + (s.action.value ?? "") + s.action.after).toBe(
        s.recommendation.action,
      );
    }
    expect(splitAction("Hold steady next time", 185)).toEqual({
      before: "Hold steady next time",
      value: null,
      after: "",
    });
  });

  it("marks the two sessions the rule reads, and each rep against 6–8", () => {
    for (const s of demo.scenarios) {
      expect(s.sessions.slice(1).map((x) => x.readBy)).toEqual([
        "call",
        "call",
      ]);
      expect(s.sessions.at(-1)?.label).toBe("Last time");
    }
    expect(byId.deload.sessions[2].reps.map((r) => r.mark)).toEqual([
      null,
      "below",
      "below",
    ]);
    expect(byId.progress.sessions[2].reps.every((r) => r.mark === "top")).toBe(
      true,
    );
  });

  it("shows every session the verdict read: Progress also depends on the e1RM trend check over Week 1", () => {
    // The Progress call stands only because the e1RM rose across the last
    // STALL_WINDOW_SESSIONS (Week 1 at 180 lb), so Week 1 is marked as read
    // by the trend check and a visible sentence says so.
    expect(STALL_WINDOW_SESSIONS).toBe(3);
    expect(byId.progress.sessions[0].readBy).toBe("trend");
    expect(byId.progress.trendNote).toBe(
      "The trend check also reads Week 1: the estimated one-rep max rose across the last 3 sessions, so this is not a stall.",
    );
    // A hold or a deload never reaches the stall gate: Week 1 is unread.
    for (const id of ["hold", "deload"] as const) {
      expect(byId[id].sessions[0].readBy).toBeNull();
      expect(byId[id].trendNote).toBeNull();
    }
    // Proof the trend matters: with Week 1 at 185 lb the e1RM is flat across
    // the window, and the same two top sessions are flagged as a stall.
    const flat = evaluateSample([
      { weightLbs: 185, reps: [8, 8, 8] },
      { weightLbs: 185, reps: [8, 8, 8] },
      { weightLbs: 185, reps: [8, 8, 8] },
    ]);
    expect(flat.decision.state).toBe("stalled");
  });

  it("announces the scenario, its action, its reason and the trend check", () => {
    expect(byId.progress.announcement).toBe(
      "Example: Progress. Try 190 lb next time (+5 lb). Why: 8 reps on every set, 2 sessions running. The trend check also reads Week 1: the estimated one-rep max rose across the last 3 sessions, so this is not a stall.",
    );
    expect(byId.hold.announcement).toBe(
      `Example: Hold. Stay at 185 lb next time. Why: ${byId.hold.recommendation.evidence}.`,
    );
  });
});

describe("the gate: like the gallery, never on Production", () => {
  it.each([
    [{ VERCEL: "1", VERCEL_ENV: "production" }, false],
    [{ VERCEL: "1" }, false],
    [{ VERCEL: "1", VERCEL_ENV: "preview" }, true],
    [{}, true],
  ])("%j → %s", (vars, allowed) => {
    expect(previewRoutesAllowed(vars)).toBe(allowed);
  });

  it.each(Object.keys(PAGES) as (keyof typeof PAGES)[])(
    "%s answers not-found on a Production build",
    async (which) => {
      setEnv({ VERCEL: "1", VERCEL_ENV: "production" });
      const Page = (await PAGES[which]()).default;
      expect(() => Page()).toThrow("NEXT_NOT_FOUND");
    },
  );

  it("every route is noindex and imports no data, auth or server module", () => {
    const dir = path.join(WEB, "src", "app", "design-system", "landing");
    const files = [
      "layout.tsx",
      "page.tsx",
      "cinematic-flow/page.tsx",
      "product-story/page.tsx",
      "glass-depth/page.tsx",
    ];
    for (const f of files) {
      const src = fs.readFileSync(path.join(dir, f), "utf8");
      expect([f, /robots: \{ index: false/.test(src)]).toEqual([f, true]);
      for (const m of src.matchAll(/from "([^"]+)"/g)) {
        expect([f, m[1]]).not.toEqual([
          f,
          expect.stringMatching(
            /@\/lib\/(data|db|supabase|auth|entitlements)|prisma|server-only/,
          ),
        ]);
      }
    }
  });
});

const SECTION_ORDER = [
  "hero",
  "today",
  "call",
  "effort",
  "log",
  "gyms",
  "friends",
  "help",
  "boundary",
  "plans",
  "platforms",
  "get-started",
];

/** The live landing's truth checks (marketing-pages.test.tsx), applied to the previews. */
const UNSHIPPED = [
  /\bdownload\b/i,
  /\binstall\b/i,
  /\bandroid\b/i,
  /\bkg\b/i,
  /\bkilograms?\b/i,
  /\bunits?\b/i,
  /\bphotos?\b/i,
];

describe.each(["a", "b", "c"] as const)("concept %s", (id) => {
  it("renders the live landing's sections in the live order, each labelled by its h2", async () => {
    const html = await render(id);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    const labelled = [
      ...html.matchAll(/<section[^>]*aria-labelledby="([^"]+)"/g),
    ].map((m) => m[1]);
    expect(labelled).toEqual(SECTION_ORDER);
    for (const sid of SECTION_ORDER) {
      expect(html).toMatch(new RegExp(`<h[12][^>]*id="${sid}"`));
    }
  });

  it("keeps the server-resolved calls to action and the live links", async () => {
    const html = await render(id);
    expect(html).toContain('href="/signup"');
    expect(html).toContain('href="/login"');
    expect(html).toContain('href="/pricing"');
    expect(html).toContain('href="/help"');
    for (const a of [
      "progress-spotlight",
      "how-calls-work",
      "edit-a-finished-workout",
      "gym-specific-weights",
      "what-friends-can-see",
      "iphone-and-web",
    ]) {
      expect(html).toContain(`href="/help/${a}"`);
    }
    const closed = await render(id, { ...publicCtx, signupMode: "closed" });
    expect(closed).not.toContain('href="/signup"');
  });

  it("shows only real captures and the approved photographs", async () => {
    const html = await render(id);
    const srcs = [
      ...html.matchAll(
        /<(?:img|source)\b[^>]*(?:src|srcSet|srcset)="([^"]+)"/g,
      ),
    ].map((m) => m[1]);
    expect(srcs.length).toBeGreaterThan(8);
    for (const src of srcs) {
      expect(src).toMatch(
        /^\/(marketing\/screens\/o2\/[a-z]+-(light|dark)-(phone|desktop)\.webp|landing\/band-(effort|boundary|closing)-(wide|tall)\.webp|brand\/gainpeak-mark\.(svg|png))$/,
      );
    }
    for (const slot of ["effort", "boundary", "closing"]) {
      expect(html).toContain(`data-band="${slot}"`);
    }
  });

  it("says nothing the live page could not: no banned phrase, invented number or unshipped claim", async () => {
    const { BANNED_PHRASES } = await import("@/lib/marketing/copy");
    const t = text(await render(id));
    for (const phrase of BANNED_PHRASES) {
      expect([phrase, t.toLowerCase().includes(phrase)]).toEqual([
        phrase,
        false,
      ]);
    }
    expect(t).not.toContain("!");
    expect(t).not.toMatch(/\b\d[\d,]*\+? (lifters|users|members|athletes)\b/i);
    expect(t).not.toMatch(/★|\bstars?\b|testimonial|\brated\b|\breviews?\b/i);
    for (const re of UNSHIPPED)
      expect([re.source, re.test(t)]).toEqual([re.source, false]);
  });

  it("carries the demo's static version: every scenario, labelled as an example", async () => {
    const t = text(await render(id));
    expect(t).toContain(DEMO_LABEL);
    for (const s of buildProgressionDemo().scenarios) {
      expect(t).toContain(s.recommendation.evidence);
    }
    const html = await render(id);
    expect(html.match(/type="radio"/g)).toHaveLength(3);
    expect(html).toContain('aria-live="polite"');
  });

  it("draws the preview switcher with this concept current", async () => {
    const html = await render(id);
    expect(html).toContain(
      'aria-label="Concept previews: A Cinematic Flow, B Interactive Product Story, C Glass &amp; Depth"',
    );
    const concept = CONCEPTS.find((c) => c.id === id)!;
    expect(html).toMatch(
      new RegExp(
        `href="${concept.href}"[^>]*aria-current="page"|aria-current="page"[^>]*href="${concept.href}"`,
      ),
    );
  });
});

describe("the index", () => {
  it("links the three concepts and says the live landing page is unchanged", async () => {
    const html = await render("index");
    for (const c of CONCEPTS) expect(html).toContain(`href="${c.href}"`);
    expect(text(html)).toContain("The live landing page is unchanged.");
    // The recommendation and the measured costs, said plainly.
    expect(text(html)).toContain(PROPOSED_HYBRID);
    expect(text(html)).toContain(MEASURED_NOTE);
    expect(PROPOSED_HYBRID).toContain("nearly solid");
    for (const c of CONCEPTS) expect(c.cost).toMatch(/^Measured: .*Estimated /);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
  });
});
