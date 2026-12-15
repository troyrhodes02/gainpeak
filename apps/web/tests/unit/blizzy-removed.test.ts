/**
 * OVE-118: the /blizzy page and its first-party attribution are removed. The
 * BLIZZY code reaches people only through the creator's videos and word of
 * mouth: no public page names it or links to it, no request sets the old
 * campaign cookie, and signup records no campaign. The Stripe promotion code
 * itself (entered on Stripe's own Checkout page) is unchanged.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";

const getUser = jest.fn(async () => ({
  data: { user: null as null | { id: string } },
}));
jest.mock("@supabase/ssr", () => ({
  createServerClient: jest.fn(() => ({ auth: { getUser } })),
}));
jest.mock("@/lib/db", () => ({ prisma: {} }));

import { proxy } from "@/proxy";
import { MARKETING_PATHS, isPublicPath } from "@/lib/auth-routes";
import { INDEXABLE_PUBLIC_PATHS } from "@/lib/marketing/site";
import { BLIZZY } from "@/lib/billing/config";

const REPO_ROOT = path.resolve(__dirname, "..", "..");
/** The workspace root (`apps/web` is REPO_ROOT). */
const WORKSPACE_ROOT = path.resolve(REPO_ROOT, "..", "..");

function srcFiles(dir = path.join(REPO_ROOT, "src")): string[] {
  const out: string[] = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...srcFiles(full));
    else if (/\.(ts|tsx)$/.test(e.name)) out.push(full);
  }
  return out;
}

describe("the /blizzy page is gone", () => {
  it("has no route file, and is neither public nor indexable", () => {
    expect(
      fs.existsSync(path.join(REPO_ROOT, "src/app/(marketing)/blizzy")),
    ).toBe(false);
    expect(MARKETING_PATHS as readonly string[]).not.toContain("/blizzy");
    expect(INDEXABLE_PUBLIC_PATHS as readonly string[]).not.toContain(
      "/blizzy",
    );
    expect(isPublicPath("/blizzy")).toBe(false);
  });

  it("no source file links to it", () => {
    const linking = srcFiles().filter((f) =>
      /["'`]\/blizzy\b/.test(fs.readFileSync(f, "utf8")),
    );
    expect(linking).toEqual([]);
  });

  it("no request sets the old campaign cookie", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    for (const p of ["/blizzy", "/", "/pricing", "/signup"]) {
      const res = await proxy(
        new NextRequest(new URL(p, "https://www.overloadtraining.app")),
      );
      const cookies = res.headers.getSetCookie().join("\n");
      expect([p, cookies.includes("ovl_campaign=")]).toEqual([p, false]);
    }
  });

  it("signup and profile creation no longer record a campaign", () => {
    for (const rel of [
      "src/app/signup/actions.ts",
      "src/lib/accounts/signup.ts",
      "src/lib/data/account.ts",
      "src/proxy.ts",
    ]) {
      const src = fs.readFileSync(path.join(REPO_ROOT, rel), "utf8");
      expect([rel, /signupCampaign|ovl_campaign|campaign/i.test(src)]).toEqual([
        rel,
        false,
      ]);
    }
  });
});

// ── Overload 2.0 D PR 1 (spec §8.1, RD-D-34 amended) ────────────────────────

/**
 * Local, git-ignored Supabase CLI state, never source: `.temp` (which holds
 * a local runtime's secrets), `.branches`, and installed packages. Skipped
 * by name under the two `supabase` roots only (RD-D-78); every other root
 * is read in full.
 */
const SUPABASE_SKIPPED_DIRS: ReadonlySet<string> = new Set([
  ".temp",
  ".branches",
  "node_modules",
]);
const NO_SKIP: ReadonlySet<string> = new Set();

/**
 * Every source root a person's screen can be built from, the web's public
 * assets (binary files included, read as bytes; RD-D-78), and the Supabase
 * project config. `supabase/` is the tracked `apps/web/supabase/` (the web's
 * paths are relative to `apps/web`, CLAUDE.md "Paths"); the root
 * `supabase/` is scanned too when a local CLI has made one.
 */
