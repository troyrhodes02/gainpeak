/**
 * The landing capture script's guards (Overload 2.0 D, spec §9.2; RD-D-54,
 * RD-D-56). Pure, so the unit tests load them (tests/unit/
 * marketing-shots-guard.test.ts). Operator tooling only: never imported by
 * `src/`, no route.
 *
 * - The host is an ALLOWLIST: the staging branch alias or another branch's
 *   preview alias of this project, never `main`'s, over https. Everything
 *   else is refused, including the custom domain, localhost, deployment-hash
 *   URLs and every Production alias.
 * - A host that passes is then confirmed by `vercel inspect`: the deployment
 *   must be READY and its target must not be production. Any error refuses.
 * - Accounts must be on a reserved test domain, and nothing runs without
 *   `--execute`.
 * - Nothing is captured while the page shows "Staging", "Tester", an email
 *   or the password folder (`assertCapturable`).
 */
import { isQaTestEmail } from "../qa-fixture/rules";

export class CaptureRefused extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CaptureRefused";
  }
}

/** The Vercel scope (team slug) the project's aliases end with. */
export const VERCEL_SCOPE = "wtrhodes02-gmailcoms-projects";
export const VERCEL_PROJECT = "overload-training";

/** The staging branch alias: overload-dev, the only stable capture host. */
export const STAGING_HOST = `${VERCEL_PROJECT}-git-staging-${VERCEL_SCOPE}.vercel.app`;

/**
 * Production's hosts, listed once with a read-only `vercel inspect
 * https://overloadtraining.app` on 2026-12-15 (spec §9.2, RD-D-56), plus the
 * bare project alias the spec names. The allowlist already refuses each one;
 * the unit test pins that it does, so a loosened pattern fails loudly.
 */
export const PRODUCTION_HOSTS = [
  "overloadtraining.app",
  "www.overloadtraining.app",
  `${VERCEL_PROJECT}.vercel.app`,
  `${VERCEL_PROJECT}-three.vercel.app`,
  `${VERCEL_PROJECT}-${VERCEL_SCOPE}.vercel.app`,
  `${VERCEL_PROJECT}-git-main-${VERCEL_SCOPE}.vercel.app`,
] as const;

const BRANCH_ALIAS = new RegExp(
  `^${VERCEL_PROJECT}-git-([a-z0-9][a-z0-9-]*[a-z0-9])-${VERCEL_SCOPE.replace(/[-]/g, "\\-")}\\.vercel\\.app$`,
);

/** The branch a host aliases, when it is one of this project's branch aliases. */
export function branchOfHost(host: string): string | null {
  const match = BRANCH_ALIAS.exec(host);
  return match ? match[1] : null;
}

/**
 * Accept a base URL only for the staging alias or a non-`main` branch alias,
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

export type InspectedDeployment = { id: string; target: string; url: string };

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
  return { id, target, url };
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

/** The two demo accounts (spec §9.1). */
export const DEMO_EMAIL = "o2-d-demo@example.com";
export const FRIEND_EMAIL = "o2-d-demo-friend@example.com";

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
 */
const FORBIDDEN: readonly { label: string; pattern: RegExp }[] = [
  { label: "Staging", pattern: /staging/i },
  { label: "Tester", pattern: /\btester\b/i },
  { label: "an email", pattern: /@example\.com/i },
  { label: "a demo email", pattern: /o2-d-demo/i },
  { label: "the password folder", pattern: /\.overload-dev/i },
];

const EMAIL = /[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/gi;

/**
 * The product's own public contact domain (RD-D-102): Help & guides shows
 * the support address, which is Overload's, not a person's.
 */
export const PRODUCT_EMAIL_DOMAIN = "overloadtraining.app";

function personalEmails(s: string): string[] {
  return (s.match(EMAIL) ?? []).filter(
    (e) => !e.toLowerCase().endsWith(`@${PRODUCT_EMAIL_DOMAIN}`),
  );
}

/** The forbidden label each string hits, or [] when the capture may go ahead. */
export function forbiddenIn(strings: readonly string[]): string[] {
  const hits = new Set<string>();
  for (const s of strings) {
    for (const { label, pattern } of FORBIDDEN) {
      if (pattern.test(s)) hits.add(label);
    }
    if (personalEmails(s).length > 0) hits.add("an email");
  }
  return [...hits];
}

/** Throw before a capture whose page text, alt, aria-label, title or document title holds forbidden text. */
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
