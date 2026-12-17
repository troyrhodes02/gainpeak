/**
 * Public Landing Page & Changelog — L3 (OVE-98; spec §6, §14; P21-AC1/AC8),
 * with the Overload 2.0 D landing (spec §8.3, §8.4, §11.1).
 * The landing and pricing pages render the server-resolved truth for every
 * mode, never offer a way to pay while billing is off, and say nothing the
 * product can't back up.
 */
import fs from "node:fs";
import path from "node:path";
import { resolveCta, type MarketingContext } from "@/lib/marketing/cta";

const mockContext = jest.fn<Promise<MarketingContext>, []>();
jest.mock("@/lib/marketing/context", () => ({
  getMarketingContext: () => mockContext(),
}));

const REPO_ROOT = path.resolve(__dirname, "..", "..");

async function renderHtml(node: React.ReactNode): Promise<string> {
  const { renderToReadableStream } = await import("react-dom/server");
  const stream = await renderToReadableStream(node);
  await stream.allReady;
  return new Response(stream).text();
}

async function page(which: "welcome" | "pricing", ctx: MarketingContext) {
  mockContext.mockResolvedValue(ctx);
  const mod =
    which === "welcome"
      ? await import("@/app/(marketing)/welcome/page")
      : await import("@/app/(marketing)/pricing/page");
  const Page = mod.default;
  return renderHtml(<Page />);
}

const off = (o: Partial<MarketingContext> = {}): MarketingContext => ({
  signedIn: false,
  signupMode: "invite",
  billingEnabled: false,
  ...o,
});

/** Visible text only (tags stripped), for wording checks. */
const text = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");

/**
 * Unshipped or untrue claims the landing must never make (spec §8.3; RD-D-13,
 * RD-D-19, RD-D-65): word-bounded and case-insensitive, so "community" never
 * matches "unit".
 */
const UNSHIPPED_PATTERNS = [
  /\bdownload\b/i,
  /\binstall\b/i,
  /\bget the iphone\b/i,
  /\bavailable on\b/i,
  /\bandroid\b/i,
  /\bgoogle play\b/i,
  /\bkg\b/i,
  /\bkilograms?\b/i,
  /\bunits?\b/i,
  /\bphotos?\b/i,
  /\bpublic profiles?\b/i,
];

/** The visible labels of every link and button. */
const actions = (html: string) =>
  [...html.matchAll(/<(a|button)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) =>
    text(m[2]).trim(),
  );

