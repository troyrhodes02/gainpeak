#!/usr/bin/env node
/**
 * GainPeak brand derivation (Overload 2.0 phase E1; spec RD-E-20, RD-E-21;
 * design.md §8; asset audit §5). Every app icon, favicon, splash image and
 * mark the product ships is derived here from ONE master:
 *
 *   docs/rebrand/gainpeak/source/gainpeak-symbol-master.svg
 *
 * The symbol is placed by its ink bounds (computed from the path, then
 * checked against a trimmed render), never by the untrimmed 1024 artboard.
 * Its path is copied unchanged: no redraw, no recolour (the tinted iPhone
 * icon, a greyscale variant the system recolours, is the one exception), no
 * effect, no rounded corners. Photos are not touched (E7 derives them).
 *
 *   npm run brand:derive            # write every output, then verify it
 *   npm run brand:derive -- --check # verify the committed outputs only
 *
 * sharp is the web app's dependency (scripts/workspace-boundaries.mjs keeps
 * it out of the root), so it is resolved from apps/web.
 */
import { Buffer } from "node:buffer";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);
const MASTER = path.join(
  ROOT,
  "docs/rebrand/gainpeak/source/gainpeak-symbol-master.svg",
);
const sharp = createRequire(path.join(ROOT, "apps/web/package.json"))("sharp");

/** The dark canvas (packages/shared/src/design/tokens.ts, RD-E-13). */
const CHARCOAL = "#101114";
/** The master's own fill, the GainPeak brand blue (RD-E-10). */
const BRAND = "#3B82F6";
/** Margin around the ink box for cropped marks, in master units. */
const MARGIN = 8;

/* ───────────────────────────── the master ───────────────────────────── */

/** The master's one path, after checking it is the approved file's shape. */
export function readMaster(svg) {
  if (/<(script|style|image|text|use|foreignObject)\b/i.test(svg))
    throw new Error("master: unexpected element");
  if (/\bhref\s*=/.test(svg)) throw new Error("master: external reference");
  const view = /viewBox="0 0 (\d+) (\d+)"/.exec(svg);
  if (!view || view[1] !== "1024" || view[2] !== "1024")
    throw new Error("master: expected a 1024 × 1024 viewBox");
  const paths = [...svg.matchAll(/<path\b([^>]*)\/>/g)];
  if (paths.length !== 1) throw new Error("master: expected exactly one path");
  const fill = /fill="([^"]+)"/.exec(paths[0][1])?.[1];
  if (fill?.toUpperCase() !== BRAND) throw new Error(`master: fill ${fill}`);
  const d = /\sd="([^"]+)"/.exec(paths[0][1])?.[1];
  if (!d) throw new Error("master: path has no d");
  return { d, fill };
}

/**
 * The exact ink bounds of an absolute M / L / Q / Z path: every vertex, plus
 * each quadratic's extreme where it bends past its end points.
 */
export function inkBounds(d) {
  const tokens = d.match(/[A-Za-z]|-?\d*\.?\d+(?:e-?\d+)?/g) ?? [];
  const pts = [];
  let i = 0;
  let cur = [0, 0];
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    const cmd = tokens[i++];
    if (cmd === "M" || cmd === "L") {
      cur = [num(), num()];
      pts.push(cur);
    } else if (cmd === "Q") {
      const c = [num(), num()];
      const e = [num(), num()];
      for (const axis of [0, 1]) {
        const den = cur[axis] - 2 * c[axis] + e[axis];
        if (den !== 0) {
          const t = (cur[axis] - c[axis]) / den;
          if (t > 0 && t < 1) {
            const at = (k) =>
              (1 - t) ** 2 * cur[k] + 2 * (1 - t) * t * c[k] + t ** 2 * e[k];
            pts.push([at(0), at(1)]);
          }
        }
      }
      cur = e;
      pts.push(cur);
    } else if (cmd === "Z" || cmd === "z") {
      // closes back to the start, which is already a point
    } else {
      throw new Error(`inkBounds: unsupported path command ${cmd}`);
    }
  }
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return {
    x,
    y,
    width: Math.max(...xs) - x,
    height: Math.max(...ys) - y,
    points: pts,
  };
}

/* ───────────────────────────── composition ───────────────────────────── */

