/**
 * Capture the landing's screenshots from a staging or branch preview
 * (Overload 2.0 D, spec §9.1 to §9.3; RD-D-26, RD-D-54 to RD-D-57).
 * Operator tooling: never imported by `src/`, no route, not shipped.
 *
 *   # From apps/web, inside `vercel env run` in a directory linked to the
 *   # project (it supplies VERCEL_OIDC_TOKEN for the protected preview):
 *   npx tsx scripts/marketing-shots/cli.ts --base-url <preview origin> \
 *     --account o2-e-demo@example.com [--friend o2-e-demo-friend@example.com] \
 *     --linked-dir <linked dir> --commit <sha> [--setup] [--execute] \
 *     [--only today,spotlight,…] [--out <scratch folder>]
 *
 * Without --execute it prints the plan and does nothing. --setup first gives
 * the two demo accounts their names, display name and bio, and makes them
 * friends, each through the app's own screens as that account (spec §9.1):
 * Jordan's "People can find me by username" is on only while Sam sends the
 * request, and Shown to friends stays at Only me. It also sets one goal for
 * Sam through the goal form, so Today's Goals card shows a goal.
 *
 * Guards (guard.ts): the host is the staging alias or a non-main branch
 * alias, confirmed READY and not Production by `vercel inspect`; accounts are
 * on a reserved test domain; Today must greet "Sam"; and no capture is taken
 * while the page shows "Staging", "Tester", an email or the password folder.
 * It never reads `.env*`. The password is read from
 * ~/.overload-dev/accounts/<email>.txt, typed into the login form, and never
 * printed. The OIDC header is sent to the preview host only.
 *
 * Output: PNGs in a scratch folder, then WebP (quality 90) through sharp,
 * which writes no metadata unless asked, into public/marketing/screens/o2/.
 * Nothing else is written. The script prints each file's size and
 * dimensions and the provenance values for lib/marketing/screenshots.ts.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Browser, BrowserContext, Page } from "@playwright/test";
import {
  CaptureRefused,
  assertCapturable,
  assertGreeting,
  checkAccounts,
  checkBaseUrl,
  checkCommit,
  confirmDeployment,
  previewRouteHandler,
  type RunCommand,
  type ShotArgs,
} from "./guard";

export const SHOT_DIR = path.resolve(
  __dirname,
  "..",
  "..",
  "public",
  "marketing",
  "screens",
  "o2",
);

/**
 * The demo identities set through Settings (spec §9.1). The usernames are
 * not set here: `npm run dev:test-account -- … --username <handle>` gives
 * them on overload-dev when the accounts are made (RD-D-52). Since GainPeak
 * 2.0 they are `gainpeak_demo_*` (O2-E RD-E-52): inside a prefix signup and
 * a username change refuse, so no real account can hold either.
 */
export const DEMO_PROFILE = {
  firstName: "Sam",
  lastName: "Rivera",
  displayName: "Sam Rivera",
  bio: "Upper/lower, four days a week.",
  username: "gainpeak_demo_sam",
} as const;
export const FRIEND_PROFILE = {
  firstName: "Jordan",
  lastName: "Lee",
  displayName: "Jordan Lee",
  bio: "",
  username: "gainpeak_demo_jordan",
} as const;
/** Sam's one goal, entered through the goal form (RD-D-100). */
export const DEMO_GOAL = {
  exercise: "Barbell Bench Press",
  weightLbs: "225",
  reps: "5",
};

type Form = "phone" | "desktop";
type Scheme = "light" | "dark";

/** The forms each shot is captured in (spec §9.3: 18 files). */
export const CAPTURES: Record<string, readonly Form[]> = {
  today: ["phone", "desktop"],
  spotlight: ["phone"],
  exercise: ["phone", "desktop"],
  history: ["desktop"],
  profile: ["phone"],
  help: ["phone"],
  workout: ["phone"],
};

const VIEWPORT: Record<Form, { width: number; height: number }> = {
  phone: { width: 390, height: 844 },
  desktop: { width: 1440, height: 900 },
};

