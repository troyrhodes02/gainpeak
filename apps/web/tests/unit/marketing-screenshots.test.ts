/**
 * Overload 2.0 D (spec §9.3 to §9.5, §11.1): the landing's screenshot
 * manifest. Every captured file exists, is WebP by its bytes, fits the budget
 * and its declared size; every provenance is the demo account's and carries
 * only the declared keys; no alt text names a person, an email, "Staging" or
 * "Tester", and a web capture is never called the iPhone app.
 *
 * PR 3 adds the 18 files and pins that count, and removes the 2026-11-04 PNGs.
 */
import fs from "node:fs";
import path from "node:path";
import { HERO } from "@/lib/marketing/copy";
import { SHOT_SIZE, SHOTS, type ShotForm } from "@/lib/marketing/screenshots";

const PUBLIC = path.resolve(__dirname, "..", "..", "public");
const MAX_BYTES = 400 * 1024;
const PROVENANCE_KEYS = [
  "account",
  "capturedOn",
  "client",
  "commit",
  "device",
  "route",
  "source",
  "synthetic",
].sort();

/** A lossy (VP8) or extended (VP8X) WebP's canvas size, from its header. */
function webpSize(bytes: Buffer): { width: number; height: number } {
  const chunk = bytes.subarray(12, 16).toString("ascii");
  if (chunk === "VP8X") {
    return {
      width: 1 + bytes.readUIntLE(24, 3),
      height: 1 + bytes.readUIntLE(27, 3),
    };
  }
  if (chunk === "VP8 ") {
    return {
      width: bytes.readUInt16LE(26) & 0x3fff,
      height: bytes.readUInt16LE(28) & 0x3fff,
    };
  }
  throw new Error(`unexpected WebP chunk ${chunk}`);
}

describe("screenshot manifest (spec §9.5)", () => {
  it("holds exactly the seven shot ids", () => {
    expect(Object.keys(SHOTS).sort()).toEqual([
      "exercise",
      "help",
      "history",
      "profile",
      "spotlight",
      "today",
      "workout",
    ]);
    for (const [id, shot] of Object.entries(SHOTS)) expect(shot.id).toBe(id);
  });

  it("reserves each form at its capture size", () => {
    expect(SHOT_SIZE).toEqual({
      phone: { width: 780, height: 1688 },
      desktop: { width: 2880, height: 1800 },
    });
  });

  it("captures exactly the 18 files the landing draws (spec §9.3)", () => {
    const declared = Object.values(SHOTS).flatMap((shot) =>
      (["phone", "desktop"] as ShotForm[]).flatMap((form) => {
        const sources = shot[form];
        return sources ? [sources.light.src, sources.dark.src] : [];
      }),
    );
    expect(declared).toHaveLength(18);
    expect(new Set(declared).size).toBe(18);
    const forms = Object.fromEntries(
      Object.values(SHOTS).map((s) => [
        s.id,
        (["phone", "desktop"] as ShotForm[]).filter((f) => s[f] !== null),
      ]),
    );
    expect(forms).toEqual({
      today: ["phone", "desktop"],
      spotlight: ["phone"],
      exercise: ["phone", "desktop"],
      workout: ["phone"],
      history: ["desktop"],
      profile: ["phone"],
      help: ["phone"],
    });
    // Nothing else sits in the folder, and the 2026-11-04 PNGs are gone.
    const dir = path.join(PUBLIC, "marketing", "screens");
    expect(fs.readdirSync(path.join(dir, "o2")).sort()).toEqual(
      declared.map((src) => path.basename(src)).sort(),
    );
    expect(fs.readdirSync(dir)).toEqual(["o2"]);
    // The total stays under 5 MB (RD-D-71).
    const total = declared.reduce(
      (sum, src) => sum + fs.statSync(path.join(PUBLIC, src)).size,
      0,
    );
    expect(total).toBeLessThan(5 * 1024 * 1024);
  });

  it("alt text describes the screen and names no person, email, Staging or Tester", () => {
    for (const shot of Object.values(SHOTS)) {
      expect(shot.alt.length).toBeGreaterThan(20);
      expect(shot.alt).not.toMatch(
        /staging|tester|@|overload_demo|gainpeak_demo|o2-d-demo|sam rivera|jordan lee/i,
      );
      const ios = [shot.phone, shot.desktop].some(
        (f) => f?.provenance.client === "ios",
      );
      if (!ios) expect(shot.alt).not.toMatch(/iphone/i);
    }
  });

  it("the one caption is honest: a demo account, never the iPhone, a person or an email (RD-D-24, RD-D-96)", () => {
    expect(HERO.caption).toBe("Example data from a demo account.");
    expect(HERO.caption).not.toMatch(/staging|tester|@|iphone/i);
  });

  it("every captured file exists, is WebP, fits the budget and its size, with demo provenance", () => {
    for (const shot of Object.values(SHOTS)) {
      for (const form of ["phone", "desktop"] as ShotForm[]) {
        const sources = shot[form];
        if (!sources) continue;
        expect(sources.provenance.synthetic).toBe(true);
        expect(sources.provenance.account).toBe("demo");
        expect(Object.keys(sources.provenance).sort()).toEqual(PROVENANCE_KEYS);
        expect(sources.provenance.client).toBe("web");
        expect(sources.provenance.device).toBe(
          form === "phone" ? "web 390 × 844 @2x" : "web 1440 × 900 @2x",
        );
        expect(sources.provenance.source).toMatch(/^dpl_[A-Za-z0-9]+$/);
        expect(sources.provenance.commit).toMatch(/^[0-9a-f]{40}$/);
        expect(sources.provenance.capturedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        // Ids are replaced by <…> (spec §9.5); no email, no user id.
        expect(sources.provenance.route).not.toMatch(
          /[0-9a-f]{8}-[0-9a-f]{4}|@/i,
        );
        for (const image of [sources.light, sources.dark]) {
          expect(image.src).toMatch(
            new RegExp(
              `^/marketing/screens/o2/${shot.id}-(light|dark)-${form}\\.webp$`,
            ),
          );
          expect(image).toMatchObject(SHOT_SIZE[form]);
          const bytes = fs.readFileSync(path.join(PUBLIC, image.src));
          expect(bytes.subarray(0, 4).toString("ascii")).toBe("RIFF");
          expect(bytes.subarray(8, 12).toString("ascii")).toBe("WEBP");
          expect(bytes.length).toBeLessThanOrEqual(MAX_BYTES);
          expect(webpSize(bytes)).toEqual(SHOT_SIZE[form]);
        }
      }
    }
  });
});
