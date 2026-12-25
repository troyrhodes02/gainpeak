/**
 * Overload 2.0 D (spec §9.7; RD-D-55): no web image carries metadata. Every
 * `.png` and `.webp` under apps/web/public and apps/web/src/app is read by
 * its chunks: a PNG may carry no `eXIf`, `tEXt`, `iTXt`, `zTXt`, `tIME` or
 * `caBX` (C2PA) chunk and no byte after `IEND`, and a WebP no `EXIF`, `XMP `
 * or `C2PA` chunk and no byte after its RIFF size (RD-D-113). This covers the 18
 * landing screens, the social image and every shipped web image.
 *
 * The parser here is deliberately independent of the strip tool
 * (scripts/marketing-shots/strip-c2pa.ts), whose byte-for-byte rule is
 * tested at the end.
 */
import fs from "node:fs";
import path from "node:path";
import {
  idatBytes,
  onlyChunksRemoved,
  stripPngChunks,
} from "../../scripts/marketing-shots/strip-c2pa";

const WEB = path.resolve(__dirname, "..", "..");
const ROOTS = ["public", path.join("src", "app")];
const PNG_FORBIDDEN = ["eXIf", "tEXt", "iTXt", "zTXt", "tIME", "caBX"];
const WEBP_FORBIDDEN = ["EXIF", "XMP ", "C2PA"];

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else if (/\.(png|webp)$/i.test(entry.name)) out.push(p);
  }
  return out;
}

/** The chunk types up to and including IEND, and the bytes left after it. */
function pngChunks(bytes: Buffer): { types: string[]; trailing: number } {
  expect(bytes.subarray(1, 4).toString("ascii")).toBe("PNG");
  const types: string[] = [];
  let offset = 8;
  while (offset + 8 <= bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString("latin1", offset + 4, offset + 8);
    types.push(type);
    offset += 12 + length;
    if (type === "IEND") break;
  }
  return { types, trailing: bytes.length - offset };
}

function pngTypes(bytes: Buffer): string[] {
  return pngChunks(bytes).types;
}

function webpTypes(bytes: Buffer): string[] {
  expect(bytes.subarray(0, 4).toString("ascii")).toBe("RIFF");
  expect(bytes.subarray(8, 12).toString("ascii")).toBe("WEBP");
  const types: string[] = [];
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const length = bytes.readUInt32LE(offset + 4);
    types.push(bytes.toString("latin1", offset, offset + 4));
    offset += 8 + length + (length & 1);
  }
  return types;
}

const files = ROOTS.flatMap((root) => walk(path.join(WEB, root)));

describe("image metadata (spec §9.7)", () => {
  it("finds the shipped images, the 18 screens and the social image", () => {
    const rel = files.map((f) => path.relative(WEB, f));
    expect(rel).toEqual(
      expect.arrayContaining([
        "src/app/opengraph-image.png",
        "src/app/apple-icon.png",
        "public/brand/gainpeak-mark.png",
        "public/brand/gainpeak-app-192.png",
        "public/brand/gainpeak-app-512.png",
        "public/brand/gainpeak-app-maskable-512.png",
        "public/marketing/screens/o2/today-dark-desktop.webp",
      ]),
    );
    expect(
      rel.filter((f) => f.startsWith("public/marketing/screens/o2/")),
    ).toHaveLength(18);
    // GainPeak 2.0 E7: the six photo-band files, and nothing else there.
    expect(rel.filter((f) => f.startsWith("public/landing/")).sort()).toEqual(
      ["boundary", "closing", "effort"]
        .flatMap((slot) => [
          `public/landing/band-${slot}-tall.webp`,
          `public/landing/band-${slot}-wide.webp`,
        ])
        .sort(),
    );
  });

  it.each(["boundary", "effort", "closing"])(
    "the %s band files are the source's size or smaller, opaque sRGB WebP (RD-E-30)",
    async (slot) => {
      const sharp = (await import("sharp")).default;
      const master = await sharp(
        path.join(
          WEB,
          "..",
          "..",
          "docs/rebrand/gainpeak/source",
          `photo-${slot}-master.jpg`,
        ),
      ).metadata();
      for (const [form, size] of [
        ["wide", [master.width, master.height]],
        ["tall", [Math.round((master.height! * 2) / 3), master.height]],
      ] as const) {
        const meta = await sharp(
          path.join(WEB, "public/landing", `band-${slot}-${form}.webp`),
        ).metadata();
        expect([form, meta.format, meta.width, meta.height]).toEqual([
          form,
          "webp",
          ...size,
        ]);
        expect(meta.width! <= master.width!).toBe(true);
        expect(meta.height! <= master.height!).toBe(true);
        expect(meta.hasAlpha).toBe(false);
        expect(meta.space).toBe("srgb");
        expect(meta.exif).toBeUndefined();
        expect(meta.xmp).toBeUndefined();
        expect(meta.icc).toBeUndefined();
      }
    },
  );

  it.each(files.map((f) => [path.relative(WEB, f), f]))(
    "%s carries no metadata chunk",
    (_rel, file) => {
      const bytes = fs.readFileSync(file);
      if (file.toLowerCase().endsWith(".png")) {
        const { types, trailing } = pngChunks(bytes);
        expect(types[0]).toBe("IHDR");
        expect(types.at(-1)).toBe("IEND");
        expect(trailing).toBe(0);
        expect(types.filter((t) => PNG_FORBIDDEN.includes(t))).toEqual([]);
      } else {
        // The RIFF size covers the whole file: nothing hides after it.
        expect(bytes.readUInt32LE(4) + 8).toBe(bytes.length);
        const types = webpTypes(bytes);
        expect(types.filter((t) => WEBP_FORBIDDEN.includes(t))).toEqual([]);
      }
    },
  );
});

