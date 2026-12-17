#!/usr/bin/env node
/**
 * GainPeak landing photo derivation (Overload 2.0 phase E7; spec RD-E-30,
 * RD-E-31; design.md §9). The three landing photo bands are derived here from
 * the committed masters, and from nothing else:
 *
 *   docs/rebrand/gainpeak/source/photo-{boundary,effort,closing}-master.jpg
 *
 * Per slot, two WebPs under apps/web/public/landing/:
 *
 * - `band-<slot>-wide.webp`: the whole frame at the source's own size
 *   (1672 × 941 today), for 768 px and up. Never upscaled: a wide output is
 *   never larger than its master.
 * - `band-<slot>-tall.webp`: an art-directed 2:3 crop at the source's full
 *   height (627 × 941 today) around the right-weighted subject, for phones.
 *   The left offset is chosen by eye per photo (TALL_LEFT below).
 *
 * Both are sRGB, carry no metadata (sharp writes none unless asked), and are
 * never darkened: the bands' scrims are CSS (components/marketing/photo-band).
 * The masters are read only, never written.
 *
 *   npm run brand:photos            # write every output, then verify it
 *   npm run brand:photos -- --check # verify the committed outputs only
 *
 * sharp is the web app's dependency (scripts/workspace-boundaries.mjs keeps
 * it out of the root), so it is resolved from apps/web, as in
 * derive-assets.mjs. If higher-resolution masters replace these under the
 * same names (OQ-E-1), rerun: the wide output follows the master's size and
 * the tall crop's offset scales with its width.
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);
const SOURCE = "docs/rebrand/gainpeak/source";
const OUT = "apps/web/public/landing";
const sharp = createRequire(path.join(ROOT, "apps/web/package.json"))("sharp");

/** WebP quality for every output (RD-E-30: about 82). */
const QUALITY = 82;
/** The tall crop's shape: 2 wide by 3 tall. */
const TALL_ASPECT = 2 / 3;

/**
 * The tall crop's left edge, as a share of the master's width, chosen by
 * looking at each 1672 × 941 master (the pixel offsets at that size are in
 * the comments). Each keeps the right-weighted subject whole and centred
 * enough to read at phone width, where the band's text sits above it.
 */
export const TALL_LEFT = {
  // x 1000 to 1627: the nearest rack's upright, the loaded barbell across it,
  // the bench and the wood platform under it. Drops the ceiling lights and
  // the dark empty floor on the left.
  boundary: 1000 / 1672,
  // x 870 to 1497: the lifter from head to shoes with the bar across his
  // back, the inner face of the left plates and the right rack upright.
  // The right plates (x > 1440) are mostly outside; the lifter is the subject.
  effort: 870 / 1672,
  // x 935 to 1562: the whole belt with its buckle, the chalk bowl, the plate
  // on its sleeve and the near half of the towel over the rack.
  closing: 935 / 1672,
};

export const SLOTS = /** @type {const} */ (["boundary", "effort", "closing"]);

function masterPath(slot) {
  return path.join(ROOT, SOURCE, `photo-${slot}-master.jpg`);
}

/** The master's size, after checking it is a plain, opaque, upright JPEG. */
async function readMaster(slot) {
  const bytes = fs.readFileSync(masterPath(slot));
  const meta = await sharp(bytes).metadata();
  if (meta.format !== "jpeg") throw new Error(`${slot}: not a JPEG`);
  if (meta.hasAlpha) throw new Error(`${slot}: has alpha`);
  if (meta.orientation && meta.orientation !== 1)
    throw new Error(`${slot}: EXIF orientation ${meta.orientation}`);
  if (meta.space !== "srgb")
    throw new Error(`${slot}: colour space ${meta.space}`);
  return { bytes, width: meta.width, height: meta.height };
}

/** The tall crop's box inside a master of `width × height`. */
export function tallBox(slot, width, height) {
  const w = Math.round(height * TALL_ASPECT);
  const left = Math.min(
    Math.max(0, Math.round(TALL_LEFT[slot] * width)),
    width - w,
  );
  return { left, top: 0, width: w, height };
}

function encode(image) {
  return image
    .toColourspace("srgb")
    .webp({ quality: QUALITY, effort: 6 })
    .toBuffer();
}

async function outputs() {
  const list = [];
  for (const slot of SLOTS) {
    const master = await readMaster(slot);
    const box = tallBox(slot, master.width, master.height);
    list.push(
      {
        slot,
        file: `${OUT}/band-${slot}-wide.webp`,
        size: [master.width, master.height],
        master,
        data: await encode(sharp(master.bytes)),
      },
      {
        slot,
        file: `${OUT}/band-${slot}-tall.webp`,
        size: [box.width, box.height],
        master,
        box,
        data: await encode(sharp(master.bytes).extract(box)),
      },
    );
  }
  return list;
}

/** WebP chunk ids up to the RIFF size, and the bytes left after it. */
function riffChunks(bytes) {
  const types = [];
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const length = bytes.readUInt32LE(offset + 4);
    types.push(bytes.toString("latin1", offset, offset + 4));
    offset += 8 + length + (length & 1);
  }
  return { types, trailing: bytes.length - (bytes.readUInt32LE(4) + 8) };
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
    const problems = [];
    if (!bytes.equals(o.data)) problems.push("differs from the derivation");
    const meta = await sharp(bytes).metadata();
    if (meta.format !== "webp") problems.push(`format ${meta.format}`);
    if (meta.width !== o.size[0] || meta.height !== o.size[1])
      problems.push(`size ${meta.width}×${meta.height}`);
    if (meta.width > o.master.width || meta.height > o.master.height)
      problems.push("larger than its master (upscaled)");
    if (meta.hasAlpha) problems.push("has alpha");
    if (meta.space !== "srgb") problems.push(`colour space ${meta.space}`);
    const { types, trailing } = riffChunks(bytes);
    const banned = types.filter((t) =>
      ["EXIF", "XMP ", "ICCP", "C2PA"].includes(t),
    );
    if (banned.length) problems.push(`metadata chunks ${banned.join(",")}`);
    if (trailing !== 0) problems.push(`${trailing} bytes after the RIFF`);
    const crop = o.box ? `, crop x ${o.box.left}` : "";
    console.log(
      `${problems.length ? "FAIL" : "ok  "} ${o.file} (${meta.width}×${meta.height}${crop}, ${bytes.length} B)${problems.length ? `: ${problems.join("; ")}` : ""}`,
    );
    failed ||= problems.length > 0;
  }
  return !failed;
}

async function main() {
  const check = process.argv.includes("--check");
  const list = await outputs();
  if (!check) {
    for (const o of list) {
      const abs = path.join(ROOT, o.file);
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, o.data);
    }
  }
  if (!(await verify(list))) {
    console.error("landing photo outputs failed verification");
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
