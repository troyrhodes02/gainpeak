/**
 * Overload 2.0 D (spec §9.2, §11.1; RD-D-54, RD-D-55, RD-D-56): the landing
 * capture script's guards. The host is an allowlist confirmed by `vercel
 * inspect`; accounts are test accounts and nothing runs without --execute;
 * nothing is captured while the page shows "Staging", "Tester" or an email;
 * and the script never asks sharp to keep metadata.
 */
import fs from "node:fs";
import path from "node:path";
import {
  CaptureRefused,
  PRODUCTION_HOSTS,
  STAGING_HOST,
  STAGING_HOSTS,
  VERCEL_SCOPE,
  TOOLBAR_URL,
  allowedEmail,
  assertCapturable,
  assertGreeting,
  checkAccounts,
  checkBaseUrl,
  checkCommit,
  confirmDeployment,
  forbiddenIn,
  parseInspect,
  previewRouteHandler,
  type RouteLike,
} from "../../scripts/marketing-shots/guard";
import { supportEmail } from "@/lib/accounts/support-email";

const SCRIPTS = path.resolve(
  __dirname,
  "..",
  "..",
  "scripts",
  "marketing-shots",
);

describe("capture host allowlist (RD-D-56)", () => {
  it("accepts the staging alias and a branch preview alias", () => {
    expect(checkBaseUrl(`https://${STAGING_HOST}`)).toBe(
      `https://${STAGING_HOST}`,
    );
    expect(
      checkBaseUrl(
        `https://overload-training-git-o2-d-pr3-screens-${VERCEL_SCOPE}.vercel.app/`,
      ),
    ).toBe(
      `https://overload-training-git-o2-d-pr3-screens-${VERCEL_SCOPE}.vercel.app`,
    );
  });

  it("accepts the GainPeak staging domain and both staging branch aliases (GAIN-373)", () => {
    expect(STAGING_HOST).toBe("staging.gainpeak.app");
    expect(STAGING_HOSTS).toEqual([
      "staging.gainpeak.app",
      `gainpeak-git-staging-${VERCEL_SCOPE}.vercel.app`,
      `overload-training-git-staging-${VERCEL_SCOPE}.vercel.app`,
    ]);
    for (const host of STAGING_HOSTS) {
      expect(checkBaseUrl(`https://${host}/`)).toBe(`https://${host}`);
    }
  });

  it("accepts a branch preview alias under the project's GainPeak name", () => {
    expect(
      checkBaseUrl(
        `https://gainpeak-git-o2-f-landing-${VERCEL_SCOPE}.vercel.app`,
      ),
    ).toBe(`https://gainpeak-git-o2-f-landing-${VERCEL_SCOPE}.vercel.app`);
  });

  it("refuses every Production host listed by vercel inspect", () => {
    expect(PRODUCTION_HOSTS).toEqual(
      expect.arrayContaining([
        "overloadtraining.app",
        "www.overloadtraining.app",
        "overload-training.vercel.app",
        `overload-training-${VERCEL_SCOPE}.vercel.app`,
        `overload-training-git-main-${VERCEL_SCOPE}.vercel.app`,
        "overload-training-three.vercel.app",
        // GAIN-373: the GainPeak domains and the renamed project's aliases.
        "gainpeak.app",
        "www.gainpeak.app",
        "gainpeak.vercel.app",
        `gainpeak-${VERCEL_SCOPE}.vercel.app`,
        `gainpeak-git-main-${VERCEL_SCOPE}.vercel.app`,
      ]),
    );
    for (const host of PRODUCTION_HOSTS) {
      expect(() => checkBaseUrl(`https://${host}`)).toThrow(CaptureRefused);
    }
  });

  it("refuses main's alias by name, even in another case", () => {
    expect(() =>
      checkBaseUrl(
        `https://OVERLOAD-TRAINING-GIT-MAIN-${VERCEL_SCOPE}.vercel.app`,
      ),
    ).toThrow(CaptureRefused);
    expect(() =>
      checkBaseUrl(`https://GAINPEAK-GIT-MAIN-${VERCEL_SCOPE}.vercel.app`),
    ).toThrow(CaptureRefused);
  });

  it.each([
    ["localhost", "https://localhost:3000"],
    ["http", `http://${STAGING_HOST}`],
    [
      "a deployment-hash URL",
      `https://overload-training-p0m7x0fu2-${VERCEL_SCOPE}.vercel.app`,
    ],
    [
      "another scope",
      "https://overload-training-git-staging-someone.vercel.app",
    ],
    [
      "another project",
      `https://other-app-git-staging-${VERCEL_SCOPE}.vercel.app`,
    ],
    ["a lookalike suffix", `https://${STAGING_HOST}.evil.example`],
    [
      "a lookalike alias suffix",
      `https://gainpeak-git-staging-${VERCEL_SCOPE}.vercel.app.evil.example`,
    ],
    ["another gainpeak.app subdomain", "https://preview.gainpeak.app"],
    [
      "a GainPeak deployment-hash URL",
      `https://gainpeak-p0m7x0fu2-${VERCEL_SCOPE}.vercel.app`,
    ],
    [
      "http to the staging alias",
      `http://gainpeak-git-staging-${VERCEL_SCOPE}.vercel.app`,
    ],
    ["a path", `https://${STAGING_HOST}/welcome`],
    ["a query", `https://${STAGING_HOST}/?x=1`],
    ["credentials", `https://user:pw@${STAGING_HOST}`],
    ["a port", `https://${STAGING_HOST}:8443`],
    ["not a URL", "staging"],
  ])("refuses %s", (_name, url) => {
    expect(() => checkBaseUrl(url)).toThrow(CaptureRefused);
  });
});

