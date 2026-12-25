import { expect, test } from "@playwright/test";

/**
 * The Layered component gallery (Overload 2.0 A1) at every baseline width,
 * in the project's appearance (System follows the emulated color scheme).
 */
test("design-system gallery", async ({ page }) => {
  await page.goto("/design-system");
  await page.evaluate(() => document.fonts.ready);
  await expect(
    page.getByText("GainPeak design system · gallery"),
  ).toBeVisible();
  await expect(page).toHaveScreenshot("gallery.png", { fullPage: true });
});

test("the gallery's appearance follows the device (System)", async ({
  page,
}, info) => {
  await page.goto("/design-system");
  const bg = await page.evaluate(
    () => getComputedStyle(document.body).backgroundColor,
  );
  const dark = info.project.name.endsWith("dark");
  expect(bg).toBe(dark ? "rgb(16, 17, 20)" : "rgb(245, 245, 245)");
});