function parseArgs(argv: string[]) {
  const values: Record<string, string> = {};
  const flags = new Set<string>();
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--setup" || arg === "--execute") flags.add(arg);
    else if (arg.startsWith("--") && i + 1 < argv.length)
      values[arg] = argv[++i];
    else throw new CaptureRefused(`Refusing: unexpected argument ${arg}.`);
  }
  const args: ShotArgs & {
    linkedDir?: string;
    commit?: string;
    out?: string;
    only?: string[];
  } = {
    baseUrl: values["--base-url"],
    account: values["--account"]?.trim().toLowerCase(),
    friend: values["--friend"]?.trim().toLowerCase(),
    setup: flags.has("--setup"),
    execute: flags.has("--execute"),
    linkedDir: values["--linked-dir"],
    commit: values["--commit"],
    out: values["--out"],
    only: values["--only"]?.split(",").map((s) => s.trim()),
  };
  return args;
}

const runCommand: RunCommand = (command, args, { cwd, timeoutMs }) =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      stdio: ["ignore", "pipe", "ignore"],
    });
    let stdout = "";
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error("timeout"));
    }, timeoutMs);
    child.stdout.on("data", (d) => (stdout += String(d)));
    child.on("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stdout });
    });
  });

function passwordFor(email: string): string {
  const file = path.join(
    os.homedir(),
    ".overload-dev",
    "accounts",
    `${email}.txt`,
  );
  const match = fs.readFileSync(file, "utf8").match(/^PASSWORD=(.+)$/m);
  if (!match)
    throw new CaptureRefused("Refusing: no password in the account file.");
  return match[1].trim();
}

async function newContext(
  browser: Browser,
  origin: string,
  form: Form,
  scheme: Scheme,
): Promise<BrowserContext> {
  const token = process.env.VERCEL_OIDC_TOKEN;
  if (!token) {
    throw new CaptureRefused(
      "Refusing: no OIDC token. Run inside `vercel env run` from a linked directory.",
    );
  }
  const context = await browser.newContext({
    viewport: VIEWPORT[form],
    deviceScaleFactor: 2,
    colorScheme: scheme,
    reducedMotion: "reduce",
  });
  // One handler: the toolbar is aborted, the Trusted Sources header goes to
  // the preview host only (RD-D-113).
  await context.route("**/*", previewRouteHandler(new URL(origin).host, token));
  return context;
}

async function signIn(page: Page, origin: string, email: string) {
  await page.goto(`${origin}/login`);
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(passwordFor(email));
  await Promise.all([
    page.waitForURL((u) => !u.pathname.startsWith("/login"), {
      timeout: 60_000,
    }),
    page.locator('button[type="submit"]').click(),
  ]);
}

async function settle(page: Page) {
  await page.waitForLoadState("networkidle");
  // A route's loading skeleton (streamed before its content) is never captured.
  await page.waitForFunction(
    () =>
      ![...document.querySelectorAll(".animate-pulse")].some(
        (el) => el.getBoundingClientRect().width > 0,
      ),
    null,
    { timeout: 30_000 },
  );
  // Fonts, then every image in the viewport (a lazy image below the fold
  // never loads, so it is not waited for), at most 15 s.
  await page.evaluate(async () => {
    await document.fonts.ready;
    const visible = [...document.images].filter((img) => {
      const r = img.getBoundingClientRect();
      return r.bottom > 0 && r.top < window.innerHeight && r.width > 0;
    });
    await Promise.race([
      Promise.all(
        visible.map((img) =>
          img.complete
            ? null
            : new Promise((resolve) => {
                img.addEventListener("load", resolve, { once: true });
                img.addEventListener("error", resolve, { once: true });
              }),
        ),
      ),
      new Promise((resolve) => setTimeout(resolve, 15_000)),
    ]);
  });
}

/**
 * Everything a viewer or a screen reader could read on the page (RD-D-54):
 * its text, the values typed into fields (innerText leaves them out), and
 * every placeholder, alt, aria-label and title.
 */