const SCANNED_ROOTS: readonly { root: string; skip: ReadonlySet<string> }[] = [
  { root: "apps/web/src", skip: NO_SKIP },
  { root: "packages/shared/src", skip: NO_SKIP },
  { root: "apps/mobile/src", skip: NO_SKIP },
  { root: "apps/web/public", skip: NO_SKIP },
  { root: "apps/web/supabase", skip: SUPABASE_SKIPPED_DIRS },
  { root: "supabase", skip: SUPABASE_SKIPPED_DIRS },
];

/**
 * The only files that may name the campaign, each by its exact path (a
 * directory prefix is never allowed). The admin pages and their data, the
 * billing constant and its comment, and the in-app reminder for accounts
 * recorded from the campaign (RD-D-31): the one place a lifter can see the
 * code, only when Subscribe is offered.
 */
const BLIZZY_ALLOWLIST = [
  "apps/web/src/components/admin/overview.tsx",
  "apps/web/src/app/admin/billing/page.tsx",
  "apps/web/src/lib/admin/types.ts",
  "apps/web/src/lib/admin/overview.ts",
  "apps/web/src/lib/data/admin/billing.ts",
  "apps/web/src/lib/billing/config.ts",
  "apps/web/src/lib/billing/screen.ts",
  "apps/web/src/components/billing/plan-billing.tsx",
] as const;

/**
 * Every regular file under `dir`. A symbolic link fails the walk rather than
 * being skipped or followed (RD-D-78): it could point a guarded name outside
 * the scanned roots, or loop.
 */
function allFiles(dir: string, skip: ReadonlySet<string> = NO_SKIP): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isSymbolicLink()) {
      throw new Error(`symbolic link in a guarded root: ${full}`);
    }
    if (skip.has(e.name)) continue;
    if (e.isDirectory()) out.push(...allFiles(full, skip));
    else if (e.isFile()) out.push(full);
  }
  return out;
}

const rel = (abs: string) =>
  path.relative(WORKSPACE_ROOT, abs).split(path.sep).join("/");

describe("nothing outside the allowlist names BLIZZY (RD-D-34)", () => {
  let cache: string[] | null = null;
  const scanned = () =>
    (cache ??= SCANNED_ROOTS.flatMap(({ root, skip }) =>
      allFiles(path.join(WORKSPACE_ROOT, root), skip),
    ));

  it("the walk fails on a symbolic link, and skips names only where told (self-check)", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "blizzy-guard-"));
    try {
      fs.mkdirSync(path.join(tmp, ".temp"));
      fs.writeFileSync(path.join(tmp, ".temp", "a.ts"), "x");
      expect(allFiles(tmp).map((f) => path.basename(f))).toEqual(["a.ts"]);
      expect(allFiles(tmp, SUPABASE_SKIPPED_DIRS)).toEqual([]);
      fs.symlinkSync(path.join(tmp, ".temp"), path.join(tmp, "link"));
      expect(() => allFiles(tmp)).toThrow(/symbolic link/);
      expect(() => allFiles(tmp, SUPABASE_SKIPPED_DIRS)).toThrow(
        /symbolic link/,
      );
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("scans every source root, the iPhone's, the shared package's and the public assets included", () => {
    const files = scanned();
    for (const root of [
      "apps/web/src",
      "packages/shared/src",
      "apps/mobile/src",
      "apps/web/public",
      "apps/web/supabase",
    ]) {
      expect([root, files.some((f) => rel(f).startsWith(`${root}/`))]).toEqual([
        root,
        true,
      ]);
    }
  });

  it("no file but the eight allowlisted ones matches /blizzy/i", () => {
    const allowed = new Set<string>(BLIZZY_ALLOWLIST);
    const naming = scanned()
      .filter((f) => /blizzy/i.test(fs.readFileSync(f, "latin1")))
      .map(rel)
      .filter((f) => !allowed.has(f));
    expect(naming).toEqual([]);
  });

  it("every allowlisted path still exists, so the list cannot go stale", () => {
    expect(new Set(BLIZZY_ALLOWLIST).size).toBe(8);
    for (const f of BLIZZY_ALLOWLIST) {
      expect([f, fs.existsSync(path.join(WORKSPACE_ROOT, f))]).toEqual([
        f,
        true,
      ]);
    }
  });
});

