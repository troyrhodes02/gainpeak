/**
 * Public Landing Page & Changelog — L1 (OVE-96; spec §7, §14; design §6.9).
 * Routing: the public root is the landing page for signed-out visitors and
 * Today for signed-in lifters, with no loops and no loosening of the
 * protected app. CTA truth: every (signed in × signup mode × billing) row.
 */
import {
  LANDING_PATH,
  MARKETING_PATHS,
  isPublicPath,
  routeRedirect,
  routeRewrite,
} from "@/lib/auth-routes";
import {
  CLOSED_NOTE,
  FAIL_CLOSED_CONTEXT,
  INVITE_NOTE,
  TRIAL_NOTE,
  resolveCta,
  type MarketingContext,
} from "@/lib/marketing/cta";
import {
  INDEXABLE_PUBLIC_PATHS,
  PUBLIC_SITE_ORIGIN,
  canonicalUrl,
  isProductionDeployment,
} from "@/lib/marketing/site";

const mockContext = jest.fn<Promise<MarketingContext>, []>();
jest.mock("@/lib/marketing/context", () => ({
  getMarketingContext: () => mockContext(),
}));

describe("public root routing (RD-4)", () => {
  it("rewrites signed-out / to the landing page and never redirects it", () => {
    expect(routeRewrite("/", false)).toBe(LANDING_PATH);
    expect(routeRedirect("/", false)).toBeNull();
  });

  it("leaves signed-in / alone: Today, no rewrite, no redirect", () => {
    expect(routeRewrite("/", true)).toBeNull();
    expect(routeRedirect("/", true)).toBeNull();
  });

  it("rewrites only the exact root", () => {
    for (const p of ["/plan", "/welcome", "/pricing", "//", "/today"]) {
      expect(routeRewrite(p, false)).toBeNull();
    }
  });

  it.each([
    ...MARKETING_PATHS,
    "/robots.txt",
    "/sitemap.xml",
    "/manifest.webmanifest",
  ])(
    "%s is reachable signed in and signed out (no redirect either way)",
    (path) => {
      expect(isPublicPath(path)).toBe(true);
      expect(routeRedirect(path, false)).toBeNull();
      expect(routeRedirect(path, true)).toBeNull();
    },
  );

  it.each([
    "/plan",
    "/plan/new",
    "/history",
    "/goals",
    "/gyms",
    "/exercises",
    "/feedback",
    "/log/start",
    "/settings",
    "/settings/billing",
    "/settings/whats-new",
    "/admin",
    "/admin/accounts",
    "/api/anything",
    "/pricingx",
    // OVE-118: the /blizzy page was removed; its path is no longer public.
    "/blizzy",
    "/blizzy-other",
  ])("%s still requires an auth session (signed out → /login)", (path) => {
    expect(isPublicPath(path)).toBe(false);
    expect(routeRedirect(path, false)).toBe("/login");
  });

  it("still sends a signed-in visitor from the sign-in doors to Today only", () => {
    expect(routeRedirect("/login", true)).toBe("/");
    expect(routeRedirect("/signup", true)).toBe("/");
    // …and Today itself never redirects anywhere (no loop).
    expect(routeRedirect("/", true)).toBeNull();
  });
});

