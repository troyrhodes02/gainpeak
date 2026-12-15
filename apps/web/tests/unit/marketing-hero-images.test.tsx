/**
 * Overload 2.0 D (spec §8.4, §9.5; RD-D-91, RD-D-92): how the landing's
 * captured frames load once PR 3 fills them. Every <img> is lazy, so a frame
 * hidden at a width never downloads; the hero preloads exactly the frame a
 * visitor sees first, per width and scheme, at high priority; and no
 * pending frame is left (RD-D-96).
 */
import type { Shot, ShotId } from "@/lib/marketing/screenshots";

const image = (
  shot: string,
  scheme: string,
  form: string,
  w: number,
  h: number,
) => ({
  src: `/marketing/screens/o2/${shot}-${scheme}-${form}.webp`,
  width: w,
  height: h,
});
const provenance = {
  synthetic: true as const,
  client: "web" as const,
  device: "web 390 × 844 @2x",
  source: "dpl_test",
  commit: "0000000",
  capturedOn: "2026-12-15",
  route: "/",
  account: "demo" as const,
};

jest.mock("@/lib/marketing/screenshots", () => {
  const actual = jest.requireActual("@/lib/marketing/screenshots");
  const filled: Record<ShotId, Shot> = { ...actual.SHOTS };
  filled.today = {
    ...actual.SHOTS.today,
    phone: {
      light: image("today", "light", "phone", 780, 1688),
      dark: image("today", "dark", "phone", 780, 1688),
      provenance,
    },
    desktop: {
      light: image("today", "light", "desktop", 2880, 1800),
      dark: image("today", "dark", "desktop", 2880, 1800),
      provenance,
    },
  };
  return { ...actual, SHOTS: filled };
});

async function render(node: React.ReactNode): Promise<string> {
  const { renderToReadableStream } = await import("react-dom/server");
  const stream = await renderToReadableStream(node);
  await stream.allReady;
  return new Response(stream).text();
}

describe("the hero pair once captured (RD-D-92)", () => {
  it("preloads the phone capture below md and the desktop capture from md, per scheme, at high priority", async () => {
    const { ScreenshotPair } =
      await import("@/components/marketing/screenshot-frame");
    const html = await render(
      <ScreenshotPair desktop="today" phone="today" from="md" priority />,
    );
    const preloads = [...html.matchAll(/<link [^>]*rel="preload"[^>]*>/g)].map(
      (m) => m[0],
    );
    const expected = [
      [
        "today-light-phone",
        "(max-width: 767px) and (prefers-color-scheme: light)",
      ],
      [
        "today-dark-phone",
        "(max-width: 767px) and (prefers-color-scheme: dark)",
      ],
      [
        "today-light-desktop",
        "(min-width: 768px) and (prefers-color-scheme: light)",
      ],
      [
        "today-dark-desktop",
        "(min-width: 768px) and (prefers-color-scheme: dark)",
      ],
    ];
    expect(preloads).toHaveLength(expected.length);
    for (const [file, media] of expected) {
      const link = preloads.find((l) => l.includes(`${file}.webp`));
      expect(link).toBeDefined();
      expect(link).toContain(`media="${media}"`);
      expect(link).toMatch(/fetchPriority="high"|fetchpriority="high"/i);
      expect(link).toContain('as="image"');
    }
  });

  it("never loads an image eagerly; the two visible-first frames ask for high priority", async () => {
    const { ScreenshotPair } =
      await import("@/components/marketing/screenshot-frame");
    const html = await render(
      <ScreenshotPair desktop="today" phone="today" from="md" priority />,
    );
    const imgs = html.match(/<img [^>]*>/g) ?? [];
    // The phone alone (below md), the desktop and the overlapping phone (md+).
    expect(imgs).toHaveLength(3);
    for (const img of imgs) expect(img).toContain('loading="lazy"');
    expect(imgs.filter((i) => /fetchPriority="high"/i.test(i))).toHaveLength(2);
    // The overlapping phone describes itself (design §12).
    expect(html).toContain("The same screen at phone width.");
  });

  it("a pair without priority preloads nothing", async () => {
    const { ScreenshotPair } =
      await import("@/components/marketing/screenshot-frame");
    const html = await render(
      <ScreenshotPair desktop="today" phone="today" from="lg" />,
    );
    expect(html).not.toContain('rel="preload"');
    expect(html).not.toMatch(/fetchPriority="high"/i);
  });
});

describe("no pending frames (RD-D-96, RD-D-101)", () => {
  it("a form without a capture draws nothing: no pending frame, no words", async () => {
    const { ScreenshotFrame } =
      await import("@/components/marketing/screenshot-frame");
    // The spotlight shot has a phone capture only.
    const html = await render(
      <ScreenshotFrame shot="spotlight" form="desktop" />,
    );
    expect(html).toBe("");
  });

  it("the pending words are gone from the frame component", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const source = fs.readFileSync(
      path.resolve(
        __dirname,
        "..",
        "..",
        "src",
        "components",
        "marketing",
        "screenshot-frame.tsx",
      ),
      "utf8",
    );
    expect(source).not.toContain("Screenshot coming");
    expect(source).not.toContain("Screenshot not yet captured");
    expect(source).not.toContain("before launch");
  });
});