async function pageStrings(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out = [document.body.innerText, document.title];
    for (const field of document.querySelectorAll<
      HTMLInputElement | HTMLTextAreaElement
    >("input, textarea")) {
      if (field.type !== "password" && field.type !== "hidden") {
        out.push(field.value);
      }
    }
    for (const attr of ["alt", "aria-label", "title", "placeholder"]) {
      for (const el of document.querySelectorAll(`[${attr}]`)) {
        out.push(el.getAttribute(attr) ?? "");
      }
    }
    return out;
  });
}

// ── --setup: the demo accounts' own writes, through the app (spec §9.1) ──

async function saveIfChanged(page: Page) {
  const save = page.getByRole("button", { name: "Save", exact: true });
  if (await save.isEnabled()) {
    await save.click();
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(1_000);
  }
}

async function setNames(
  page: Page,
  origin: string,
  who: typeof DEMO_PROFILE | typeof FRIEND_PROFILE,
  discoverable: boolean | null,
) {
  await page.goto(`${origin}/settings/account`);
  await page.locator("#firstName").fill(who.firstName);
  await page.locator("#lastName").fill(who.lastName);
  await saveIfChanged(page);

  await page.goto(`${origin}/settings/privacy`);
  await page.locator("#social-display-name").fill(who.displayName);
  await page.locator("#social-bio").fill(who.bio);
  if (discoverable !== null) {
    const toggle = page.locator("#social-discoverable");
    const on = (await toggle.getAttribute("aria-checked")) === "true";
    if (on !== discoverable) await toggle.click();
  }
  await saveIfChanged(page);
}

async function setDiscoverable(page: Page, origin: string, on: boolean) {
  await page.goto(`${origin}/settings/privacy`);
  const toggle = page.locator("#social-discoverable");
  const current = (await toggle.getAttribute("aria-checked")) === "true";
  if (current !== on) {
    await toggle.click();
    await saveIfChanged(page);
  }
}

async function clickIfPresent(page: Page, name: string): Promise<boolean> {
  const button = page.getByRole("button", { name, exact: true }).first();
  if ((await button.count()) === 0) return false;
  await button.click();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1_000);
  return true;
}

async function setGoal(page: Page, origin: string) {
  await page.goto(`${origin}/goals`);
  await settle(page);
  if ((await page.getByText(DEMO_GOAL.exercise).count()) > 0) return;
  await page.goto(`${origin}/history/exercises`);
  const href = await page
    .locator(`a[aria-label^="${DEMO_GOAL.exercise}"]`)
    .first()
    .getAttribute("href");
  const id = href?.match(/\/history\/exercises\/([0-9a-f-]{36})/)?.[1];
  if (!id)
    throw new CaptureRefused("Refusing: the goal's exercise was not found.");
  await page.goto(`${origin}/goals/new/${id}`);
  await page.getByLabel("Target weight in pounds").fill(DEMO_GOAL.weightLbs);
  await page.getByLabel("Target reps").fill(DEMO_GOAL.reps);
  await Promise.all([
    page.waitForURL((u) => !u.pathname.startsWith("/goals/new"), {
      timeout: 30_000,
    }),
    page.getByRole("button", { name: "Set goal" }).click(),
  ]);
}

async function setup(
  browser: Browser,
  origin: string,
  account: string,
  friend: string,
) {
  const make = async (email: string) => {
    const context = await newContext(browser, origin, "desktop", "light");
    const page = await context.newPage();
    await signIn(page, origin, email);
    return { context, page };
  };
  const sam = await make(account);
  const jordan = await make(friend);

  console.log("setup: names, display names and bio");
  await setNames(sam.page, origin, DEMO_PROFILE, null);
  // Jordan is findable only for the request: whatever happens in between,
  // the setting is turned off again (spec §9.1).
  try {
    await setNames(jordan.page, origin, FRIEND_PROFILE, true);

    console.log("setup: friend request and acceptance");
    await sam.page.goto(`${origin}/people/${FRIEND_PROFILE.username}`);
    await settle(sam.page);
    await clickIfPresent(sam.page, "Add friend");
    await jordan.page.goto(`${origin}/people/${DEMO_PROFILE.username}`);
    await settle(jordan.page);
    if (!(await clickIfPresent(jordan.page, "Accept request")))
      await clickIfPresent(jordan.page, "Accept");
  } finally {
    await setDiscoverable(jordan.page, origin, false);
  }

  console.log("setup: Sam's goal");
  await setGoal(sam.page, origin);

  await sam.context.close();
  await jordan.context.close();
}

