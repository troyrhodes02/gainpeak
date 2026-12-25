import { expect, test } from "@playwright/test";

/**
 * Overload 2.0 A5 (spec §10.1, §16 item 2): the public Help & guides at
 * every baseline width and appearance. The pages read the shared catalogue
 * only (the contact card's variant follows the session's presence, signed
 * out here), so they need no seeded data.
 */
const PAGES = [
  ["help-home", "/help", "Help & guides"],
  ["help-topic", "/help/topic/progress", "Progress and deloads"],
  ["help-article", "/help/why-deload", "Why did GainPeak say Deload?"],
] as const;

for (const [name, path, heading] of PAGES) {
  test(`public ${name}`, async ({ page }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    await expect(
      page.getByRole("heading", { level: 1, name: heading }),
    ).toBeVisible();
    // The header's sign-up call to action streams in behind a skeleton and
    // its words follow the deployment's signup mode: wait until every masked
    // placement has resolved to its links, then mask it (RD-D-37), as on the
    // other public pages.
    await page.waitForFunction(() =>
      [...document.querySelectorAll("[data-visual-mask]")].every((el) =>
        el.querySelector("a"),
      ),
    );
    await expect(page).toHaveScreenshot(`${name}.png`, {
      fullPage: true,
      mask: [page.locator("[data-visual-mask]")],
    });
  });
}

/**
 * The redirect is the same at every width and appearance, so one project
 * checks it (the gallery's projects are width × scheme).
 */
const REDIRECT_PROJECT = "1440-light";

test.describe("public help: /support moved to /help (RD-A5-11)", () => {
  test.beforeEach(() => {
    test.skip(
      test.info().project.name !== REDIRECT_PROJECT,
      `The redirect is checked once, in ${REDIRECT_PROJECT}.`,
    );
  });

  test("/support answers 308 with location /help", async ({ request }) => {
    const res = await request.get("/support", { maxRedirects: 0 });
    expect(res.status()).toBe(308);
    expect(res.headers()["location"]).toBe("/help");
  });

  test("a browser on /support lands on /help", async ({ page }) => {
    await page.goto("/support");
    await expect(page).toHaveURL(/\/help$/);
  });
});