describe("landing (Overload 2.0 D, design §5; spec §8.3, §8.4, §11.1)", () => {
  it("has one h1, the hero words and the hero caption", async () => {
    const html = await page("welcome", off());
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    const t = text(html);
    expect(t).toContain("You logged the reps. Know what to do next.");
    expect(t).toContain("Example data from a demo account.");
  });

  it("renders the sections in design §5.12 order, each labelled by its h2", async () => {
    const html = await page("welcome", off());
    const ids = [...html.matchAll(/<h2[^>]*\bid="([^"]+)"/g)].map((m) => m[1]);
    expect(ids).toEqual([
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
    ]);
    for (const id of ids) {
      expect(html).toContain(`aria-labelledby="${id}"`);
    }
    const { LANDING_SECTION_ORDER } = await import("@/lib/marketing/copy");
    // The effort band (E7) is a band, not a feature section.
    expect(ids.filter((id) => id !== "effort").slice(0, -1)).toEqual([
      ...LANDING_SECTION_ORDER,
    ]);
  });

  describe("photo bands (GainPeak 2.0 E7; RD-E-30, RD-E-31)", () => {
    /** Each band's section, from its opening tag to its close. */
    const bands = (html: string) =>
      [
        ...html.matchAll(
          /<section[^>]*data-band="([a-z]+)"[\s\S]*?<\/section>/g,
        ),
      ].map((m) => ({ slot: m[1], html: m[0] }));

    it("draws effort after The call, boundary behind What GainPeak won't do, and closing behind the call to action", async () => {
      const html = await page("welcome", off());
      const found = bands(html);
      expect(found.map((b) => b.slot)).toEqual([
        "effort",
        "boundary",
        "closing",
      ]);
      const labelled = Object.fromEntries(
        found.map((b) => [
          b.slot,
          /aria-labelledby="([^"]+)"/.exec(b.html)![1],
        ]),
      );
      expect(labelled).toEqual({
        effort: "effort",
        boundary: "boundary",
        closing: "get-started",
      });
      expect(html.indexOf('id="call"')).toBeLessThan(
        html.indexOf('data-band="effort"'),
      );
      expect(html.indexOf('data-band="effort"')).toBeLessThan(
        html.indexOf('id="log"'),
      );
      const t = text(found[1].html);
      expect(t).toContain("What GainPeak won't do.");
      // The closing call to action stays the server-resolved ModeCta, masked
      // (its resolved words stream in after the shell; the test below pins them).
      expect(found[2].html).toContain("data-visual-mask");
      expect(text(found[2].html)).toContain("Log the work. Get the call.");
    });

    it("the effort band says only its heading and line, which carry the hero's claim", async () => {
      const { EFFORT_BAND, HERO } = await import("@/lib/marketing/copy");
      expect(EFFORT_BAND.title).toBe("The work is yours.");
      expect(EFFORT_BAND.body).toBe(
        "Log every set. GainPeak reads it, lift by lift.",
      );
      expect([...EFFORT_BAND.claims]).toEqual(["C1"]);
      expect(HERO.claims).toContain("C1");
      const html = await page("welcome", off());
      const effort = bands(html).find((b) => b.slot === "effort")!;
      expect(text(effort.html).trim()).toBe(
        `${EFFORT_BAND.title} ${EFFORT_BAND.body}`,
      );
    });

    it("every band image is decorative, lazy, sized, and served wide from 768 px and tall below", async () => {
      const { PHOTO_BANDS } = await import("@/lib/marketing/photo-bands");
      const html = await page("welcome", off());
      for (const band of bands(html)) {
        const files = PHOTO_BANDS[band.slot as keyof typeof PHOTO_BANDS];
        // One picture inside one aria-hidden layer; nothing for a screen reader.
        expect(band.html.match(/<picture>/g)).toHaveLength(1);
        expect(band.html).toMatch(/<div aria-hidden="true"[^>]*>\s*<picture>/);
        const img = /<img [^>]*>/.exec(band.html)![0];
        expect(img).toContain('alt=""');
        expect(img).toContain('loading="lazy"');
        expect(img).toContain(`src="${files.tall.src}"`);
        expect(img).toContain(`width="${files.tall.width}"`);
        expect(img).toContain(`height="${files.tall.height}"`);
        const source = /<source [^>]*>/.exec(band.html)![0];
        expect(source).toContain('media="(min-width: 768px)"');
        expect(source).toContain(`srcSet="${files.wide.src}"`);
        expect(source).toContain(`width="${files.wide.width}"`);
        // Dark in both themes, no backdrop blur.
        expect(band.html).toMatch(/<section[^>]*class="dark /);
        expect(band.html).not.toMatch(/backdrop/);
      }
    });

    it("the closing band's Sign in takes the glassSolid fill; the hero's keeps the plain secondary (preview §6)", async () => {
      const html = await page("welcome", off({ signupMode: "public" }));
      const signIns = [
        ...html.matchAll(/<a [^>]*href="\/login"[^>]*>([\s\S]*?)<\/a>/g),
      ].filter((m) => text(m[1]).trim() === "Sign in");
      // The hero's and the closing band's (the header is the layout's), in page order.
      expect(signIns).toHaveLength(2);
      expect(signIns.map((m) => /\bbg-glass-solid\b/.test(m[0]))).toEqual([
        false,
        true,
      ]);
    });

    it("no visible word names the photography", async () => {
      for (const ctx of [off(), off({ signupMode: "public" })]) {
        const t = text(await page("welcome", ctx));
        expect(t).not.toMatch(/\bphoto(graph)?s?\b/i);
        expect(t).not.toMatch(/\bimage\b/i);
      }
    });
  });

  it("links six typed Help articles that resolve on the web, and the Help home", async () => {
    const { LANDING_SECTIONS } = await import("@/lib/marketing/copy");
    const { articlesFor, helpArticle } =
      await import("@overload/shared/help/catalog");
    const linked = Object.values(LANDING_SECTIONS)
      .map((sec) => sec.help?.article)
      .filter((a): a is NonNullable<typeof a> => Boolean(a));
    // Exactly the LandingHelpArticleId union's members (RD-D-66).
    expect([...linked].sort()).toEqual(
      [
        "edit-a-finished-workout",
        "gym-specific-weights",
        "how-calls-work",
        "iphone-and-web",
        "progress-spotlight",
        "what-friends-can-see",
      ].sort(),
    );
    const web = articlesFor("web").map((a) => a.id);
    const html = await page("welcome", off());
    for (const id of linked) {
      expect(helpArticle(id, "web")).not.toBeNull();
      expect(web).toContain(id);
      expect(html).toContain(`href="/help/${id}"`);
    }
    expect(html).toContain('href="/help"');
    expect(text(html)).toContain("Browse Help & guides");
    expect(text(html)).not.toMatch(/learn more/i);
  });

  it("lists the shared Free list, and Pro as Everything in Free plus the capability lines without import", async () => {
    const { FREE_FEATURES } = await import("@overload/shared/billing/features");
    const { proFeatures } = await import("@overload/shared/billing/features");
    const html = await page("welcome", off());
    const t = text(html);
    const lists = [...html.matchAll(/<ul[^>]*>([\s\S]*?)<\/ul>/g)].map((m) =>
      [...m[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((li) =>
        text(li[1]).trim(),
      ),
    );
    expect(lists).toContainEqual([...FREE_FEATURES]);
    expect(lists).toContainEqual([
      "Everything in Free",
      ...proFeatures({ client: "web", planImport: false }),
    ]);
    expect(t.indexOf("Free forever.")).toBeLessThan(
      t.indexOf("Everything in Free"),
    );
    expect(t).not.toMatch(/import/i);
  });

  it.each([
    [off({ signupMode: "public" }), "Create an account", "/signup"],
    [off({ signupMode: "invite" }), "Join with an invite code", "/signup"],
    [off({ signupMode: "closed" }), "Sign in", "/login"],
    [off({ signedIn: true }), "Open GainPeak", "/"],
  ])("hero action follows the mode %#", async (ctx, label, href) => {
    const html = await page("welcome", ctx);
    expect(html).toContain(`href="${href}"`);
    expect(text(html)).toContain(label);
  });

  it("public mode offers Sign in beside the primary action, with the trial note", async () => {
    const html = await page("welcome", off({ signupMode: "public" }));
    const links = [
      ...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g),
    ].map((m) => [m[1], text(m[2]).trim()]);
    expect(links).toContainEqual(["/signup", "Create an account"]);
    expect(links).toContainEqual(["/login", "Sign in"]);
    expect(text(html)).toContain(
      "Every new account gets 14 days of Pro, free. No credit card needed.",
    );
  });

  it("closed mode offers no signup link at all", async () => {
    const html = await page("welcome", off({ signupMode: "closed" }));
    expect(html).not.toContain('href="/signup"');
    expect(text(html)).toContain("isn't taking new accounts right now");
  });

  it("signed in offers Open Overload and never a sign-in", async () => {
    const html = await page("welcome", off({ signedIn: true }));
    expect(text(html)).toContain("Open GainPeak");
    expect(html).not.toContain('href="/login"');
    expect(html).not.toContain('href="/signup"');
  });

  it("free-Pro period: the Pro card says Included for everyone right now", async () => {
    const t = text(
      await page("welcome", off({ signupMode: "public", freeProPeriod: true })),
    );
    expect(t).toContain("Included for everyone right now");
    expect(t).not.toContain("Not on sale yet");
    expect(t).not.toMatch(/on sale/i);
  });

  it("billing off: Not on sale yet and the landing's own line, never the pricing page's", async () => {
    const { LANDING_NOT_ON_SALE } = await import("@/lib/marketing/copy");
    const t = text(await page("welcome", off({ billingEnabled: false })));
    expect(LANDING_NOT_ON_SALE).toBe("Pro subscriptions aren't on sale yet.");
    expect(t).toContain("Not on sale yet");
    expect(t).toContain(LANDING_NOT_ON_SALE);
    expect(t).not.toContain("These are the prices");
    expect(t).not.toMatch(/\bprices\b/i);
  });

  it("billing on: neither availability line, and no price", async () => {
    const html = await page("welcome", off({ billingEnabled: true }));
    const t = text(html);
    expect(t).not.toContain("Not on sale yet");
    expect(t).not.toContain("aren't on sale");
    expect(t).not.toContain("$");
  });

  it.each([
    off(),
    off({ signupMode: "public" }),
    off({ billingEnabled: true }),
    off({ signupMode: "public", freeProPeriod: true }),
  ])("shows no price in any state (RD-D-15) %#", async (ctx) => {
    expect(text(await page("welcome", ctx))).not.toContain("$");
  });

  it("says C9 and C24 in their corrected words (RD-D-49, RD-D-50)", async () => {
    const t = text(await page("welcome", off()));
    expect(t).toContain(
      "nothing changes until you save, and nothing is deleted",
    );
    expect(t).not.toMatch(/overwritten/i);
    expect(t).toContain(
      "Your Free or Pro plan and billing are managed on the website.",
    );
    expect(t).toContain(
      "Your training stays private. You choose what friends see.",
    );
    expect(t).not.toContain("show your training to anyone");
  });

  it("describes the iPhone as a private TestFlight beta, and claims nothing unshipped (RD-D-13, RD-D-19)", async () => {
    for (const ctx of [
      off(),
      off({ signupMode: "public" }),
      off({ signedIn: true }),
    ]) {
      const t = text(await page("welcome", ctx));
      expect(t).toContain("TestFlight");
      expect(t).toContain("private beta");
      for (const sentence of t.split(/(?<=[.?])\s+/)) {
        if (sentence.includes("App Store")) expect(sentence).toContain("isn't");
      }
      for (const re of UNSHIPPED_PATTERNS) {
        expect([re.source, re.test(t)]).toEqual([re.source, false]);
      }
    }
  });

  it("the truth patterns are word-bounded (RD-D-65)", () => {
    const hit = (s: string) => UNSHIPPED_PATTERNS.some((re) => re.test(s));
    for (const ok of ["community", "opportunity", "background", "skg"]) {
      expect([ok, hit(ok)]).toEqual([ok, false]);
    }
    for (const bad of [
      "Install the app",
      "5 kg",
      "kilograms",
      "Unit",
      "photos",
      "Public profile",
      "Get the iPhone beta",
      "Available on",
      "Android",
      "Google Play",
      "download",
    ]) {
      expect([bad, hit(bad)]).toEqual([bad, true]);
    }
  });

  it("shows only captures: every frame is a demo capture, never a pending frame or a drawing (RD-D-96)", async () => {
    const html = await page("welcome", off());
    expect(html).not.toContain("Screenshot not yet captured");
    expect(html).not.toContain("Screenshot coming");
    expect(text(html)).not.toMatch(/before launch/i);
    // Every frame the landing draws holds a picture of a committed capture.
    const frames = html.split("data-shot=").slice(1);
    expect(frames.length).toBeGreaterThanOrEqual(9);
    for (const frame of frames) {
      const body = frame.slice(0, frame.indexOf("</picture>"));
      expect(body).toMatch(/<picture>/);
      expect(body).toMatch(
        /src="\/marketing\/screens\/o2\/[a-z]+-light-(phone|desktop)\.webp"/,
      );
    }
    expect(html).not.toMatch(/mock/i);
    // No retired photography, no drawn panels, no invented chart (RD-D-10).
    // E7's bands use only their own derived files (RD-E-30).
    expect(html).not.toContain("/images/landing/");
    const photos = [
      ...html.matchAll(/(?:src|srcSet)="([^"]*\/landing\/[^"]*)"/g),
    ].map((m) => m[1]);
    expect(photos.length).toBe(6);
    for (const p of photos) {
      expect(p).toMatch(
        /^\/landing\/band-(boundary|effort|closing)-(wide|tall)\.webp$/,
      );
    }
    expect(html).not.toContain("recharts");
  });

  it("does not list release notes; the public changelog owns the history", async () => {
    const html = await page("welcome", off());
    expect(text(html)).not.toContain("Recently shipped");
    expect(html.match(/href="\/changelog#[^"]+"/g) ?? []).toHaveLength(0);
  });

  it("closes with a server-resolved call to action, not a hard-coded one", async () => {
    const html = await page("welcome", off());
    const t = text(html);
    expect(t).toContain("Log the work. Get the call.");
    expect(t.lastIndexOf("Join with an invite code")).toBeGreaterThan(
      t.indexOf("Log the work. Get the call."),
    );
  });

  it("the Pro plan heading reads Pro once; its chip is hidden from assistive technology (RD-D-94)", async () => {
    const html = await page("welcome", off());
    const h3s = [...html.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)].map(
      (m) => m[1],
    );
    const pro = h3s.find((h) => text(h).trim().startsWith("Pro"));
    expect(pro).toBeDefined();
    // The visible-to-AT text: drop everything inside aria-hidden.
    const spoken = text(
      pro!.replace(/<span aria-hidden="true"[\s\S]*?<\/span><\/span>/g, ""),
    ).trim();
    expect(spoken).toBe("Pro");
    // The section label's chip stays readable ("The call", Pro).
    const label = html.slice(
      html.indexOf(">The call<"),
      html.indexOf('id="call"'),
    );
    expect(label).toContain(">Pro<");
    expect(label).not.toContain('aria-hidden="true" class="inline-flex"');
  });

  it("the reveal is F3's: armed only after hydration, so nothing is hidden without JavaScript or under Reduce Motion (RD-F-35, superseding RD-D-98 here)", async () => {
    const html = await page("welcome", off());
    // The server markup hides nothing: the hidden state needs data-armed,
    // which only LandingMotion sets, and only without Reduce Motion.
    expect(html).toContain('class="landing');
    expect(html).not.toContain("data-armed");
    expect(html).not.toMatch(/\bopacity-0\b|data-shown="false"/);
    expect((html.match(/data-reveal=/g) ?? []).length).toBeGreaterThan(20);
    const css = fs.readFileSync(
      path.join(REPO_ROOT, "src/app/(marketing)/marketing.css"),
      "utf8",
    );
    // Every rule that sets opacity 0 is either gated on data-armed or a
    // keyframe's starting step: capture each rule's selector and check it.
    const bare = css.replace(/\/\*[\s\S]*?\*\//g, "");
    const hiders = [...bare.matchAll(/([^{}]+)\{[^{}]*opacity:\s*0;/g)].map(
      (m) => m[1].trim(),
    );
    expect(hiders.length).toBeGreaterThan(0);
    for (const selector of hiders) {
      expect([
        selector,
        selector.includes("[data-armed]") || /^(from|0%)$/.test(selector),
      ]).toEqual([selector, true]);
    }
    expect(bare).toMatch(
      /\.landing\[data-armed\] \[data-reveal\]:not\(\[data-in\]\) \{\s*opacity: 0;/,
    );
    // The armed hiding is screen-only, so a printed page shows everything.
    const armed = bare.indexOf(".landing[data-armed]");
    const media = bare.lastIndexOf("@media", armed);
    expect(bare.slice(media, bare.indexOf("{", media)).trim()).toBe(
      "@media screen and (prefers-reduced-motion: no-preference)",
    );
    const motion = fs.readFileSync(
      path.join(REPO_ROOT, "src/components/marketing/landing-motion.tsx"),
      "utf8",
    );
    expect(motion).toContain('"(prefers-reduced-motion: reduce)"');
    expect(motion).toContain('"focusin"');
    expect(
      fs.existsSync(
        path.join(REPO_ROOT, "src/components/marketing/reveal.tsx"),
      ),
    ).toBe(false);
  });

  it("every movement in marketing.css sits inside prefers-reduced-motion: no-preference (RD-F-35)", () => {
    const css = fs
      .readFileSync(
        path.join(REPO_ROOT, "src/app/(marketing)/marketing.css"),
        "utf8",
      )
      .replace(/\/\*[\s\S]*?\*\//g, "");
    // Drop every no-preference block (balanced braces); what is left may
    // declare no animation, transition or transform except a keyframe's.
    let rest = "";
    let i = 0;
    const OPEN = /@media [^{]*prefers-reduced-motion: no-preference[^{]*\{/g;
    while (i < css.length) {
      OPEN.lastIndex = i;
      const at = OPEN.exec(css)?.index ?? -1;
      if (at < 0) {
        rest += css.slice(i);
        break;
      }
      rest += css.slice(i, at);
      let depth = 0;
      let j = css.indexOf("{", at);
      for (; j < css.length; j++) {
        if (css[j] === "{") depth++;
        else if (css[j] === "}" && --depth === 0) break;
      }
      i = j + 1;
    }
    const outside = rest.replace(/@keyframes[\s\S]*?\n\}/g, "");
    expect(outside).not.toMatch(
      /\banimation(-name)?:|\btransition:|\btransform:/,
    );
    expect(css).toContain("@supports (animation-timeline: view())");
    expect(css).toMatch(/\.landing \{\s*overflow-x: clip;/);
    expect(css).not.toMatch(/backdrop-filter: blur|#[0-9a-f]{3,8}\b|rgba?\(/i);
  });

  it("the hero paints at once: no entrance fade, rise or delay on its words, actions or capture (RD-F-44)", async () => {
    const html = await page("welcome", off({ signupMode: "public" }));
    const hero = html.slice(
      html.indexOf('aria-labelledby="hero"'),
      html.indexOf('aria-labelledby="today"'),
    );
    expect(hero).toContain('id="hero"');
    expect(hero).not.toMatch(/data-reveal|landing-rise|landing-settle|--i:/);
    // (The CTA's Suspense skeleton may pulse; that is a placeholder, not an
    // entrance: nothing in the hero starts hidden or waits.)
    expect(hero).not.toMatch(
      /\bopacity-0\b|\bdelay-|animation-delay|\bin-fade/,
    );
    const css = fs.readFileSync(
      path.join(REPO_ROOT, "src/app/(marketing)/marketing.css"),
      "utf8",
    );
    expect(css).not.toMatch(/landing-rise|landing-settle/);
  });

  it("the sticky capsule never hides a focused element: the page scrolls with room for it", () => {
    const css = fs.readFileSync(
      path.join(REPO_ROOT, "src/app/(marketing)/marketing.css"),
      "utf8",
    );
    expect(css).toMatch(
      /html:has\(\.marketing-capsule\) \{\s*scroll-padding-top: 5rem;/,
    );
    // The public frame never scrolls sideways, and stays a non-scrolling box
    // (clip, not hidden) so the sticky header keeps working.
    const layout = fs.readFileSync(
      path.join(REPO_ROOT, "src/app/(marketing)/layout.tsx"),
      "utf8",
    );
    expect(layout).toMatch(/className="[^"]*\boverflow-x-clip\b/);
    expect(layout).not.toMatch(/overflow-(x-)?hidden/);
  });

  it("the header capsule is the one glass surface, with an opaque fallback in forced colors (RD-F-33)", () => {
    const frame = fs.readFileSync(
      path.join(REPO_ROOT, "src/components/marketing/marketing-frame.tsx"),
      "utf8",
    );
    expect(frame).toMatch(/className="marketing-capsule glass layered-float/);
    const css = fs.readFileSync(
      path.join(REPO_ROOT, "src/app/(marketing)/marketing.css"),
      "utf8",
    );
    expect(css).toMatch(
      /@media \(forced-colors: active\) \{\s*\.marketing-capsule \{\s*backdrop-filter: none;\s*background-color: Canvas;\s*border: 1px solid CanvasText;/,
    );
    // The demo's checked option keeps an outline when its fill is dropped.
    expect(css).toMatch(
      /\[data-demo-picker\] label:has\(:checked\) \{\s*outline: 2px solid Highlight;/,
    );
    // No other glass on the landing.
    const landing = fs.readFileSync(
      path.join(REPO_ROOT, "src/app/(marketing)/welcome/page.tsx"),
      "utf8",
    );
    const demo = fs.readFileSync(
      path.join(REPO_ROOT, "src/components/marketing/progression-demo.tsx"),
      "utf8",
    );
    for (const src of [landing, demo]) expect(src).not.toMatch(/\bglass\b/);
  });

  it("The call carries the progression demo, usable without JavaScript, beside the Exercise capture (RD-F-36, RD-F-38)", async () => {
    const html = await page("welcome", off());
    const call = html.slice(
      html.indexOf('aria-labelledby="call"'),
      html.indexOf('aria-labelledby="effort"'),
    );
    const { buildProgressionDemo, DEMO_LABEL } =
      await import("@/lib/marketing/progression-demo");
    const demo = buildProgressionDemo();
    expect(text(call)).toContain(DEMO_LABEL);
    expect(text(call)).toContain("Logging is free. The call is Pro.");
    // Native radios, the first checked: the CSS shows its panel with no script.
    expect(call.match(/type="radio"/g)).toHaveLength(3);
    expect(call).toMatch(
      /value="progress"[^>]*checked=""|checked=""[^>]*value="progress"/,
    );
    expect(call.match(/data-demo-panel="/g)).toHaveLength(3);
    for (const sc of demo.scenarios) {
      expect(text(call)).toContain(sc.recommendation.action);
      expect(text(call)).toContain(sc.recommendation.evidence);
    }
    // The live region exists before any switch, and is empty.
    expect(call).toMatch(/<p aria-live="polite" class="sr-only"><\/p>/);
    // Phones: one result card with the sets behind Show the sets; from
    // 1024 px the three steps.
    expect(text(call)).toContain("Show the sets");
    expect(text(call)).toContain("1 · Logged sets");
    // The live Exercise capture, both forms.
    expect(call).toContain('data-shot="exercise" data-form="desktop"');
    expect(call).toContain('data-shot="exercise" data-form="phone"');
    // No rolling number (RD-F-37).
    expect(call).not.toMatch(/odo|data-digit/);
  });

  it("sections are sheets with curved tops, stacked in order; the bands are dark sheets (RD-F-34)", async () => {
    const html = await page("welcome", off());
    const sections = [
      ...html.matchAll(
        /<section aria-labelledby="([^"]+)"[^>]*class="([^"]*)"/g,
      ),
    ];
    const curved = sections.filter((m) => m[2].includes("rounded-t-[40px]"));
    expect(curved.map((m) => m[1])).toEqual([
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
    ]);
    for (const band of ["effort", "boundary", "get-started"]) {
      const m = sections.find((x) => x[1] === band)!;
      const cls = m[2].split(/\s+/);
      expect(cls[0]).toBe("dark");
      for (const c of ["relative", "isolate", "overflow-hidden", "bg-canvas"])
        expect(cls).toContain(c);
    }
    // Each band's photograph carries the scroll-ease hook.
    expect((html.match(/landing-band-photo/g) ?? []).length).toBe(3);
  });

  it("hero actions stack full width below 640 px and sit side by side from it (RD-D-97)", async () => {
    const html = await page("welcome", off({ signupMode: "public" }));
    // The calls to action stream in after the shell, so read the whole page:
    // the hero and the closing card each hold two actions.
    expect(
      (html.match(/class="flex w-full flex-wrap gap-3 sm:w-auto/g) ?? [])
        .length,
    ).toBe(2);
    expect((html.match(/w-full sm:w-auto md:h-12/g) ?? []).length).toBe(4);
  });

  it("masks the server-resolved parts for the baselines (RD-D-37)", async () => {
    const html = await page("welcome", off());
    // Two calls to action (hero, closing) and the Pro availability line.
    expect((html.match(/data-visual-mask/g) ?? []).length).toBe(3);
  });
});

describe("pricing (design Screen 2)", () => {
  it("lists Free first, then Pro at the display prices", async () => {
    const t = text(await page("pricing", off()));
    expect(t.indexOf("$0")).toBeLessThan(t.indexOf("$4.99 / month"));
    expect(t).toContain("$4.99 / month");
    expect(t).toContain("$39.99 / year");
    expect(t).not.toMatch(/no card\b/i);
  });

  it.each([
    off(),
    off({ signupMode: "public" }),
    off({ signupMode: "closed" }),
    off({ signedIn: true }),
  ])("billing off: Not on sale yet, and no way to pay (%#)", async (ctx) => {
    const html = await page("pricing", ctx);
    const t = text(html);
    expect(t).toContain("Not on sale yet");
    expect(t).toContain("Pro subscriptions aren't on sale yet");
    // No ACTION toward paying: no link or button labelled for it. (Plan
    // descriptions like "unless you subscribe" are words, not actions.) The
    // page's actions are really read: the Free card's action is among them.
    const labels = actions(html);
    expect(labels).toContain(resolveCta(ctx).primary.label);
    expect(labels.join(" | ")).not.toMatch(/subscribe|buy|pay|checkout/i);
    expect(html).not.toContain('href="/settings/billing"');
  });

  it("billing on: no 'Not on sale' wording; signed-in Pro action goes to Plan & Billing, not Checkout", async () => {
    const html = await page(
      "pricing",
      off({ signedIn: true, billingEnabled: true }),
    );
    expect(text(html)).not.toContain("Not on sale yet");
    expect(html).toContain('href="/settings/billing"');
    expect(html).not.toMatch(/checkout\.stripe/i);
  });

  it("billing on, signed out, invite: Pro action needs an invite code", async () => {
    const t = text(
      await page(
        "pricing",
        off({ signupMode: "invite", billingEnabled: true }),
      ),
    );
    expect(t).toContain("Join with an invite code");
  });
});

describe("marketing truth (P21-AC8)", () => {
  const MARKETING_FILES = [
    "src/lib/marketing/copy.ts",
    // The public plan lists live in the shared package since A6 (RD-A6-2).
    "../../packages/shared/src/billing/features.ts",
    "src/lib/marketing/cta.ts",
    "src/lib/marketing/screenshots.ts",
    "src/lib/marketing/claims.ts",
    "src/app/(marketing)/welcome/page.tsx",
    "src/app/(marketing)/pricing/page.tsx",
    "src/app/(marketing)/changelog/page.tsx",
    "src/components/marketing/mode-cta.tsx",
    "src/components/marketing/marketing-frame.tsx",
    "src/components/marketing/availability.tsx",
    "src/components/marketing/screenshot-frame.tsx",
    "src/components/marketing/help-link.tsx",
    "src/components/marketing/marketing-nav.tsx",
    "src/components/marketing/copy-code.tsx",
    // GainPeak 2.0 F3: the landing's demo and frame pieces.
    "src/lib/marketing/progression-demo.ts",
    "src/components/marketing/progression-demo.tsx",
    "src/components/marketing/progression-demo-enhancer.tsx",
    "src/components/marketing/landing-motion.tsx",
    "src/components/marketing/photo-band.tsx",
  ];

  it("uses none of the banned phrases", async () => {
    const { BANNED_PHRASES } = await import("@/lib/marketing/copy");
    for (const file of MARKETING_FILES) {
      let src = fs.readFileSync(path.join(REPO_ROOT, file), "utf8");
      // The banned list itself (and the module doc) are the only places the
      // phrases may appear.
      src = src.replace(/export const BANNED_PHRASES[\s\S]*?\] as const;/, "");
      src = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
      for (const phrase of BANNED_PHRASES) {
        expect([file, phrase, src.toLowerCase().includes(phrase)]).toEqual([
          file,
          phrase,
          false,
        ]);
      }
    }
  });

  it("rendered pages carry no exclamation marks, invented numbers, or social proof", async () => {
    for (const which of ["welcome", "pricing"] as const) {
      const t = text(await page(which, off({ signupMode: "public" })));
      expect(t).not.toContain("!");
      expect(t).not.toMatch(
        /\b\d[\d,]*\+? (lifters|users|members|athletes)\b/i,
      );
      expect(t).not.toMatch(/★|\bstars?\b|testimonial|\brated\b|\breviews?\b/i);
      expect(t).not.toMatch(/limited time|only \d+ left|spots? left|hurry/i);
    }
  });

  it("Pro names only capabilities the code gates today (no plan import, coaching, or generation)", async () => {
    const { PRO_FEATURES } = await import("@/lib/marketing/copy");
    const all = PRO_FEATURES.join(" ").toLowerCase();
    expect(all).not.toMatch(/import|coach|program|generate|\bai\b/);
  });

  it("Free keeps capture, history, and export, with no ads", async () => {
    const { FREE_FEATURES } = await import("@/lib/marketing/copy");
    const free = FREE_FEATURES.join(" ").toLowerCase();
    for (const word of ["logging", "history", "export", "no ads"]) {
      expect(free).toContain(word);
    }
  });
});

describe("screenshot frames (spec §9.5)", () => {
  it("every captured frame is one <picture> with one <img>, and every <source> has dimensions", async () => {
    const html = await page("welcome", off());
    const pictures = html.match(/<picture[\s\S]*?<\/picture>/g) ?? [];
    for (const p of pictures) {
      expect(p.match(/<img /g)).toHaveLength(1);
      for (const src of p.match(/<source [^>]*>/g) ?? []) {
        expect(src).toMatch(/width="\d+"/);
        expect(src).toMatch(/height="\d+"/);
      }
    }
    // At most one eager image: the hero's phone capture once it exists.
    expect((html.match(/loading="eager"/g) ?? []).length).toBeLessThanOrEqual(
      1,
    );
  });

  it("frames every shot the design places, in its form", async () => {
    const html = await page("welcome", off());
    for (const [shot, form] of [
      ["today", "desktop"],
      ["today", "phone"],
      ["spotlight", "phone"],
      ["exercise", "desktop"],
      ["exercise", "phone"],
      ["workout", "phone"],
      ["history", "desktop"],
      ["profile", "phone"],
      ["help", "phone"],
    ]) {
      expect(html).toContain(`data-shot="${shot}" data-form="${form}"`);
    }
  });
});

describe("creator promotion placement (OVE-112)", () => {
  it.each([true, false])(
    "pricing never names the BLIZZY code or links to /blizzy (billing on: %s)",
    async (billingEnabled) => {
      const html = await page("pricing", off({ billingEnabled }));
      expect(html).not.toMatch(/blizzy/i);
      expect(text(html)).not.toMatch(/discount code|promo code/i);
    },
  );

  it("the landing page never names the BLIZZY code", async () => {
    const html = await page("welcome", off({ billingEnabled: true }));
    expect(html).not.toMatch(/blizzy/i);
  });
});

describe("the trial, explained once on /pricing (OVE-118)", () => {
  const sentence = (html: string, needle: string) =>
    text(html).split(needle).length - 1;

  it("explains it above the plans: automatic, upgrade any time, Free or Pro at the end", async () => {
    const t = text(await page("pricing", off({ billingEnabled: true })));
    const explainer = t.indexOf(
      "Every new account starts with 14 days of Pro, free",
    );
    expect(explainer).toBeGreaterThan(-1);
    expect(explainer).toBeLessThan(t.indexOf("$0"));
    expect(t).toContain("It starts on its own when you sign up.");
    expect(t).toContain(
      "Subscribe to Pro during the trial, for $4.99 a month or $39.99 a year.",
    );
    expect(t).toContain(
      "Subscribe to keep Pro, or do nothing and your account moves to Free on its own.",
    );
    expect(t).toContain("Free for your first 14 days.");
    expect(t).toContain(
      "Your account moves here when the trial ends, unless you've subscribed.",
    );
  });

  it("answers the trial questions, including that upgrading early starts billing that day", async () => {
    const t = text(await page("pricing", off({ billingEnabled: true })));
    for (const q of [
      "How does the free trial work?",
      "Can I upgrade before the trial ends?",
      "What happens when the trial ends?",
    ])
      expect(t).toContain(q);
    expect(t).toContain(
      "Paid billing starts that day, and the rest of the free trial isn't added on.",
    );
  });

  it("never offers a way to pay while billing is off", async () => {
    const t = text(await page("pricing", off({ billingEnabled: false })));
    expect(t).toContain(
      "Pro subscriptions aren't on sale yet. When they are, you can subscribe during the trial or after it.",
    );
    expect(t).toContain("Not yet: Pro subscriptions aren't on sale.");
    expect(t).not.toContain("Subscribe to Pro during the trial");
    expect(t).not.toContain("Subscribe to keep Pro");
    expect(t).not.toContain("Paid billing starts that day");
    expect(t).toContain(
      "Free forever. Your account moves here when the trial ends.",
    );
    expect(t).not.toContain("unless you've subscribed");
  });

  it("is said once, not under every card (public signup mode)", async () => {
    const html = await page(
      "pricing",
      off({ signupMode: "public", billingEnabled: true }),
    );
    expect(sentence(html, "No credit card")).toBe(0);
    expect(sentence(html, "no credit card to enter")).toBe(1);
  });

  it("the landing note is short and plain, with no 'no card'", async () => {
    const { TRIAL_NOTE } = await import("@/lib/marketing/cta");
    expect(TRIAL_NOTE).toBe(
      "Every new account gets 14 days of Pro, free. No credit card needed.",
    );
    expect(TRIAL_NOTE).not.toMatch(/no card\b/i);
  });
});

describe("/pricing during the free-Pro period (OVE-266)", () => {
  it("says Pro is included for everyone, with no way to pay and no 'not on sale' line", async () => {
    const html = await page(
      "pricing",
      off({ signupMode: "public", billingEnabled: false, freeProPeriod: true }),
    );
    const t = text(html);
    expect(t).toContain("Included for everyone right now");
    expect(t).toContain(
      "Pro is currently included for everyone at no charge. Paid subscriptions are temporarily unavailable.",
    );
    expect(t).not.toContain("Not on sale yet");
    // No sentence on the page contradicts it (independent review, OVE-266).
    expect(t).not.toMatch(/on sale/i);
    expect(t).not.toContain("moves to Free on its own");
    expect(t).not.toContain("Your account moves here when the trial ends");
    expect(t).toContain(
      "While Pro is included for everyone, your account keeps Pro when the trial ends.",
    );
    expect(t).toContain(
      "Not right now. Pro is currently included for everyone at no charge",
    );
    expect(html).not.toContain('href="/settings/billing"');
    expect(t.toLowerCase()).not.toMatch(
      /lifetime|free forever for pro|pro is free forever/,
    );
  });
});