/**
 * An SVG of `width × height` with the master path placed so its ink box is
 * `inkWidth` wide, centred at (cx, cy). Optional opaque background.
 */
function placed(
  master,
  ink,
  { width, height, inkWidth, cx, cy, background, fill },
) {
  const s = inkWidth / ink.width;
  const tx = cx - (ink.x + ink.width / 2) * s;
  const ty = cy - (ink.y + ink.height / 2) * s;
  const bg = background
    ? `<rect width="${width}" height="${height}" fill="${background}"/>`
    : "";
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${bg}<path transform="translate(${tx} ${ty}) scale(${s})" fill="${fill ?? master.fill}" d="${master.d}"/></svg>`,
  );
}

/** A PNG from an SVG buffer; opaque outputs have no alpha channel at all. */
async function png(svg, { opaque = false } = {}) {
  let img = sharp(svg, { density: 72 });
  if (opaque) img = img.flatten({ background: CHARCOAL }).removeAlpha();
  return img.png({ compressionLevel: 9, adaptiveFiltering: true }).toBuffer();
}

/** The app-icon composition (RD-E-21): ink 62% wide, centred, lifted 2%. */
function iconSvg(master, ink, size, { background = CHARCOAL, fill } = {}) {
  return placed(master, ink, {
    width: size,
    height: size,
    inkWidth: size * 0.62,
    cx: size / 2,
    cy: size / 2 - size * 0.02,
    background,
    fill,
  });
}

/** The cropped mark: the ink box plus MARGIN, `height` px tall. */
function markSvg(master, ink, height) {
  const boxW = ink.width + 2 * MARGIN;
  const boxH = ink.height + 2 * MARGIN;
  const width = Math.round((height * boxW) / boxH);
  const s = height / boxH;
  return placed(master, ink, {
    width,
    height,
    inkWidth: ink.width * s,
    cx: width / 2,
    cy: height / 2,
  });
}

/**
 * The maskable tile: every point of the symbol inside the central safe
 * circle (diameter 80% of the tile), with a 2% cushion.
 */
function maskableSvg(master, ink, size) {
  const cx0 = ink.x + ink.width / 2;
  const cy0 = ink.y + ink.height / 2;
  const reach = Math.max(
    ...ink.points.map(([x, y]) => Math.hypot(x - cx0, y - cy0)),
  );
  const radius = size * 0.4 * 0.98;
  return placed(master, ink, {
    width: size,
    height: size,
    inkWidth: (ink.width * radius) / reach,
    cx: size / 2,
    cy: size / 2,
    background: CHARCOAL,
  });
}

/** The symbol alone on transparent, ink `share` of the width, centred. */
function symbolSquare(master, ink, size, share) {
  return placed(master, ink, {
    width: size,
    height: size,
    inkWidth: size * share,
    cx: size / 2,
    cy: size / 2,
  });
}

/** A vector file: the master path unchanged, the viewBox around the ink. */
function vector(master, view) {
  const r = (n) => Math.round(n * 100) / 100;
  const [x, y, w, h] = view.map(r);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">\n  <path fill="${master.fill}" d="${master.d}"/>\n</svg>\n`;
}