describe("vercel inspect confirmation (RD-D-56)", () => {
  const preview = {
    id: "dpl_abc123",
    url: `overload-training-abc123-${VERCEL_SCOPE}.vercel.app`,
    target: "preview",
    readyState: "READY",
  };

  it("accepts a READY preview", () => {
    expect(parseInspect(JSON.stringify(preview))).toEqual({
      id: "dpl_abc123",
      target: "preview",
      url: preview.url,
      commit: null,
    });
  });

  it("reads the commit when vercel inspect reports one", () => {
    const sha = "6e8492d0ef300d8c793ce838d0bb7a5c5fcd1be2";
    expect(
      parseInspect(
        JSON.stringify({ ...preview, meta: { githubCommitSha: sha } }),
      ).commit,
    ).toBe(sha);
    expect(
      parseInspect(JSON.stringify({ ...preview, gitSource: { sha } })).commit,
    ).toBe(sha);
    expect(
      parseInspect(JSON.stringify({ ...preview, meta: { githubCommitSha: 7 } }))
        .commit,
    ).toBeNull();
  });

  it.each([
    ["a Production target", { ...preview, target: "production" }],
    ["a Production target in capitals", { ...preview, target: "PRODUCTION" }],
    ["a missing target", { ...preview, target: undefined }],
    ["an empty target", { ...preview, target: "" }],
    ["a building deployment", { ...preview, readyState: "BUILDING" }],
    ["an errored deployment", { ...preview, readyState: "ERROR" }],
    ["a missing id", { ...preview, id: undefined }],
  ])("refuses %s", (_name, body) => {
    expect(() => parseInspect(JSON.stringify(body))).toThrow(CaptureRefused);
  });

  it.each([
    ["the human-readable output", "  General\n    target\tpreview\n"],
    ["an empty string", ""],
    ["a JSON array", "[]"],
    ["null", "null"],
  ])("refuses malformed output: %s", (_name, out) => {
    expect(() => parseInspect(out)).toThrow(CaptureRefused);
  });

  it("refuses a command error, a non-zero exit and a timeout", async () => {
    await expect(
      confirmDeployment("https://x", "/tmp", async () => {
        throw new Error("ENOENT");
      }),
    ).rejects.toThrow(CaptureRefused);
    await expect(
      confirmDeployment("https://x", "/tmp", async () => ({
        code: 1,
        stdout: JSON.stringify(preview),
      })),
    ).rejects.toThrow(CaptureRefused);
    await expect(
      confirmDeployment("https://x", "/tmp", () =>
        Promise.reject(new Error("timeout")),
      ),
    ).rejects.toThrow(CaptureRefused);
    await expect(
      confirmDeployment("https://x", "/tmp", async () => ({
        code: 0,
        stdout: JSON.stringify({ ...preview, target: "production" }),
      })),
    ).rejects.toThrow(CaptureRefused);
  });

  it("asks vercel inspect for JSON from the linked directory", async () => {
    const calls: unknown[] = [];
    await confirmDeployment("https://h", "/linked", async (cmd, args, opts) => {
      calls.push([cmd, args, opts.cwd]);
      return { code: 0, stdout: JSON.stringify(preview) };
    });
    expect(calls).toEqual([
      ["vercel", ["inspect", "https://h", "--format=json"], "/linked"],
    ]);
  });
});

