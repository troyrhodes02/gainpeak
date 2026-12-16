/**
 * Remove the C2PA (`caBX`) chunk from the shipped web PNGs (Overload 2.0 D,
 * spec §9.7; RD-D-55). Operator tooling: never imported by `src/`.
 *
 *   npx tsx scripts/marketing-shots/strip-c2pa.ts            # dry run
 *   npx tsx scripts/marketing-shots/strip-c2pa.ts --execute  # rewrite
 *
 * Only the named chunk types are dropped. Every other chunk is copied byte
 * for byte (length, type, data and CRC), so IHDR, PLTE and every IDAT are
 * unchanged and the pixels are identical. Before writing, it checks that the
 * concatenated IDAT bytes and every kept chunk match the original, and it
 * refuses a file that would change in any other way.
 */
import fs from "node:fs";
import path from "node:path";

export const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

export type PngChunk = { type: string; start: number; end: number };

/** The chunks of a PNG, in order, each with its byte range (length to CRC). */
export function pngChunks(bytes: Buffer): PngChunk[] {
  if (!bytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error("not a PNG");
  }
  const chunks: PngChunk[] = [];
  let offset = 8;
  while (offset < bytes.length) {
    if (offset + 12 > bytes.length) throw new Error("truncated PNG chunk");
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString("latin1", offset + 4, offset + 8);
    const end = offset + 12 + length;
    if (end > bytes.length) throw new Error("truncated PNG chunk");
    chunks.push({ type, start: offset, end });
    offset = end;
    if (type === "IEND") break;
  }
  return chunks;
}

/** The concatenated IDAT data: the compressed pixels. */
export function idatBytes(bytes: Buffer): Buffer {
  return Buffer.concat(
    pngChunks(bytes)
      .filter((c) => c.type === "IDAT")
      .map((c) => bytes.subarray(c.start + 8, c.end - 4)),
  );
}

/** A copy without the named chunk types; every other chunk byte for byte. */
export function stripPngChunks(bytes: Buffer, drop: readonly string[]): Buffer {
  const kept = pngChunks(bytes).filter((c) => !drop.includes(c.type));
  return Buffer.concat([
    PNG_SIGNATURE,
    ...kept.map((c) => bytes.subarray(c.start, c.end)),
  ]);
}

/** True when `after` is `before` minus the dropped chunks and nothing else. */
export function onlyChunksRemoved(
  before: Buffer,
  after: Buffer,
  drop: readonly string[],
): boolean {
  const keptBefore = pngChunks(before).filter((c) => !drop.includes(c.type));
  const afterChunks = pngChunks(after);
  if (afterChunks.some((c) => drop.includes(c.type))) return false;
  if (keptBefore.length !== afterChunks.length) return false;
  const same = keptBefore.every((c, i) =>
    before
      .subarray(c.start, c.end)
      .equals(after.subarray(afterChunks[i].start, afterChunks[i].end)),
  );
  return same && idatBytes(before).equals(idatBytes(after));
}

const WEB = path.resolve(__dirname, "..", "..");

/**
 * The shipped web PNGs that carry a `caBX` chunk. Overload 2.0 D stripped the
 * seven Overload brand files that did; GainPeak 2.0 E1 retired or replaced
 * every one of them with outputs of `npm run brand:derive` (sharp writes no
 * metadata chunk), so none is left. tests/unit/image-metadata.test.ts keeps
 * it that way; a new file that needs the strip is listed here.
 */
export const C2PA_FILES: readonly string[] = [];

function main() {
  const execute = process.argv.includes("--execute");
  for (const rel of C2PA_FILES) {
    const file = path.join(WEB, rel);
    const before = fs.readFileSync(file);
    const types = pngChunks(before).map((c) => c.type);
    if (!types.includes("caBX")) {
      console.log(`${rel}: no caBX chunk, left as is`);
      continue;
    }
    const after = stripPngChunks(before, ["caBX"]);
    if (!onlyChunksRemoved(before, after, ["caBX"])) {
      console.log(`${rel}: would change beyond the chunk, LEFT AS IS`);
      continue;
    }
    console.log(
      `${rel}: ${before.length} → ${after.length} bytes; IDAT ${idatBytes(before).length} bytes identical; kept ${pngChunks(
        after,
      )
        .map((c) => c.type)
        .join(",")}`,
    );
    if (execute) fs.writeFileSync(file, after);
  }
  if (!execute) console.log("Dry run: nothing written. Re-run with --execute.");
}

if (require.main === module) main();
