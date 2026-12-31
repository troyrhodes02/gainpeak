/**
 * Composes the App Store screenshots (GAIN-384) from raw native captures.
 *
 *   npx tsx scripts/appstore-shots/compose.ts --raw <dir> --out <dir>
 *
 * For each shot in shots.ts it renders one HTML frame at exactly 1206 × 2622
 * in Chrome (Playwright, device scale 1): the headline and subline in Geist
 * (the same font files the iPhone app ships, from @expo-google-fonts/geist),
 * then the raw capture, scaled uniformly and never retouched, inside a thin
 * device edge. Colours come only from the shared GainPeak tokens. sharp
 * flattens the result to an opaque RGB PNG with no metadata (App Store
 * Connect refuses screenshots with an alpha channel). It also writes
 * contact-sheet.png with the whole sequence in order.
 *
 * Operator tooling: never imported by `src/`, writes only to --out (keep it
 * outside the repository; the assets are large and are not product code).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, type Page } from "playwright";
import sharp from "sharp";
import { colors } from "@overload/shared/design/tokens";
import {
  OUTPUT,
  SHOTS,
  outputName,
  pngColorType,
  pngSize,
  sequenceProblems,
  type Shot,
} from "./shots";

const REPO_ROOT = path.resolve(__dirname, "../../../..");
const FONT_DIR = path.join(REPO_ROOT, "node_modules/@expo-google-fonts/geist");
const MARK = path.join(REPO_ROOT, "apps/web/public/brand/gainpeak-mark.svg");

function arg(name: string): string {
  const i = process.argv.indexOf(name);
  const v = i >= 0 ? process.argv[i + 1] : undefined;
  if (!v) throw new Error(`missing ${name} <dir>`);
  return path.resolve(v);
}

function font(weight: string, file: string): string {
  const url = pathToFileURL(path.join(FONT_DIR, file)).href;
  return `@font-face{font-family:Geist;font-weight:${weight};src:url("${url}") format("truetype");}`;
}

const FONTS = [
  font("400", "400Regular/Geist_400Regular.ttf"),
  font("500", "500Medium/Geist_500Medium.ttf"),
  font("600", "600SemiBold/Geist_600SemiBold.ttf"),
].join("\n");

/**
 * Geometry (px at 1206 wide). The screen keeps the capture's own aspect
 * ratio; the corner radius matches the display's rounding at this scale.
 */
const SCREEN_W = 936;
const SCREEN_H = Math.round((SCREEN_W * OUTPUT.height) / OUTPUT.width);
const EDGE = 14;
const TOP = 476;

function frameHtml(shot: Shot, rawFile: string): string {
  const c = colors[shot.appearance];
  const dark = shot.appearance === "dark";
  const screenRadius = Math.round(SCREEN_W * 0.137);
  const mark = pathToFileURL(MARK).href;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${FONTS}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${OUTPUT.width}px;height:${OUTPUT.height}px;overflow:hidden}
body{background:${c.canvas};font-family:Geist;-webkit-font-smoothing:antialiased;position:relative}
.wash{position:absolute;inset:0;background:radial-gradient(1100px 760px at 50% 0%,${c.canvasWash},transparent 70%)}
.copy{position:absolute;left:84px;right:84px;top:120px;text-align:center}
.mark{display:block;height:44px;margin:0 auto 34px}
h1{font-weight:600;font-size:88px;line-height:1.04;letter-spacing:-0.035em;color:${c.foreground}}
p{max-width:800px;margin:24px auto 0;font-weight:400;font-size:46px;line-height:1.22;letter-spacing:-0.012em;text-wrap:balance;color:${c.mutedForeground}}
.device{position:absolute;left:${(OUTPUT.width - SCREEN_W) / 2 - EDGE}px;top:${TOP}px;
  width:${SCREEN_W + EDGE * 2}px;height:${SCREEN_H + EDGE * 2}px;padding:${EDGE}px;
  border-radius:${screenRadius + EDGE}px;background:${dark ? "#2a2d33" : "#101114"};
  box-shadow:${dark ? "0 0 0 2px #3a3e46, 0 40px 120px #00000080" : "0 0 0 2px #1011140f, 0 40px 110px #10111433"}}
