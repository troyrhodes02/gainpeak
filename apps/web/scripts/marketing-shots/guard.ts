/**
 * The landing capture script's guards (Overload 2.0 D, spec §9.2; RD-D-54,
 * RD-D-56). Pure, so the unit tests load them (tests/unit/
 * marketing-shots-guard.test.ts). Operator tooling only: never imported by
 * `src/`, no route.
 *
 * - The host is an ALLOWLIST: the staging host (`staging.gainpeak.app`), the
 *   staging branch alias or another branch's preview alias of this project
 *   (under its GainPeak name or its former `overload-training` name), never
 *   `main`'s, over https. Everything else is refused, including the
 *   Production custom domains, localhost, deployment-hash URLs and every
 *   Production alias.
 * - A host that passes is then confirmed by `vercel inspect`: the deployment
 *   must be READY and its target must not be production. Any error refuses.
 * - Accounts must be on a reserved test domain, and nothing runs without
 *   `--execute`.
 * - Nothing is captured while the page shows "Staging", "Tester", an email
 *   or the password folder (`assertCapturable`).
 */
import { supportEmail } from "../../src/lib/accounts/support-email";
import { isQaTestEmail } from "../qa-fixture/rules";

export class CaptureRefused extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CaptureRefused";
  }
}

/** The Vercel scope (team slug) the project's aliases end with. */
export const VERCEL_SCOPE = "wtrhodes02-gmailcoms-projects";
/** The Vercel project, renamed to GainPeak (GAIN-373). */
export const VERCEL_PROJECT = "gainpeak";
/** The project's former name: its aliases may still resolve, so both count. */
export const LEGACY_VERCEL_PROJECT = "overload-training";
const PROJECTS = [VERCEL_PROJECT, LEGACY_VERCEL_PROJECT] as const;

/** The staging host: the staging branch on gainpeak-dev, the stable capture host. */
export const STAGING_HOST = "staging.gainpeak.app";

/**
 * Every staging host the guard accepts by name: the staging domain and the
 * staging branch alias under the project's current and former names (the
 * aliases also pass as branch aliases below).
 */
export const STAGING_HOSTS = [
  STAGING_HOST,
  ...PROJECTS.map((p) => `${p}-git-staging-${VERCEL_SCOPE}.vercel.app`),
] as const;

/**
 * Production's hosts, listed once with a read-only `vercel inspect
 * https://overloadtraining.app` on 2026-12-15 (spec §9.2, RD-D-56), plus the
 * bare project alias the spec names, and their GainPeak equivalents (GAIN-373:
 * the gainpeak.app domains and the renamed project's aliases). The allowlist
 * already refuses each one; the unit test pins that it does, so a loosened
 * pattern fails loudly.
 */
export const PRODUCTION_HOSTS = [
  "overloadtraining.app",
  "www.overloadtraining.app",
  `${LEGACY_VERCEL_PROJECT}.vercel.app`,
  `${LEGACY_VERCEL_PROJECT}-three.vercel.app`,
  `${LEGACY_VERCEL_PROJECT}-${VERCEL_SCOPE}.vercel.app`,
  `${LEGACY_VERCEL_PROJECT}-git-main-${VERCEL_SCOPE}.vercel.app`,
  "gainpeak.app",
  "www.gainpeak.app",
  `${VERCEL_PROJECT}.vercel.app`,
  `${VERCEL_PROJECT}-${VERCEL_SCOPE}.vercel.app`,
  `${VERCEL_PROJECT}-git-main-${VERCEL_SCOPE}.vercel.app`,
] as const;

const reEscape = (s: string) => s.replace(/[-.]/g, "\\$&");

const BRANCH_ALIAS = new RegExp(
  `^(?:${PROJECTS.map(reEscape).join("|")})-git-([a-z0-9][a-z0-9-]*[a-z0-9])-${reEscape(VERCEL_SCOPE)}\\.vercel\\.app$`,
);

/** The branch a host aliases, when it is one of this project's branch aliases. */
export function branchOfHost(host: string): string | null {
  const match = BRANCH_ALIAS.exec(host);
  return match ? match[1] : null;
}

/**
 * Accept a base URL only for a staging host or a non-`main` branch alias,
 * over https, with no path, query, credentials or port. Returns the origin.
 */
export function checkBaseUrl(raw: string): string {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new CaptureRefused("Refusing: the base URL is not a URL.");
  }
  if (url.protocol !== "https:") {
    throw new CaptureRefused("Refusing: the base URL must be https.");
  }
  if (url.username || url.password || url.port) {
    throw new CaptureRefused(
      "Refusing: the base URL may not carry credentials or a port.",
    );
  }
  if (url.pathname !== "/" || url.search || url.hash) {
    throw new CaptureRefused(
      "Refusing: give the deployment's origin only, with no path or query.",
    );
  }
  const host = url.hostname.toLowerCase();
  if ((PRODUCTION_HOSTS as readonly string[]).includes(host)) {
    throw new CaptureRefused("Refusing: that is a Production host.");
  }
  if ((STAGING_HOSTS as readonly string[]).includes(host)) return url.origin;
  const branch = branchOfHost(host);
  if (branch === null) {
    throw new CaptureRefused(
      "Refusing: only the staging alias or a branch preview alias of this project is accepted.",
    );
  }
  if (branch === "main") {
    throw new CaptureRefused("Refusing: `main` is the Production branch.");
  }
  return url.origin;
}