describe("--commit against vercel inspect (RD-D-113)", () => {
  const sha = "6e8492d0ef300d8c793ce838d0bb7a5c5fcd1be2";
  const deployment = (commit: string | null) => ({
    id: "dpl_x",
    target: "preview",
    url: "u",
    commit,
  });

  it("matches the full or the short form either way round", () => {
    expect(checkCommit(deployment(sha), sha)).toBe("matched");
    expect(checkCommit(deployment(sha), sha.slice(0, 8))).toBe("matched");
    expect(checkCommit(deployment(sha.slice(0, 7)), sha)).toBe("matched");
    expect(checkCommit(deployment(sha), sha.toUpperCase())).toBe("matched");
  });

  it("refuses a different commit", () => {
    expect(() => checkCommit(deployment(sha), "1f85b058")).toThrow(
      CaptureRefused,
    );
  });

  it("says when vercel inspect reports none", () => {
    expect(checkCommit(deployment(null), sha)).toBe("unreported");
  });

  it.each([[""], ["abc"], ["not-a-sha"], ["g".repeat(40)]])(
    "refuses a malformed --commit %p",
    (commit) => {
      expect(() => checkCommit(deployment(sha), commit)).toThrow(
        CaptureRefused,
      );
    },
  );
});

describe("the capture contexts' single route handler (RD-D-113)", () => {
  const HOST = STAGING_HOST;
  type Call = ["abort"] | ["continue", Record<string, string> | undefined];
  const fakeRoute = (url: string, calls: Call[]): RouteLike => ({
    request: () => ({ url: () => url, headers: () => ({ accept: "*/*" }) }),
    abort: async () => {
      calls.push(["abort"]);
    },
    continue: async (options) => {
      calls.push(["continue", options?.headers]);
    },
  });
  const run = async (url: string) => {
    const calls: Call[] = [];
    await previewRouteHandler(HOST, "secret-token")(fakeRoute(url, calls));
    return calls;
  };

  it.each([
    "https://vercel.live/_next-live/feedback/feedback.js",
    "https://vercel.live/api/toolbar",
    `https://${HOST}/_vercel/toolbar/init.js`,
    `https://${HOST}/static/feedback.js`,
  ])("aborts the toolbar: %s", async (url) => {
    expect(await run(url)).toEqual([["abort"]]);
  });

  it("adds the Trusted Sources header to the preview host only", async () => {
    expect(await run(`https://${HOST}/today`)).toEqual([
      [
        "continue",
        { accept: "*/*", "x-vercel-trusted-oidc-idp-token": "secret-token" },
      ],
    ]);
    expect(await run("https://fonts.example.org/geist.woff2")).toEqual([
      ["continue", undefined],
    ]);
  });

  it("both scripts install it as their only route", () => {
    for (const name of ["cli.ts", "og.ts"]) {
      const source = fs.readFileSync(path.join(SCRIPTS, name), "utf8");
      expect([name, source.match(/\.route\(/g)?.length]).toEqual([name, 1]);
      expect(source).toContain("previewRouteHandler(");
      expect(source).not.toContain("route.continue(");
    }
    expect(TOOLBAR_URL.test("https://example.org/app.js")).toBe(false);
  });
});

describe("account guard", () => {
  const base = { setup: false, execute: true };

  it("accepts the demo accounts with --execute", () => {
    expect(
      checkAccounts({
        ...base,
        account: "o2-d-demo@example.com",
        friend: "o2-d-demo-friend@example.com",
        setup: true,
      }),
    ).toEqual({
      account: "o2-d-demo@example.com",
      friend: "o2-d-demo-friend@example.com",
    });
  });

  it("refuses a non-test email, for the account or the friend", () => {
    expect(() =>
      checkAccounts({ ...base, account: "someone@gmail.com" }),
    ).toThrow(CaptureRefused);
    expect(() =>
      checkAccounts({
        ...base,
        account: "o2-d-demo@example.com",
        friend: "friend@outlook.com",
      }),
    ).toThrow(CaptureRefused);
  });

  it("refuses without --execute (a dry run), without an account, and --setup without a friend", () => {
    expect(() =>
      checkAccounts({
        ...base,
        execute: false,
        account: "o2-d-demo@example.com",
      }),
    ).toThrow(/Dry run/);
    expect(() => checkAccounts({ ...base })).toThrow(CaptureRefused);
    expect(() =>
      checkAccounts({ ...base, setup: true, account: "o2-d-demo@example.com" }),
    ).toThrow(CaptureRefused);
  });
});

describe("assertCapturable (RD-D-54)", () => {
  it("passes the demo's own words", () => {
    expect(() =>
      assertCapturable([
        "Good morning, Sam. Upper A is up.",
        "Sam Rivera @gainpeak_demo_sam",
        "Jordan Lee",
        "An iPhone app is in a private beta for invited testers.",
        "Today · GainPeak",
        // The rename where it is the point, and the lower-case word that is
        // not the product's name (RD-E-50, RD-E-123).
        "Overload is now GainPeak, with a new icon.",
        "GainPeak (formerly Overload)",
        "How progressive overload works",
        // The app's own support address is not a person's (RD-D-102).
        `Write to ${supportEmail()}`,
        "Weight in pounds",
      ]),
    ).not.toThrow();
  });

  it("allows exactly supportEmail(), not its whole domain (RD-D-113)", () => {
    expect(allowedEmail()).toBe(supportEmail().toLowerCase());
    const allowed = "support@overloadtraining.app";
    expect(forbiddenIn([`Write to ${allowed}`], allowed)).toEqual([]);
    expect(
      forbiddenIn(["Write to SUPPORT@overloadtraining.app"], allowed),
    ).toEqual([]);
    expect(forbiddenIn(["owner@overloadtraining.app"], allowed)).toEqual([
      "an email",
    ]);
    expect(forbiddenIn([allowed], "help@other.example")).toEqual(["an email"]);
  });

  it.each([
    ["Staging", "Good morning, Staging."],
    ["Tester", "Staging Tester"],
    ["Tester alone", "Tester"],
    ["staging in lower case", "overload-training-git-staging"],
    ["the demo email", "o2-d-demo@example.com"],
    ["the GainPeak demo email's name", "o2-e-demo-friend"],
    ["a retired demo handle (RD-E-123)", "Sam Rivera @overload_demo_sam"],
    ["the old product name (RD-E-123)", "Today · Overload"],
    ["the old name in capitals", "OVERLOAD"],
    [
      "the old name beside the rename",
      "Overload is now GainPeak. Open Overload.",
    ],
    ["any email", "someone@gmail.com"],
    [
      "an email beside the support address",
      "support@overloadtraining.app or a@b.co",
    ],
    [
      "a lookalike of the product domain",
      "x@overloadtraining.app.evil.example",
    ],
    ["the password folder", "~/.overload-dev/accounts"],
  ])("refuses %s", (_name, text) => {
    expect(() => assertCapturable(["fine", text])).toThrow(CaptureRefused);
    expect(forbiddenIn([text]).length).toBeGreaterThan(0);
  });

  it("requires the greeting to name Sam", () => {
    expect(() => assertGreeting("Good morning, Sam.", "Sam")).not.toThrow();
    expect(() => assertGreeting("Good morning, Staging.", "Sam")).toThrow(
      CaptureRefused,
    );
  });
});

describe("no metadata is ever kept (RD-D-55)", () => {
  it("the scripts never ask sharp to keep metadata", () => {
    const names = fs.readdirSync(SCRIPTS).filter((f) => f.endsWith(".ts"));
    expect(names).toEqual(expect.arrayContaining(["cli.ts", "og.ts"]));
    for (const name of names) {
      const source = fs.readFileSync(path.join(SCRIPTS, name), "utf8");
      for (const call of [
        "withMetadata",
        "keepMetadata",
        "keepExif",
        "keepXmp",
        "keepIccProfile",
        "withExif",
        "withIccProfile",
      ]) {
        expect([name, call, source.includes(call)]).toEqual([
          name,
          call,
          false,
        ]);
      }
    }
  });
});