/** An ICO container around PNG entries (Vista+ PNG-in-ICO). */
export function ico(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);
  const dir = Buffer.alloc(16 * entries.length);
  let offset = 6 + dir.length;
  entries.forEach(({ size, data }, n) => {
    const at = 16 * n;
    dir.writeUInt8(size >= 256 ? 0 : size, at);
    dir.writeUInt8(size >= 256 ? 0 : size, at + 1);
    dir.writeUInt8(0, at + 2); // no palette
    dir.writeUInt8(0, at + 3);
    dir.writeUInt16LE(1, at + 4); // planes
    dir.writeUInt16LE(32, at + 6); // bits per pixel
    dir.writeUInt32LE(data.length, at + 8);
    dir.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([header, dir, ...entries.map((e) => e.data)]);
}

/* ───────────────────────────── the outputs ───────────────────────────── */

const MOBILE = "apps/mobile/assets/brand";
const WEB_PUBLIC = "apps/web/public/brand";
const WEB_APP = "apps/web/src/app";

/**
 * Every output: its path, how it is made, and what verification expects
 * (`opaque`: no alpha channel; otherwise an alpha channel with transparent
 * corners).
 */
async function outputs(master, ink) {
  const markBox = [
    ink.x - MARGIN,
    ink.y - MARGIN,
    ink.width + 2 * MARGIN,
    ink.height + 2 * MARGIN,
  ];
  const side = ink.width + 2 * MARGIN;
  const squareBox = [
    ink.x - MARGIN,
    ink.y + ink.height / 2 - side / 2,
    side,
    side,
  ];
  const favicon = await Promise.all(
    [16, 32, 48].map(async (size) => ({
      size,
      data: await png(symbolSquare(master, ink, size, 0.94)),
    })),
  );
  return [
    // iPhone (RD-E-21, RD-E-22)
    {
      file: `${MOBILE}/gainpeak-icon.png`,
      size: [1024, 1024],
      opaque: true,
      data: await png(iconSvg(master, ink, 1024), { opaque: true }),
    },
    {
      file: `${MOBILE}/gainpeak-icon-dark.png`,
      size: [1024, 1024],
      data: await png(iconSvg(master, ink, 1024, { background: null })),
    },
    {
      file: `${MOBILE}/gainpeak-icon-tinted.png`,
      size: [1024, 1024],
      greyscale: true,
      // The system tints by luminance, so the symbol is the lightest grey.
      data: await png(
        iconSvg(master, ink, 1024, { background: null, fill: "#FFFFFF" }),
      ),
    },
    // The splash is shown at imageWidth 96 pt in a square view (aspect fit):
    // the symbol fills 96% of the width, centred on its ink box.
    {
      file: `${MOBILE}/gainpeak-splash.png`,
      size: [1024, 1024],
      data: await png(symbolSquare(master, ink, 1024, 0.96)),
    },
    {
      file: `${MOBILE}/gainpeak-mark.png`,
      size: null,
      height: 240,
      data: await png(markSvg(master, ink, 240)),
    },
    // Web (RD-E-21, RD-E-23)
    { file: `${WEB_PUBLIC}/gainpeak-mark.svg`, text: vector(master, markBox) },
    {
      file: `${WEB_PUBLIC}/gainpeak-mark.png`,
      size: null,
      height: 512,
      data: await png(markSvg(master, ink, 512)),
    },
    {
      file: `${WEB_PUBLIC}/gainpeak-app-192.png`,
      size: [192, 192],
      opaque: true,
      data: await png(iconSvg(master, ink, 192), { opaque: true }),
    },
    {
      file: `${WEB_PUBLIC}/gainpeak-app-512.png`,
      size: [512, 512],
      opaque: true,
      data: await png(iconSvg(master, ink, 512), { opaque: true }),
    },
    {
      file: `${WEB_PUBLIC}/gainpeak-app-maskable-512.png`,
      size: [512, 512],
      opaque: true,
      data: await png(maskableSvg(master, ink, 512), { opaque: true }),
    },
    {
      file: `${WEB_APP}/apple-icon.png`,
      size: [180, 180],
      opaque: true,
      data: await png(iconSvg(master, ink, 180), { opaque: true }),
    },
    { file: `${WEB_APP}/icon.svg`, text: vector(master, squareBox) },
    { file: `${WEB_APP}/favicon.ico`, ico: favicon, data: ico(favicon) },
  ];
}

/* ───────────────────────────── verification ───────────────────────────── */

async function verifyPng(o, bytes) {
  const meta = await sharp(bytes).metadata();
  const problems = [];
  if (meta.format !== "png") problems.push(`format ${meta.format}`);
  if (o.size && (meta.width !== o.size[0] || meta.height !== o.size[1]))
    problems.push(`size ${meta.width}×${meta.height}`);
  if (o.height && meta.height !== o.height)
    problems.push(`height ${meta.height}`);
  if (o.opaque) {
    if (meta.hasAlpha || meta.channels !== 3)
      problems.push("has an alpha channel");
    // Square corners: the corner pixels are the full charcoal tile.
    const { data, info } = await sharp(bytes)
      .raw()
      .toBuffer({ resolveWithObject: true });
    const px = (x, y) => [
      ...data.subarray((y * info.width + x) * 3, (y * info.width + x) * 3 + 3),
    ];
    const charcoal = [0x10, 0x11, 0x14];
    for (const [x, y] of [
      [0, 0],
      [info.width - 1, 0],
      [0, info.height - 1],
      [info.width - 1, info.height - 1],
    ])
      if (px(x, y).some((v, k) => v !== charcoal[k]))
        problems.push(`corner ${x},${y} is not charcoal`);
  } else {
    if (!meta.hasAlpha) problems.push("no alpha channel");
    const { data, info } = await sharp(bytes)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const alpha = (x, y) => data[(y * info.width + x) * 4 + 3];
    for (const [x, y] of [
      [0, 0],
      [info.width - 1, 0],
      [0, info.height - 1],
      [info.width - 1, info.height - 1],
    ])
      if (alpha(x, y) !== 0)
        problems.push(`corner ${x},${y} is not transparent`);
    if (o.greyscale) {
      for (let i = 0; i < data.length; i += 4)
        if (
          data[i + 3] > 0 &&
          (data[i] !== data[i + 1] || data[i + 1] !== data[i + 2])
        ) {
          problems.push("not greyscale");
          break;
        }
    }
  }
  return problems;
}

async function verify(list) {
  let failed = false;
  for (const o of list) {
    const abs = path.join(ROOT, o.file);
    if (!fs.existsSync(abs)) {
      console.log(`MISSING ${o.file}`);
      failed = true;
      continue;
    }
    const bytes = fs.readFileSync(abs);
    let problems = [];
    let detail = "";
    if (o.text !== undefined) {
      if (bytes.toString("utf8") !== o.text)
        problems.push("differs from the derivation");
      detail = /viewBox="([^"]+)"/.exec(o.text)[1];
    } else if (o.ico) {
      if (!bytes.equals(o.data)) problems.push("differs from the derivation");
      const count = bytes.readUInt16LE(4);
      const sizes = [];
      for (let n = 0; n < count; n++) {
        const at = 6 + 16 * n;
        const entry = bytes.subarray(
          bytes.readUInt32LE(at + 12),
          bytes.readUInt32LE(at + 12) + bytes.readUInt32LE(at + 8),
        );
        const meta = await sharp(entry).metadata();
        sizes.push(`${meta.width}`);
        problems.push(
          ...(
            await verifyPng({ size: [o.ico[n].size, o.ico[n].size] }, entry)
          ).map((p) => `${meta.width}px: ${p}`),
        );
      }
      detail = `${sizes.join("/")} px`;
    } else {
      if (!bytes.equals(o.data)) problems.push("differs from the derivation");
      problems.push(...(await verifyPng(o, bytes)));
      const meta = await sharp(bytes).metadata();
      detail = `${meta.width}×${meta.height} ${o.opaque ? "opaque" : "transparent"}`;
    }
    console.log(
      `${problems.length ? "FAIL" : "ok  "} ${o.file} (${detail}, ${bytes.length} B)${problems.length ? `: ${problems.join("; ")}` : ""}`,
    );
    failed ||= problems.length > 0;
  }
  return !failed;
}

