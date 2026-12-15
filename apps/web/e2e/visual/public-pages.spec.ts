import { expect, test } from "@playwright/test";

/**
 * Overload 2.0 D (spec §11.3; RD-D-36, RD-D-37): the public pages at every
 * baseline width and appearance, full page.
 *
 * The parts the server resolves per deployment (the calls to action and the
 * Pro availability line, each marked `data-visual-mask`) are masked, so a
 * baseline does not depend on the deployment's signup mode or billing state;
 * unit tests cover those states.
 *
 * PR 2 baselined /pricing and /changelog. PR 3 adds the landing
 * (`landing-<project>.png`) with its captures, so it is never baselined with
 * pending frames. Every capture on the landing is lazy, so the page is
 * scrolled through first and each visible image is waited for. Baselines are
 * regenerated from the branch's Vercel preview (the A6 recipe), never from a
 * local build.
 */
const PAGES = [
  ["landing", "/", "You logged the reps. Know what to do next."],
  ["pricing", "/pricing", "Free to log. Pro to decide."],
  ["changelog", "/changelog", "Changelog"],
] as const;

for (const [name, path, heading] of PAGES) {
  test(`public ${name}`, async ({ page }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    await expect(
      page.getByRole("heading", { level: 1, name: heading }),
    ).toBeVisible();
    // Lazy images load only near the viewport: scroll through the page, then
    // wait until every image that is drawn has loaded.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 400) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 50));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForFunction(() =>
      [...document.images]
        .filter((img) => img.getBoundingClientRect().width > 0)
        .every((img) => img.complete && img.naturalWidth > 0),
    );
    await expect(page).toHaveScreenshot(`${name}.png`, {
      fullPage: true,
      mask: [page.locator("[data-visual-mask]")],
      maxDiffPixelRatio: 0.01,
    });
  });
}