describe("CTA matrix (design §6.9; RD-5/RD-6)", () => {
  const ctx = (
    signedIn: boolean,
    signupMode: MarketingContext["signupMode"],
    billingEnabled: boolean,
  ): MarketingContext => ({ signedIn, signupMode, billingEnabled });

  const rows: [
    MarketingContext,
    string,
    string,
    string | null,
    string | null,
  ][] = [
    // ctx, primary label, primary href, note, pro href
    [ctx(true, "closed", false), "Open GainPeak", "/", null, null],
    [ctx(true, "invite", false), "Open GainPeak", "/", null, null],
    [ctx(true, "public", false), "Open GainPeak", "/", null, null],
    [
      ctx(true, "closed", true),
      "Open GainPeak",
      "/",
      null,
      "/settings/billing",
    ],
    [
      ctx(true, "invite", true),
      "Open GainPeak",
      "/",
      null,
      "/settings/billing",
    ],
    [
      ctx(true, "public", true),
      "Open GainPeak",
      "/",
      null,
      "/settings/billing",
    ],
    [
      ctx(false, "public", false),
      "Create an account",
      "/signup",
      TRIAL_NOTE,
      null,
    ],
    [
      ctx(false, "public", true),
      "Create an account",
      "/signup",
      TRIAL_NOTE,
      "/signup",
    ],
    [
      ctx(false, "invite", false),
      "Join with an invite code",
      "/signup",
      INVITE_NOTE,
      null,
    ],
    [
      ctx(false, "invite", true),
      "Join with an invite code",
      "/signup",
      INVITE_NOTE,
      "/signup",
    ],
    [ctx(false, "closed", false), "Sign in", "/login", CLOSED_NOTE, null],
    [ctx(false, "closed", true), "Sign in", "/login", CLOSED_NOTE, "/login"],
  ];

  it.each(rows)("%o → %s", (context, label, href, note, proHref) => {
    const cta = resolveCta(context);
    expect(cta.primary).toEqual({ label, href });
    expect(cta.note).toBe(note);
    expect(cta.pro?.href ?? null).toBe(proHref);
  });

  it("covers all 12 combinations exactly once", () => {
    const keys = new Set(
      rows.map(([c]) => `${c.signedIn}|${c.signupMode}|${c.billingEnabled}`),
    );
    expect(keys.size).toBe(12);
  });

  it("billing off never yields any action toward subscribing or checkout", () => {
    for (const [c] of rows.filter(([c]) => !c.billingEnabled)) {
      const cta = resolveCta(c);
      expect(cta.pro).toBeNull();
      const actions = [cta.primary, cta.secondary].filter(Boolean);
      for (const a of actions) {
        expect(a!.href).not.toBe("/settings/billing");
        expect(a!.label.toLowerCase()).not.toMatch(
          /subscribe|buy|pay|checkout/,
        );
      }
    }
  });

  it("closed mode never offers signup (and no mode offers a waitlist)", () => {
    for (const [c] of rows) {
      const cta = resolveCta(c);
      const all = [cta.primary, cta.secondary, cta.pro].filter(Boolean);
      for (const a of all)
        expect(a!.label.toLowerCase()).not.toMatch(
          /waitlist|notify|early access/,
        );
      if (!c.signedIn && c.signupMode === "closed") {
        for (const a of all) expect(a!.href).not.toBe("/signup");
        expect(cta.closed).toBe(true);
      }
    }
  });

  it("invite mode says a code is required", () => {
    const cta = resolveCta(ctx(false, "invite", false));
    expect(cta.primary.label).toMatch(/invite code/i);
    expect(cta.note).toMatch(/invite code/i);
  });

  it("a signed-in visitor is always offered the app and never a sign-in", () => {
    for (const [c] of rows.filter(([c]) => c.signedIn)) {
      const cta = resolveCta(c);
      expect(cta.primary.href).toBe("/");
      expect(cta.secondary).toBeNull();
    }
  });

  it("fails closed", () => {
    expect(FAIL_CLOSED_CONTEXT).toEqual({
      signedIn: false,
      signupMode: "closed",
      billingEnabled: false,
      freeProPeriod: false,
    });
    expect(resolveCta(FAIL_CLOSED_CONTEXT).primary.href).toBe("/login");
  });
});

describe("site constants (RD-15)", () => {
  it("uses the owner-confirmed canonical host", () => {
    expect(PUBLIC_SITE_ORIGIN).toBe("https://www.overloadtraining.app");
    expect(canonicalUrl("/")).toBe("https://www.overloadtraining.app/");
    expect(canonicalUrl("/pricing")).toBe(
      "https://www.overloadtraining.app/pricing",
    );
  });

  it("indexes only public pages, never app/auth/admin routes", () => {
    for (const p of INDEXABLE_PUBLIC_PATHS) {
      expect(p === "/" || isPublicPath(p)).toBe(true);
      expect(p).not.toMatch(
        /^\/(login|signup|welcome|settings|admin|api|plan|history)/,
      );
    }
  });

  it("treats only VERCEL_ENV=production as production", () => {
    expect(isProductionDeployment({ VERCEL_ENV: "production" })).toBe(true);
    expect(isProductionDeployment({ VERCEL_ENV: "preview" })).toBe(false);
    expect(isProductionDeployment({})).toBe(false);
  });
});