// ── Captures (spec §9.2 states) ──

/** Scroll the phone's Today so its workout button clears the tab bar (RD-D-114). */
async function clearOfTabBar(page: Page) {
  const scrolled = await page.evaluate(() => {
    // The phone's floating tab bar: the visible Primary nav in the lower
    // half of the viewport (the desktop sidebar's is not drawn here).
    const bar = [
      ...document.querySelectorAll('nav[aria-label="Primary"] ul'),
    ].find((el) => {
      const r = el.getBoundingClientRect();
      return r.height > 0 && r.top > window.innerHeight / 2;
    });
    const button = [...document.querySelectorAll("a, button")].find((el) =>
      /^(Start|Resume) workout$/.test((el.textContent ?? "").trim()),
    );
    // The block card: the smallest element holding both its "Week N of M"
    // header and its deload line.
    const block = [...document.querySelectorAll("main *")]
      .filter((el) => {
        const text = el.textContent ?? "";
        return (
          /Week \d+ of \d+/.test(text) &&
          /Deload/.test(text) &&
          el.getBoundingClientRect().height > 100
        );
      })
      .sort(
        (a, b) =>
          a.getBoundingClientRect().height - b.getBoundingClientRect().height,
      )[0];
    if (!bar || !button || !block) return null;
    const barTop = bar.getBoundingClientRect().top;
    const buttonBottom = button.getBoundingClientRect().bottom;
    const need = buttonBottom - (barTop - 16);
    // Scroll to the block card's top (16 px margin) when that clears the
    // button; otherwise exactly as far as the button needs.
    const toBlock = block.getBoundingClientRect().top - 16;
    const by = Math.max(0, need <= toBlock ? toBlock : need);
    window.scrollTo(0, by);
    const after = button.getBoundingClientRect();
    return {
      by,
      clear:
        after.top >= 0 && after.bottom <= bar.getBoundingClientRect().top - 8,
    };
  });
  if (!scrolled?.clear) {
    throw new CaptureRefused(
      "Refusing: Today's workout button would sit under the tab bar.",
    );
  }
  await page.waitForTimeout(300);
}

type Capture = { shot: string; form: Form; scheme: Scheme; route: string };

async function shoot(page: Page, out: string, c: Capture, done: Capture[]) {
  await settle(page);
  assertCapturable(await pageStrings(page));
  const file = path.join(out, `${c.shot}-${c.scheme}-${c.form}.png`);
  await page.screenshot({ path: file, fullPage: false });
  done.push(c);
  console.log(`captured ${path.basename(file)} (${c.route})`);
}