export type InspectedDeployment = {
  id: string;
  target: string;
  url: string;
  /** The git commit, when `vercel inspect` reports one (it may not). */
  commit: string | null;
};

/** The commit `vercel inspect`'s JSON names, under any field it uses. */
function inspectedCommit(d: Record<string, unknown>): string | null {
  const meta = (d.meta ?? {}) as Record<string, unknown>;
  const git = (d.gitSource ?? {}) as Record<string, unknown>;
  for (const value of [meta.githubCommitSha, meta.gitCommitSha, git.sha]) {
    if (typeof value === "string" && /^[0-9a-f]{7,40}$/i.test(value)) {
      return value.toLowerCase();
    }
  }
  return null;
}

/**
 * Read `vercel inspect <url> --format=json`. Refuses anything it cannot
 * read, a Production target, a missing target and a state other than READY.
 */
export function parseInspect(stdout: string): InspectedDeployment {
  let data: unknown;
  try {
    data = JSON.parse(stdout);
  } catch {
    throw new CaptureRefused(
      "Refusing: `vercel inspect` printed something that is not JSON.",
    );
  }
  if (typeof data !== "object" || data === null) {
    throw new CaptureRefused("Refusing: `vercel inspect` returned no object.");
  }
  const d = data as Record<string, unknown>;
  const { id, target, readyState, url } = d;
  if (typeof id !== "string" || !id.startsWith("dpl_")) {
    throw new CaptureRefused("Refusing: the deployment has no id.");
  }
  if (typeof target !== "string" || target.length === 0) {
    throw new CaptureRefused("Refusing: the deployment names no target.");
  }
  if (target.toLowerCase() === "production") {
    throw new CaptureRefused("Refusing: that deployment is Production.");
  }
  if (readyState !== "READY") {
    throw new CaptureRefused("Refusing: that deployment is not READY.");
  }
  if (typeof url !== "string" || url.length === 0) {
    throw new CaptureRefused("Refusing: the deployment names no URL.");
  }
  return { id, target, url, commit: inspectedCommit(d) };
}

/**
 * `--commit` against the commit `vercel inspect` reports (RD-D-113). When it
 * reports one, the two must agree (either may be the short form); when it
 * reports none, the operator's `--commit` stands and the run says so.
 */
export function checkCommit(
  deployment: InspectedDeployment,
  commit: string,
): "matched" | "unreported" {
  if (!/^[0-9a-f]{7,40}$/i.test(commit)) {
    throw new CaptureRefused("Refusing: name the deployment's --commit.");
  }
  if (deployment.commit === null) return "unreported";
  const a = commit.toLowerCase();
  const b = deployment.commit;
  if (!(a.startsWith(b) || b.startsWith(a))) {
    throw new CaptureRefused(
      "Refusing: --commit is not the commit `vercel inspect` reports.",
    );
  }
  return "matched";
}

export type CommandResult = { code: number | null; stdout: string };
export type RunCommand = (
  command: string,
  args: string[],
  options: { cwd: string; timeoutMs: number },
) => Promise<CommandResult>;

/**
 * Confirm a host with `vercel inspect`, run from a directory linked to the
 * project. A failed command, a timeout or unreadable output refuses.
 */
export async function confirmDeployment(
  origin: string,
  linkedDir: string,
  run: RunCommand,
): Promise<InspectedDeployment> {
  let result: CommandResult;
  try {
    result = await run("vercel", ["inspect", origin, "--format=json"], {
      cwd: linkedDir,
      timeoutMs: 60_000,
    });
  } catch {
    throw new CaptureRefused("Refusing: `vercel inspect` could not run.");
  }
  if (result.code !== 0) {
    throw new CaptureRefused("Refusing: `vercel inspect` failed.");
  }
  return parseInspect(result.stdout);
}

/**
 * The Vercel toolbar and its feedback script are never captured (RD-D-113).
 * One route handler decides every request, because Playwright runs route
 * handlers newest first and `route.continue()` ends the chain: a separate
 * toolbar handler registered before a header handler never runs.
 */
export const TOOLBAR_URL = /vercel\.live|_vercel\/toolbar|feedback\.js/;

/** The parts of a Playwright `Route` the handler uses (structural, for tests). */
export type RouteLike = {
  request(): { url(): string; headers(): Record<string, string> };
  abort(): Promise<void>;
  continue(options?: { headers?: Record<string, string> }): Promise<void>;
};

/**
 * The single route handler for a capture context: abort the toolbar, add the
 * Trusted Sources header to the preview host only, pass everything else.
 */
