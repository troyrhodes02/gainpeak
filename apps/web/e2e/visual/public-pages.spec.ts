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
 * PR 2 baselines /pricing and /changelog. The landing (`landing-<project>.png`)
 * is added by PR 3 with the captures, so it is never baselined with pending
 * frames. Baselines are regenerated from the branch's Vercel preview (the A6
 * recipe), never from a local build.
 */
const PAGES = [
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
    await expect(page).toHaveScreenshot(`${name}.png`, {
      fullPage: true,
      mask: [page.locator("[data-visual-mask]")],
      maxDiffPixelRatio: 0.01,
    });
  });
}