async function captureViews(
  page: Page,
  origin: string,
  out: string,
  form: Form,
  scheme: Scheme,
  done: Capture[],
  wanted: (shot: string) => boolean,
) {
  const at = (shot: string, route: string) => ({ shot, form, scheme, route });
  const want = (shot: string) => wanted(shot) && CAPTURES[shot].includes(form);

  await page.goto(`${origin}/`);
  await settle(page);
  const heading = page.locator("[data-today-heading]").first();
  assertGreeting(
    (await heading.count()) > 0
      ? await heading.innerText()
      : await page.locator("h1").first().innerText(),
    DEMO_PROFILE.firstName,
  );
  if (want("today")) {
    // The phone's floating tab bar is shipped UI and stays; Today is scrolled
    // so the workout card's button sits wholly above it, with the Strength
    // Block card at the top of the frame (RD-D-114).
    if (form === "phone") await clearOfTabBar(page);
    await shoot(page, out, at("today", "/"), done);
    await page.evaluate(() => window.scrollTo(0, 0));
  }

  if (want("spotlight")) {
    const label = page.getByText(/^progress spotlight$/i).first();
    await label.scrollIntoViewIfNeeded();
    await label.evaluate((el) => {
      const top = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, top - window.innerHeight * 0.4);
    });
    await page.waitForTimeout(300);
    await shoot(
      page,
      out,
      at("spotlight", "/ (scrolled to Progress Spotlight)"),
      done,
    );
  }

  if (want("exercise")) {
    await page.goto(`${origin}/history/exercises`);
    await settle(page);
    const exercise = await page
      .locator('a[aria-label^="Barbell Bench Press"]')
      .first()
      .getAttribute("href");
    if (!exercise)
      throw new CaptureRefused("Refusing: Barbell Bench Press not found.");
    await page.goto(`${origin}${exercise}`);
    await page.getByRole("heading", { level: 1 }).first().waitFor();
    await shoot(
      page,
      out,
      at("exercise", "/history/exercises/<Barbell Bench Press id>"),
      done,
    );
  }

  if (want("history")) {
    await page.goto(`${origin}/history`);
    await settle(page);
    // The most recent finished workout, opened by its own URL: the page
    // then renders the list with it, where a client navigation leaves the
    // week before as a placeholder card. Since GainPeak 2.0 E5a the All
    // workouts rows link with `?from=list` (and the page and filter), so
    // the detail keeps its way back to the list; the query is kept.
    const href = await page
      .locator('main a[href^="/history/"][aria-label*=" sets"]')
      .first()
      .getAttribute("href");
    if (!href || !/^\/history\/[0-9a-f-]{36}(\?[\w=&-]*)?$/.test(href)) {
      throw new CaptureRefused("Refusing: no finished workout in History.");
    }
    await page.goto(`${origin}${href}`);
    await settle(page);
    await page.waitForTimeout(3_000);
    await settle(page);
    await shoot(
      page,
      out,
      at("history", "/history/<most recent finished workout id>"),
      done,
    );
  }

  if (want("profile")) {
    await page.goto(`${origin}/you`);
    await page
      .getByRole("heading", { level: 1, name: DEMO_PROFILE.displayName })
      .waitFor();
    await shoot(page, out, at("profile", "/you"), done);
  }

  if (want("help")) {
    await page.goto(`${origin}/you/help`);
    await page.getByRole("heading", { level: 1 }).first().waitFor();
    await shoot(page, out, at("help", "/you/help"), done);
  }
}