export function previewRouteHandler(host: string, token: string) {
  return (route: RouteLike): Promise<void> => {
    const request = route.request();
    const url = request.url();
    if (TOOLBAR_URL.test(url)) return route.abort();
    if (new URL(url).host !== host) return route.continue();
    return route.continue({
      headers: {
        ...request.headers(),
        "x-vercel-trusted-oidc-idp-token": token,
      },
    });
  };
}

/**
 * The two demo accounts (spec §9.1). GainPeak 2.0 E9 made fresh ones for the
 * `gainpeak_demo_*` handles (RD-E-52, RD-E-123); the Overload 2.0 D pair
 * (`o2-d-demo…`, `overload_demo_*`) is retired from captures.
 */
export const DEMO_EMAIL = "o2-e-demo@example.com";
export const FRIEND_EMAIL = "o2-e-demo-friend@example.com";

export type ShotArgs = {
  baseUrl?: string;
  account?: string;
  friend?: string;
  setup: boolean;
  execute: boolean;
};

/** The account guard: reserved test domains only, and `--execute` to act. */
export function checkAccounts(args: ShotArgs): {
  account: string;
  friend: string | null;
} {
  if (!args.account) throw new CaptureRefused("Refusing: name --account.");
  for (const email of [args.account, args.friend]) {
    if (email !== undefined && !isQaTestEmail(email)) {
      throw new CaptureRefused(
        "Refusing: the account's email is not on a reserved test domain.",
      );
    }
  }
  if (args.setup && !args.friend) {
    throw new CaptureRefused("Refusing: --setup needs --friend.");
  }
  if (!args.execute) {
    throw new CaptureRefused(
      "Dry run: nothing was captured. Re-run with --execute.",
    );
  }
  return { account: args.account, friend: args.friend ?? null };
}

/**
 * Text that must never appear in a capture (RD-D-54): the provisioned name,
 * any email on the test domain, either demo email, any other person's email,
 * and the password folder. Case-insensitive; "Tester" is a whole word so
 * "testers" in a help sentence is not a false alarm, while "Staging" matches
 * anywhere.
 *
 * GainPeak 2.0 E9 (RD-E-123): a capture is GainPeak's, so it also refuses the
 * retired demo handles (`overload_demo_*`) and the old product name, written
 * as a name ("Overload", capitalised, case-sensitive), except where the
 * rename itself is the point ("GainPeak (formerly Overload)", "Overload is
 * now GainPeak", RD-E-50). Lower-case "overload" (the domain, the support
 * address, "progressive overload") is not the name and passes.
 */
const FORBIDDEN: readonly { label: string; pattern: RegExp }[] = [
  { label: "Staging", pattern: /staging/i },
  { label: "Tester", pattern: /\btester\b/i },
  { label: "an email", pattern: /@example\.com/i },
  { label: "a demo email", pattern: /o2-[a-z]-demo/i },
  { label: "the password folder", pattern: /\.overload-dev/i },
  { label: "a retired demo handle", pattern: /overload_demo/i },
  {
    label: "the old product name",
    pattern:
      /(?<!formerly )\bOVERLOAD\b|(?<!formerly )\bOverload\b(?! is now GainPeak)/,
  },
];

const EMAIL = /[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/gi;

/**
 * The one email a capture may show (RD-D-102, pinned by RD-D-113): exactly
 * the app's support address, `supportEmail()`, which Help & guides shows and
 * which is Overload's, not a person's. Any other address refuses, including
 * another one on the product's domain.
 */
export function allowedEmail(): string {
  return supportEmail().toLowerCase();
}

function personalEmails(s: string, allowed: string): string[] {
  return (s.match(EMAIL) ?? []).filter((e) => e.toLowerCase() !== allowed);
}

/** The forbidden label each string hits, or [] when the capture may go ahead. */
export function forbiddenIn(
  strings: readonly string[],
  allowed: string = allowedEmail(),
): string[] {
  const hits = new Set<string>();
  for (const s of strings) {
    for (const { label, pattern } of FORBIDDEN) {
      if (pattern.test(s)) hits.add(label);
    }
    if (personalEmails(s, allowed.toLowerCase()).length > 0)
      hits.add("an email");
  }
  return [...hits];
}

/** Throw before a capture whose page text, input values, placeholders, alt, aria-label, title or document title holds forbidden text. */
export function assertCapturable(strings: readonly string[]): void {
  const hits = forbiddenIn(strings);
  if (hits.length > 0) {
    throw new CaptureRefused(
      `Refusing to capture: the page shows ${hits.join(", ")}.`,
    );
  }
}

/** The greeting gate: Today must greet the demo by the name set in Settings. */
export function assertGreeting(greeting: string, firstName: string): void {
  if (!greeting.includes(firstName)) {
    throw new CaptureRefused(
      `Refusing: Today's greeting does not name ${firstName}; run --setup first.`,
    );
  }
}