/* ───────────────────────────── main ───────────────────────────── */

async function main() {
  const check = process.argv.includes("--check");
  const master = readMaster(fs.readFileSync(MASTER, "utf8"));
  const ink = inkBounds(master.d);

  // The computed bounds must agree with the rendered ink within a pixel.
  const { info } = await sharp(fs.readFileSync(MASTER), { density: 72 })
    .trim({ background: "#00000000", threshold: 1 })
    .toBuffer({ resolveWithObject: true });
  const rendered = {
    x: -info.trimOffsetLeft,
    y: -info.trimOffsetTop,
    width: info.width,
    height: info.height,
  };
  for (const k of ["x", "y", "width", "height"])
    if (Math.abs(rendered[k] - ink[k]) > 1.5)
      throw new Error(
        `ink bounds disagree on ${k}: path ${ink[k]}, render ${rendered[k]}`,
      );
  console.log(
    `master ink ${ink.width}×${ink.height} at (${ink.x}, ${ink.y}); render agrees (${rendered.width}×${rendered.height} at ${rendered.x}, ${rendered.y})`,
  );

  const list = await outputs(master, ink);
  if (!check) {
    for (const o of list) {
      const abs = path.join(ROOT, o.file);
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, o.text ?? o.data);
    }
  }
  if (!(await verify(list))) {
    console.error("brand outputs failed verification");
    process.exit(1);
  }
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