describe("the C2PA strip copies every other chunk byte for byte", () => {
  function chunk(type: string, data: Buffer): Buffer {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(data.length, 0);
    head.write(type, 4, "latin1");
    // The CRC is copied, not recomputed, so any 4 bytes exercise the rule.
    return Buffer.concat([head, data, Buffer.from([1, 2, 3, 4])]);
  }
  const signature = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);
  const png = Buffer.concat([
    signature,
    chunk("IHDR", Buffer.alloc(13, 7)),
    chunk("caBX", Buffer.from("manifest")),
    chunk("IDAT", Buffer.from("pixels-1")),
    chunk("IDAT", Buffer.from("pixels-2")),
    chunk("IEND", Buffer.alloc(0)),
  ]);

  it("drops only caBX and keeps IHDR and every IDAT", () => {
    const out = stripPngChunks(png, ["caBX"]);
    expect(pngTypes(out)).toEqual(["IHDR", "IDAT", "IDAT", "IEND"]);
    expect(idatBytes(out)).toEqual(idatBytes(png));
    expect(idatBytes(out).toString()).toBe("pixels-1pixels-2");
    expect(onlyChunksRemoved(png, out, ["caBX"])).toBe(true);
    expect(out.length).toBe(png.length - (12 + "manifest".length));
  });

  it("notices any other change", () => {
    const out = stripPngChunks(png, ["caBX"]);
    const tampered = Buffer.from(out);
    tampered[tampered.length - 20] ^= 0xff;
    expect(onlyChunksRemoved(png, tampered, ["caBX"])).toBe(false);
    expect(onlyChunksRemoved(png, png, ["caBX"])).toBe(false);
  });
});

describe("the metadata check itself (RD-D-113)", () => {
  function chunk(type: string, data: Buffer): Buffer {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(data.length, 0);
    head.write(type, 4, "latin1");
    return Buffer.concat([head, data, Buffer.alloc(4)]);
  }
  const signature = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);
  const clean = Buffer.concat([
    signature,
    chunk("IHDR", Buffer.alloc(13)),
    chunk("IDAT", Buffer.from("x")),
    chunk("IEND", Buffer.alloc(0)),
  ]);

  it("reads a clean PNG to its IEND with nothing after", () => {
    expect(pngChunks(clean)).toEqual({
      types: ["IHDR", "IDAT", "IEND"],
      trailing: 0,
    });
  });

  it("sees bytes appended after IEND", () => {
    const appended = Buffer.concat([clean, Buffer.from("<x:xmpmeta/>")]);
    expect(pngChunks(appended).trailing).toBe(12);
  });

  it("sees a tIME chunk", () => {
    const timed = Buffer.concat([
      signature,
      chunk("IHDR", Buffer.alloc(13)),
      chunk("tIME", Buffer.alloc(7)),
      chunk("IDAT", Buffer.from("x")),
      chunk("IEND", Buffer.alloc(0)),
    ]);
    expect(pngTypes(timed).filter((t) => PNG_FORBIDDEN.includes(t))).toEqual([
      "tIME",
    ]);
  });

  it("sees a WebP C2PA chunk", () => {
    const riffChunk = (type: string, data: Buffer) => {
      const head = Buffer.alloc(8);
      head.write(type, 0, "latin1");
      head.writeUInt32LE(data.length, 4);
      return Buffer.concat([head, data]);
    };
    const body = Buffer.concat([
      Buffer.from("WEBP"),
      riffChunk("VP8 ", Buffer.alloc(10)),
      riffChunk("C2PA", Buffer.alloc(4)),
    ]);
    const head = Buffer.alloc(8);
    head.write("RIFF", 0, "latin1");
    head.writeUInt32LE(body.length, 4);
    const webp = Buffer.concat([head, body]);
    expect(webpTypes(webp).filter((t) => WEBP_FORBIDDEN.includes(t))).toEqual([
      "C2PA",
    ]);
  });
});