/** Start today's workout (the demo's own write), log set 1, open set 2. */
async function captureWorkout(
  page: Page,
  origin: string,
  out: string,
  scheme: Scheme,
  workoutPath: string | null,
  done: Capture[],
): Promise<string> {
  if (workoutPath === null) {
    await page.goto(`${origin}/`);
    await settle(page);
    await Promise.all([
      page.waitForURL((u) => u.pathname === "/log/start", { timeout: 60_000 }),
      page.getByRole("link", { name: "Start workout" }).first().click(),
    ]);
    // "Where are you training?": the planned gym is already chosen.
    await settle(page);
    await Promise.all([
      page.waitForURL((u) => /^\/log\/[0-9a-f-]{36}$/.test(u.pathname), {
        timeout: 60_000,
      }),
      page.getByRole("button", { name: "Start logging" }).click(),
    ]);
    await settle(page);
    await page.getByLabel("Set 1 weight in pounds").fill("185");
    await page.getByLabel("Set 1 reps").fill("8");
    await page.getByRole("button", { name: /^Log set 1\b/ }).click();
    await page.getByLabel("Set 2 weight in pounds").waitFor();
    workoutPath = new URL(page.url()).pathname;
  } else {
    await page.goto(`${origin}${workoutPath}`);
  }
  await settle(page);
  const set2 = page.getByLabel("Set 2 weight in pounds");
  await set2.scrollIntoViewIfNeeded();
  await set2.focus();
  await shoot(
    page,
    out,
    {
      shot: "workout",
      form: "phone",
      scheme,
      route: "/log/<today's workout id>",
    },
    done,
  );
  return workoutPath;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.baseUrl) throw new CaptureRefused("Refusing: name --base-url.");
  const origin = checkBaseUrl(args.baseUrl);
  const wanted = (shot: string) => !args.only || args.only.includes(shot);
  if (args.only?.some((s) => !(s in CAPTURES))) {
    throw new CaptureRefused("Refusing: --only names an unknown shot.");
  }
  const plan = Object.entries(CAPTURES)
    .filter(([shot]) => wanted(shot))
    .flatMap(([shot, forms]) =>
      forms.flatMap((form) =>
        (["light", "dark"] as const).map((s) => `${shot}-${s}-${form}`),
      ),
    );
  console.log(`Capture plan (${plan.length} files) from ${origin}:`);
  for (const p of plan) console.log(`  ${p}`);
  const { account, friend } = checkAccounts(args);
  if (!args.linkedDir) throw new CaptureRefused("Refusing: name --linked-dir.");
  if (!args.commit) {
    throw new CaptureRefused("Refusing: name the deployment's --commit.");
  }
  const deployment = await confirmDeployment(
    origin,
    args.linkedDir,
    runCommand,
  );
  console.log(`Deployment ${deployment.id} (${deployment.target}, READY).`);
  console.log(
    checkCommit(deployment, args.commit) === "matched"
      ? `Commit ${args.commit} matches the deployment.`
      : `vercel inspect reports no commit; --commit ${args.commit} is the operator's.`,
  );

  const out =
    args.out ??
    fs.mkdtempSync(path.join(os.tmpdir(), "overload-marketing-shots-"));
  fs.mkdirSync(out, { recursive: true });
  fs.mkdirSync(SHOT_DIR, { recursive: true });

  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch({ channel: "chrome" });
  const done: Capture[] = [];
  try {
    if (args.setup) await setup(browser, origin, account, friend!);

    for (const form of ["phone", "desktop"] as const) {
      for (const scheme of ["light", "dark"] as const) {
        const context = await newContext(browser, origin, form, scheme);
        const page = await context.newPage();
        await signIn(page, origin, account);
        await captureViews(page, origin, out, form, scheme, done, wanted);
        await context.close();
      }
    }
    // Last, because starting the workout changes Today.
    let workoutPath: string | null = null;
    for (const scheme of wanted("workout")
      ? (["light", "dark"] as const)
      : []) {
      const context = await newContext(browser, origin, "phone", scheme);
      const page = await context.newPage();
      await signIn(page, origin, account);
      workoutPath = await captureWorkout(
        page,
        origin,
        out,
        scheme,
        workoutPath,
        done,
      );
      await context.close();
    }
  } finally {
    await browser.close();
  }

  const { default: sharp } = await import("sharp");
  console.log("\nWebP (quality 90):");
  for (const c of done) {
    const name = `${c.shot}-${c.scheme}-${c.form}`;
    const target = path.join(SHOT_DIR, `${name}.webp`);
    await sharp(path.join(out, `${name}.png`))
      .webp({ quality: 90 })
      .toFile(target);
    const meta = await sharp(target).metadata();
    const bytes = fs.statSync(target).size;
    console.log(
      `  ${name}.webp  ${meta.width} × ${meta.height}  ${(bytes / 1024).toFixed(1)} KB`,
    );
  }
  const today = new Date().toISOString().slice(0, 10);
  console.log("\nProvenance for lib/marketing/screenshots.ts:");
  console.log(
    JSON.stringify(
      { source: deployment.id, commit: args.commit, capturedOn: today },
      null,
      2,
    ),
  );
  for (const c of done) {
    if (c.scheme === "light") console.log(`  ${c.shot} ${c.form}: ${c.route}`);
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error instanceof CaptureRefused ? error.message : error);
    process.exit(1);
  });
}