.screen{display:block;width:${SCREEN_W}px;height:${SCREEN_H}px;border-radius:${screenRadius}px}
</style></head><body><div class="wash"></div>
<div class="copy"><img class="mark" src="${mark}" alt=""><h1>${shot.headline}</h1><p>${shot.subline}</p></div>
<div class="device"><img class="screen" src="${pathToFileURL(rawFile).href}" alt=""></div>
</body></html>`;
}

async function render(page: Page, html: string, out: string, tmp: string) {
  const file = path.join(tmp, `${path.basename(out)}.html`);
  fs.writeFileSync(file, html);
  await page.goto(pathToFileURL(file).href);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() =>
    Array.from(document.images).every((i) => i.complete && i.naturalWidth > 0),
  );
  const png = await page.screenshot({ type: "png" });
  await sharp(png).removeAlpha().png({ compressionLevel: 9 }).toFile(out);
}

function contactHtml(files: string[], dark: string, light: string): string {
  const cells = files
    .map(
      (f, i) =>
        `<figure><img src="${pathToFileURL(f).href}"><figcaption>${i + 1}. ${SHOTS[i].screen}</figcaption></figure>`,
    )
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${FONTS}
*{box-sizing:border-box;margin:0}
body{background:${light};font-family:Geist;padding:72px;width:${SHOTS.length * 420 + 144}px}
h1{font-weight:600;font-size:40px;color:${dark};letter-spacing:-0.02em}
h2{font-weight:400;font-size:22px;color:#566074;margin:10px 0 40px}
.row{display:flex;gap:24px}
figure{width:396px}
img{width:396px;height:${Math.round((396 * OUTPUT.height) / OUTPUT.width)}px;border-radius:18px;box-shadow:0 0 0 1px #10111414,0 12px 40px #1011141f;display:block}
figcaption{font-size:18px;line-height:1.35;color:#566074;margin-top:14px}
</style></head><body>
<h1>GainPeak 1.1.0 — App Store screenshots</h1>
<h2>${SHOTS.length} frames · ${OUTPUT.width} × ${OUTPUT.height} · upload order left to right</h2>
<div class="row">${cells}</div></body></html>`;
}

async function main() {
  const raw = arg("--raw");
  const out = arg("--out");
  const problems = sequenceProblems(SHOTS);
  if (problems.length) throw new Error(problems.join("\n"));
  if (out.startsWith(REPO_ROOT + path.sep))
    throw new Error("--out must be outside the repository");

  for (const s of SHOTS) {
    const f = path.join(raw, `${s.id}.png`);
    if (!fs.existsSync(f)) throw new Error(`missing raw capture ${f}`);
    const size = pngSize(fs.readFileSync(f));
    if (size.width !== OUTPUT.width || size.height !== OUTPUT.height)
      throw new Error(
        `${f} is ${size.width} × ${size.height}; capture on the ${OUTPUT.width} × ${OUTPUT.height} simulator`,
      );
  }

  fs.mkdirSync(out, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "appstore-shots-"));
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({
      viewport: { width: OUTPUT.width, height: OUTPUT.height },
      deviceScaleFactor: 1,
    });
    const written: string[] = [];
    for (const s of SHOTS) {
      const dest = path.join(out, outputName(s));
      await render(
        page,
        frameHtml(s, path.join(raw, `${s.id}.png`)),
        dest,
        tmp,
      );
      const bytes = fs.readFileSync(dest);
      const size = pngSize(bytes);
      if (size.width !== OUTPUT.width || size.height !== OUTPUT.height)
        throw new Error(`${dest} came out ${size.width} × ${size.height}`);
      if (pngColorType(bytes) !== 2)
        throw new Error(`${dest} is not opaque RGB`);
      written.push(dest);
      console.log(`wrote ${dest}`);
    }

    const sheet = await browser.newPage({ deviceScaleFactor: 1 });
    const html = path.join(tmp, "contact.html");
    fs.writeFileSync(
      html,
      contactHtml(written, colors.light.foreground, colors.light.canvas),
    );
    await sheet.goto(pathToFileURL(html).href);
    await sheet.evaluate(() => document.fonts.ready);
    await sheet.waitForFunction(() =>
      Array.from(document.images).every(
        (i) => i.complete && i.naturalWidth > 0,
      ),
    );
    const png = await sheet.screenshot({ type: "png", fullPage: true });
    const dest = path.join(out, "contact-sheet.png");
    await sharp(png).removeAlpha().png({ compressionLevel: 9 }).toFile(dest);
    console.log(`wrote ${dest}`);
  } finally {
    await browser.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