describe("what D keeps is still there (spec §8.1)", () => {
  it("the schema declares the SignupCampaign enum with blizzy", () => {
    const schema = fs.readFileSync(
      path.join(REPO_ROOT, "prisma/schema.prisma"),
      "utf8",
    );
    expect(schema).toMatch(
      /enum SignupCampaign \{\s*blizzy\s*@@map\("signup_campaign"\)\s*\}/,
    );
  });

  it("migration 9k exists and creates 'blizzy'", () => {
    const sql = fs.readFileSync(
      path.join(
        REPO_ROOT,
        "prisma/migrations/9k_signup_campaign/migration.sql",
      ),
      "utf8",
    );
    expect(sql).toContain(`CREATE TYPE "signup_campaign" AS ENUM ('blizzy');`);
  });

  it("the BLIZZY constant is unchanged", () => {
    expect(BLIZZY.code).toBe("BLIZZY");
    expect(BLIZZY.percentOff).toBe(25);
    expect(BLIZZY.durationMonths).toBe(3);
    expect(BLIZZY.maxRedemptions).toBe(200);
  });

  it("the admin billing card keeps the code and terms under the neutral heading (RD-D-30)", () => {
    const page = fs.readFileSync(
      path.join(REPO_ROOT, "src/app/admin/billing/page.tsx"),
      "utf8",
    );
    expect(page).toContain(">Promotion code</h2>");
    expect(page).not.toContain(">Promotions</h2>");
    expect(page).toContain(
      '{o.promo.code} — {BLIZZY.percentOff}% off Pro for{" "}',
    );
    expect(page.replace(/\s+/g, " ")).toContain(
      "From the creator campaign. Its page closed (OVE-118); Stripe Checkout still accepts the code while it is active in Stripe.",
    );
    expect(page).toContain("await requireAdmin()");
  });
});

/** The URL pattern a route file under `src/app` serves, as path segments. */
function routeSegments(file: string): string[] {
  const dir = path.relative(
    path.join(REPO_ROOT, "src/app"),
    path.dirname(file),
  );
  return dir
    .split(path.sep)
    .filter((s) => s && !/^\(.*\)$/.test(s) && !s.startsWith("@"));
}

/** Whether a route pattern serves `url` (static, [x], [...x], [[...x]]). */
function serves(pattern: string[], url: string): boolean {
  const parts = url.split("/").filter(Boolean);
  for (let i = 0; i < pattern.length; i++) {
    const seg = pattern[i];
    if (/^\[\[\.\.\..+\]\]$/.test(seg)) return true;
    if (/^\[\.\.\..+\]$/.test(seg)) return parts.length > i;
    if (i >= parts.length) return false;
    if (/^\[.+\]$/.test(seg)) continue;
    if (seg !== parts[i]) return false;
  }
  return pattern.length === parts.length;
}

describe("/blizzy stays non-public (spec §8.1)", () => {
  it("the route matcher behaves (self-check)", () => {
    expect(serves(["pricing"], "/pricing")).toBe(true);
    expect(serves(["people", "[username]"], "/people/sam")).toBe(true);
    expect(serves(["[slug]"], "/blizzy")).toBe(true);
    expect(serves(["api", "mobile", "[[...path]]"], "/blizzy")).toBe(false);
    expect(serves([], "/blizzy")).toBe(false);
  });

  it("no page or route handler under src/app serves it", () => {
    const routes = allFiles(path.join(REPO_ROOT, "src/app")).filter((f) =>
      /^(page|route)\.(ts|tsx|js|jsx|mdx)$/.test(path.basename(f)),
    );
    expect(routes.length).toBeGreaterThan(20);
    const serving = routes
      .filter((f) => serves(routeSegments(f), "/blizzy"))
      .map(rel);
    expect(serving).toEqual([]);
  });

  it("next.config has no redirect or rewrite for it", () => {
    const config = fs.readFileSync(
      path.join(REPO_ROOT, "next.config.ts"),
      "utf8",
    );
    expect(config).not.toMatch(/blizzy/i);
  });

  it("no file under apps/web/src holds the path /blizzy, the admin labels included", () => {
    const holding = allFiles(path.join(REPO_ROOT, "src"))
      .filter((f) => /\/blizzy/i.test(fs.readFileSync(f, "latin1")))
      .map(rel);
    expect(holding).toEqual([]);
  });
});
