/**
 * Compose the social image, src/app/opengraph-image.png (Overload 2.0 D,
 * design §8; spec §9.6; RD-D-20, RD-D-21, RD-D-58). Operator tooling: never
 * imported by `src/`, not shipped.
 *
 *   # From apps/web, inside `vercel env run` in a directory linked to the
 *   # project (it supplies VERCEL_OIDC_TOKEN for the protected preview):
 *   npx tsx scripts/marketing-shots/og.ts --base-url <preview origin> \
 *     --linked-dir <linked dir> [--execute]
 *
 * 1. The lockup: an element capture of the shipped OverloadLockup in the
 *    preview's dark /welcome header, with TRANSPARENT_HEADER_CSS injected so
 *    only the mark and the word remain, at the device scale that draws the
 *    mark 56 px tall. The word is the deployment's own Geist, never retyped.
 * 2. og-template.html, filled from the dark tokens, the lockup and the
 *    committed dark desktop Today capture, rendered at 1200 × 630, DPR 1.
 * 3. sharp re-encodes the PNG (no metadata unless asked, and it is never
 *    asked) into src/app/opengraph-image.png.
 *
 * The same host guards as the capture script (guard.ts): an allowlisted
 * staging or branch alias, confirmed READY and not Production by `vercel
 * inspect`. The OIDC header goes to the preview host only.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {
  CaptureRefused,
  checkBaseUrl,
  confirmDeployment,
  type RunCommand,
} from "./guard";
import {
  OG_FRAME,
  OG_HEIGHT,
  OG_WIDTH,
  TRANSPARENT_HEADER_CSS,
  composeOgHtml,
  lockupScale,
} from "./og-compose";

const WEB = path.resolve(__dirname, "..", "..");
export const OG_FILE = path.join(WEB, "src", "app", "opengraph-image.png");
export const TEMPLATE_FILE = path.join(__dirname, "og-template.html");
export const TODAY_DARK_DESKTOP = path.join(
  WEB,
  "public",
  "marketing",
  "screens",
  "o2",
  "today-dark-desktop.webp",
);

/**
 * The Today capture's crop inside the frame, in image pixels at 2×: the
 * sidebar is left out so the frame opens on the greeting, the block card and
 * the workout card (design §8).
 */
const SHOT_SCALE = 0.5;
const SHOT_CROP = { left: 470, top: 40 };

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

function argValue(argv: string[], name: string): string | undefined {
  const i = argv.indexOf(name);
  return i >= 0 && i + 1 < argv.length ? argv[i + 1] : undefined;
}

async function main() {
  const argv = process.argv.slice(2);
  const baseUrl = argValue(argv, "--base-url");
  const linkedDir = argValue(argv, "--linked-dir");
  if (!baseUrl) throw new CaptureRefused("Refusing: name --base-url.");
  const origin = checkBaseUrl(baseUrl);
  if (!fs.existsSync(TODAY_DARK_DESKTOP)) {
    throw new CaptureRefused("Refusing: capture today-dark-desktop first.");
  }
  console.log(
    `Social image from ${origin} and ${path.relative(WEB, TODAY_DARK_DESKTOP)}.`,
  );
  if (!argv.includes("--execute")) {
    throw new CaptureRefused(
      "Dry run: nothing was written. Re-run with --execute.",
    );
  }
  if (!linkedDir) throw new CaptureRefused("Refusing: name --linked-dir.");
  const deployment = await confirmDeployment(origin, linkedDir, runCommand);
  console.log(`Deployment ${deployment.id} (${deployment.target}, READY).`);
  const token = process.env.VERCEL_OIDC_TOKEN;
  if (!token) throw new CaptureRefused("Refusing: no OIDC token.");

  const { chromium } = await import("@playwright/test");
  const { default: sharp } = await import("sharp");
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    // 1. The lockup, measured at DPR 1, then captured at the mark's scale.
    const host = new URL(origin).host;
    const lockupAt = async (scale: number) => {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: scale,
        colorScheme: "dark",
        reducedMotion: "reduce",
      });
      await context.route(/vercel\.live|_vercel\/toolbar|feedback\.js/, (r) =>
        r.abort(),
      );
      await context.route("**/*", (route) => {
        const request = route.request();
        if (new URL(request.url()).host !== host) return route.continue();
        return route.continue({
          headers: {
            ...request.headers(),
            "x-vercel-trusted-oidc-idp-token": token,
          },
        });
      });
      const page = await context.newPage();
      await page.goto(`${origin}/welcome`, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      await page.addStyleTag({ content: TRANSPARENT_HEADER_CSS });
      const lockup = page.locator('header a[href="/"] > span').first();
      await lockup.waitFor();
      // The mark is a next/image <img>; wait for the file the scale picked.
      const mark = lockup.locator("img");
      await mark.evaluate((img: HTMLImageElement) =>
        img.complete
          ? null
          : new Promise((r) => img.addEventListener("load", r, { once: true })),
      );
      const markHeight = (await mark.boundingBox())?.height ?? 0;
      const box = await lockup.boundingBox();
      const png = await lockup.screenshot({ omitBackground: true });
      await context.close();
      return { markHeight, box, png };
    };
    const measured = await lockupAt(1);
    const scale = lockupScale(measured.markHeight);
    const { png: lockupPng, box } = await lockupAt(scale);
    if (!box) throw new Error("the lockup has no box");
    const lockupMeta = await sharp(lockupPng).metadata();
    console.log(
      `Lockup: mark ${measured.markHeight} CSS px × ${scale.toFixed(3)} → ${lockupMeta.width} × ${lockupMeta.height} px.`,
    );

    // 2. The template, at 1200 × 630, DPR 1.
    const shotPng = await sharp(TODAY_DARK_DESKTOP).png().toBuffer();
    const shotMeta = await sharp(shotPng).metadata();
    const html = composeOgHtml(fs.readFileSync(TEMPLATE_FILE, "utf8"), {
      lockup: {
        src: `data:image/png;base64,${lockupPng.toString("base64")}`,
        width: lockupMeta.width!,
        height: lockupMeta.height!,
      },
      shot: {
        src: `data:image/png;base64,${shotPng.toString("base64")}`,
        width: Math.round(shotMeta.width! * SHOT_SCALE),
        left: -Math.round(SHOT_CROP.left * SHOT_SCALE),
        top: -Math.round(SHOT_CROP.top * SHOT_SCALE),
      },
    });
    const context = await browser.newContext({
      viewport: { width: OG_WIDTH, height: OG_HEIGHT },
      deviceScaleFactor: 1,
      colorScheme: "dark",
    });
    const page = await context.newPage();
    await page.setContent(html, { waitUntil: "load" });
    const raw = await page.screenshot({ type: "png" });
    await context.close();

    // 3. Re-encode without metadata.
    await sharp(raw)
      .png({ compressionLevel: 9, palette: true, quality: 95, effort: 10 })
      .toFile(OG_FILE);
    const meta = await sharp(OG_FILE).metadata();
    const bytes = fs.statSync(OG_FILE).size;
    console.log(
      `Wrote ${path.relative(WEB, OG_FILE)}: ${meta.width} × ${meta.height}, ${(bytes / 1024).toFixed(1)} KB (frame at ${OG_FRAME.left}, ${OG_FRAME.top}).`,
    );
  } finally {
    await browser.close();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error instanceof CaptureRefused ? error.message : error);
    process.exit(1);
  });
}