jest.mock("next/server", () => ({ connection: jest.fn(async () => {}) }));

describe("robots.txt (RD-15)", () => {
  const original = process.env.VERCEL_ENV;
  afterEach(() => {
    if (original === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = original;
  });

  it("disallows everything outside production", async () => {
    delete process.env.VERCEL_ENV;
    const { default: robots } = await import("@/app/robots");
    expect(await robots()).toEqual({
      rules: { userAgent: "*", disallow: "/" },
    });
  });

  it("allows only the public pages in production and points at the sitemap", async () => {
    process.env.VERCEL_ENV = "production";
    const { default: robots } = await import("@/app/robots");
    const r = await robots();
    const rules = r.rules as { allow: string[]; disallow: string };
    expect(rules.disallow).toBe("/");
    expect(rules.allow).toEqual([
      "/$",
      "/pricing",
      "/changelog",
      "/help", // Overload 2.0 A5: Help & guides replaced /support
      "/privacy", // OVE-265
      // Assets public pages need (review finding 1): JS/CSS, social card,
      // icons, brand images, and the landing screenshots.
      "/_next/static/",
      "/_next/image",
      "/marketing/",
      "/brand/",
      "/opengraph-image",
      "/icon",
      "/apple-icon",
      "/favicon.ico",
      "/manifest.webmanifest",
    ]);
    // Still nothing private: no app, auth, admin, or API path is allowed.
    for (const a of rules.allow) {
      expect(a).not.toMatch(
        /^\/(login|signup|settings|admin|api|plan|history|welcome)/,
      );
    }
    expect(r.sitemap).toBe("https://www.overloadtraining.app/sitemap.xml");
  });

  it("sitemap lists the indexable pages on the canonical origin", async () => {
    const { default: sitemap } = await import("@/app/sitemap");
    const urls = sitemap().map((e) => e.url);
    expect(urls.slice(0, INDEXABLE_PUBLIC_PATHS.length)).toEqual(
      INDEXABLE_PUBLIC_PATHS.map(canonicalUrl),
    );
  });

  // Overload 2.0 A5 (spec §10.1, RD-A5-23): every public Help topic and web
  // article follows, on the canonical origin; never /support or /you/help.
  it("sitemap adds every public Help topic and web article", async () => {
    const { default: sitemap } = await import("@/app/sitemap");
    const { articlesFor } = await import("@overload/shared/help/catalog");
    const { HELP_TOPICS } = await import("@overload/shared/help/topics");
    const urls = sitemap().map((e) => e.url);
    expect(urls).toContain("https://www.overloadtraining.app/help");
    for (const t of HELP_TOPICS) {
      expect(urls).toContain(
        `https://www.overloadtraining.app/help/topic/${t.id}`,
      );
    }
    for (const a of articlesFor("web")) {
      expect(urls).toContain(`https://www.overloadtraining.app/help/${a.id}`);
    }
    // The two web-only billing articles are on the web, so they are listed.
    expect(urls).toContain(
      "https://www.overloadtraining.app/help/subscribe-on-iphone",
    );
    // 62 A5 articles plus Overload 2.0 B's `your-profile` (RD-B-135),
    // C's `show-to-friends` (RD-C-31) and GainPeak E8c-2's units article.
    expect(urls).toContain(
      "https://www.overloadtraining.app/help/your-profile",
    );
    expect(urls).toContain(
      "https://www.overloadtraining.app/help/show-to-friends",
    );
    expect(urls).toContain(
      "https://www.overloadtraining.app/help/use-kilograms-or-pounds",
    );
    expect(urls).toHaveLength(
      INDEXABLE_PUBLIC_PATHS.length + HELP_TOPICS.length + 65,
    );
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls.some((u) => /\/support|\/you\//.test(u))).toBe(false);
  });
});

/**
 * Overload 2.0 D (spec §8.5; RD-D-9, RD-D-67): the phone header has no menu
 * button. Its `header-compact` placement shows "Sign in" and the primary
 * action with short labels so both fit at 390 px; the hrefs are resolveCta's,
 * and each accessible name is its visible label.
 */
describe("header-compact placement (RD-D-67)", () => {
  async function compact(ctx: MarketingContext) {
    mockContext.mockResolvedValue(ctx);
    const React = await import("react");
    const { renderToReadableStream } = await import("react-dom/server");
    const { ModeCta } = await import("@/components/marketing/mode-cta");
    const stream = await renderToReadableStream(
      React.createElement(ModeCta, { placement: "header-compact" }),
    );
    await stream.allReady;
    const html = await new Response(stream).text();
    return [...html.matchAll(/<a ([^>]*)>([\s\S]*?)<\/a>/g)].map((m) => ({
      href: /href="([^"]+)"/.exec(m[1])?.[1],
      label: m[2].replace(/<[^>]+>/g, "").trim(),
      ariaLabel: /aria-label=/.test(m[1]),
    }));
  }

  const base: MarketingContext = {
    signedIn: false,
    signupMode: "public",
    billingEnabled: false,
  };

  it.each<[string, MarketingContext, { href: string; label: string }[]]>([
    [
      "public",
      base,
      [
        { href: "/login", label: "Sign in" },
        { href: "/signup", label: "Create account" },
      ],
    ],
    [
      "invite (legacy)",
      { ...base, signupMode: "invite" },
      [
        { href: "/login", label: "Sign in" },
        { href: "/signup", label: "Join" },
      ],
    ],
    [
      "closed",
      { ...base, signupMode: "closed" },
      [{ href: "/login", label: "Sign in" }],
    ],
    [
      "signed in",
      { ...base, signedIn: true },
      [{ href: "/", label: "Open GainPeak" }],
    ],
  ])("%s", async (_name, ctx, expected) => {
    const links = await compact(ctx);
    expect(links.map(({ href, label }) => ({ href, label }))).toEqual(expected);
    // The accessible name is the visible label: no aria-label overrides it.
    expect(links.every((l) => !l.ariaLabel)).toBe(true);
    // The hrefs are resolveCta's.
    const cta = resolveCta(ctx);
    expect(links.at(-1)?.href).toBe(cta.primary.href);
  });

  it("shortens only the two long labels, and never changes resolveCta", async () => {
    const { COMPACT_LABELS } = await import("@/components/marketing/mode-cta");
    expect(COMPACT_LABELS).toEqual({
      "Create an account": "Create account",
      "Join with an invite code": "Join",
    });
    expect(resolveCta(base).primary.label).toBe("Create an account");
  });

  it("below 390 px the capsule header shows the mark alone, so 320–389 px never scroll sideways (RD-D-93, RD-F-32)", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const src = fs.readFileSync(
      path.resolve(
        __dirname,
        "..",
        "..",
        "src/components/marketing/marketing-frame.tsx",
      ),
      "utf8",
    );
    // The capsule floats 12 px in from each edge with 12 px inside it, so it
    // has 48 px less than the viewport: the full lockup needs 390 px.
    expect(src).toContain(
      '<GainPeakLockup size="md" className="max-[389px]:hidden" />',
    );
    expect(src).toMatch(
      /<GainPeakLockup\s+size="md"\s+markOnly\s+className="hidden max-\[389px\]:inline-flex"\s+\/>/,
    );
    expect(src).toMatch(/<header className="[^"]*\bpx-3\b[^"]*\bmd:px-4\b/);
    expect(src).toMatch(
      /className="flex h-13 items-center gap-3 px-3 md:gap-5 md:px-4 lg:px-5"/,
    );
    // The mark alone is named for assistive technology.
    const lockup = fs.readFileSync(
      path.resolve(
        __dirname,
        "..",
        "..",
        "src/components/brand/gainpeak-lockup.tsx",
      ),
      "utf8",
    );
    expect(lockup).toContain('alt={markOnly ? "GainPeak" : ""}');
  });

  it("the public header has no menu button or sheet (RD-D-9)", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const dir = path.resolve(__dirname, "..", "..", "src/components/marketing");
    for (const f of ["marketing-frame.tsx", "marketing-nav.tsx"]) {
      const src = fs.readFileSync(path.join(dir, f), "utf8");
      expect(src).not.toMatch(/SiteMobileNav|Sheet|Open menu|\bMenu\b/);
    }
    expect(
      fs.readFileSync(path.join(dir, "marketing-frame.tsx"), "utf8"),
    ).toContain('placement="header-compact"');
  });
});
