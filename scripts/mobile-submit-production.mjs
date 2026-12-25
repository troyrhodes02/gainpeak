#!/usr/bin/env node
/**
 * `npm run mobile:submit:production -- --id <EAS build id> [--dry-run]`
 * (GAIN-381). A HUMAN step: submits ONE finished Production iOS build to App
 * Store Connect (TestFlight), named explicitly by its EAS build id. Never run
 * by a pipeline run.
 *
 * Why it exists: `eas submit` evaluates apps/mobile/app.config.ts locally,
 * where nothing marks the process as Production, so it resolved the
 * development bundle (`app.overloadtraining.dev`) unless
 * EXPO_PUBLIC_OVERLOAD_ENV=production was set by hand. And on 2026-12-24 an
 * eas-cli command run at the repository root created a stray eas.json and
 * app.json for a NEW Expo project and bundle id. This script always runs
 * eas-cli inside apps/mobile with the Production environment forced, and
 * refuses unless every fact below holds:
 *
 *   - the build exists, is iOS, FINISHED, profile `production`, distribution
 *     STORE, channel `production`, bundle `app.overloadtraining`;
 *   - the locally resolved app config, with the Production environment
 *     forced, is bundle `app.overloadtraining` under the real Expo project
 *     (owner `wtrhodes`, slug `overload`, id 3b322e4a-…);
 *   - eas.json's submit profile targets App Store Connect app 6839827459.
 *
 * `--dry-run` checks everything and prints the build's facts without
 * submitting. It lives at the root on purpose: apps/mobile/package.json's
 * scripts are part of the native fingerprint.
 */
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MOBILE = path.join(ROOT, "apps", "mobile");

/** The one Production identity (CLAUDE.md, kept internal identifiers). */
export const PRODUCTION_IDENTITY = {
  bundleIdentifier: "app.overloadtraining",
  expoOwner: "wtrhodes",
  expoSlug: "overload",
  expoProjectId: "3b322e4a-1bf6-422e-9feb-3aa859dffb46",
  ascAppId: "6839827459",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Problems with an EAS build record (from `eas build:view --json`). */
export function buildProblems(build) {
  const p = [];
  const want = (label, actual, expected) => {
    if (actual !== expected)
      p.push(`${label} is ${JSON.stringify(actual)}, expected "${expected}"`);
  };
  want("platform", build?.platform, "IOS");
  want("status", build?.status, "FINISHED");
  want("build profile", build?.buildProfile, "production");
  want("distribution", build?.distribution, "STORE");
  want("channel", build?.updateChannel?.name, "production");
  want("Expo project", build?.app?.id, PRODUCTION_IDENTITY.expoProjectId);
  want(
    "bundle identifier",
    build?.appIdentifier,
    PRODUCTION_IDENTITY.bundleIdentifier,
  );
  return p;
}

/** Problems with the locally resolved Production app config. */
export function configProblems(config) {
  const p = [];
  if (config?.ios?.bundleIdentifier !== PRODUCTION_IDENTITY.bundleIdentifier)
    p.push(
      `app config resolves bundle ${JSON.stringify(config?.ios?.bundleIdentifier)}, expected "${PRODUCTION_IDENTITY.bundleIdentifier}"`,
    );
  if (config?.owner !== PRODUCTION_IDENTITY.expoOwner)
    p.push(`app config owner is ${JSON.stringify(config?.owner)}`);
  if (config?.slug !== PRODUCTION_IDENTITY.expoSlug)
    p.push(`app config slug is ${JSON.stringify(config?.slug)}`);
  if (config?.extra?.eas?.projectId !== PRODUCTION_IDENTITY.expoProjectId)
    p.push(
      `app config Expo project is ${JSON.stringify(config?.extra?.eas?.projectId)}`,
    );
  return p;
}

/** Problems with apps/mobile/eas.json's submit profile. */
export function easJsonProblems(easJson) {
  const id = easJson?.submit?.production?.ios?.ascAppId;
  return id === PRODUCTION_IDENTITY.ascAppId
    ? []
    : [`eas.json submit.production.ios.ascAppId is ${JSON.stringify(id)}`];
}

function parseArgs(argv) {
  const out = { id: null, dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--id") out.id = argv[++i] ?? null;
    else if (argv[i] === "--dry-run") out.dryRun = true;
    else throw new Error(`unknown argument ${argv[i]}`);
  }
  return out;
}

/** The last top-level JSON object printed to stdout (env:exec adds log lines). */
export function lastJson(stdout) {
  const start = stdout.indexOf("\n{");
  const text = stdout.startsWith("{") ? stdout : stdout.slice(start + 1);
  const end = text.lastIndexOf("}");
  return JSON.parse(text.slice(0, end + 1));
}

function refuse(problems) {
  console.error(
    `Refusing to submit:\n- ${problems.join("\n- ")}\nNothing was submitted.`,
  );
  process.exit(1);
}

const PRODUCTION_ENV = {
  ...process.env,
  EXPO_PUBLIC_OVERLOAD_ENV: "production",
  EAS_BUILD_PROFILE: "production",
};

function main() {
  const { id, dryRun } = parseArgs(process.argv.slice(2));
  if (!id || !UUID.test(id))
    refuse([
      "pass the EAS build id: npm run mobile:submit:production -- --id <uuid> [--dry-run]",
    ]);
  for (const stray of [
    "eas.json",
    "app.json",
    "app.config.ts",
    "app.config.js",
  ])
    if (fs.existsSync(path.join(ROOT, stray)))
      refuse([`${stray} exists at the repository root; delete it first (B10)`]);

  const run = (args) =>
    execFileSync("npx", ["--yes", ...args], {
      cwd: MOBILE,
      env: PRODUCTION_ENV,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 16 * 1024 * 1024,
    });

  const easJson = JSON.parse(
    fs.readFileSync(path.join(MOBILE, "eas.json"), "utf8"),
  );
  // The EAS "production" environment supplies the Production EXPO_PUBLIC_*
  // values; already-set variables win over apps/mobile/.env (staging values,
  // which the Production config guard refuses), exactly as on EAS Build.
  const config = lastJson(
    run([
      "eas-cli",
      "env:exec",
      "production",
      "npx --yes expo config --type public --json",
      "--non-interactive",
    ]),
  );
  const build = JSON.parse(run(["eas-cli", "build:view", id, "--json"]));
  const problems = [
    ...easJsonProblems(easJson),
    ...configProblems(config),
    ...buildProblems(build),
  ];
  if (problems.length > 0) refuse(problems);

  console.log(
    [
      `Build ${build.id}`,
      `  version ${build.appVersion} (${build.appBuildVersion}), bundle ${build.appIdentifier}`,
      `  commit ${build.gitCommitHash ?? "unknown"}, runtime ${build.runtime?.version ?? "unknown"}`,
      `  channel ${build.updateChannel?.name}, finished ${build.completedAt ?? "unknown"}`,
      `  App Store Connect app ${PRODUCTION_IDENTITY.ascAppId}`,
    ].join("\n"),
  );
  if (dryRun) {
    console.log("Dry run: every check passed; nothing was submitted.");
    return;
  }
  const result = spawnSync(
    "npx",
    [
      "--yes",
      "eas-cli",
      "env:exec",
      "production",
      `npx --yes eas-cli submit --platform ios --profile production --id ${id} --non-interactive --wait`,
      "--non-interactive",
    ],
    { cwd: MOBILE, env: PRODUCTION_ENV, stdio: "inherit" },
  );
  process.exit(result.status ?? 1);
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1])
) {
  main();
}
