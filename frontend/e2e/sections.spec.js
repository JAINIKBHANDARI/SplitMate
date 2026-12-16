import { test, expect } from "@playwright/test";

test("landing anchors stay below the header on navigation and resize", async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#features");
  await page.getByRole("heading", { name: "Goa weekend" }).waitFor();
  await page.evaluate(() => document.fonts.ready);

  async function aligned(id) {
    await expect
      .poll(() =>
        page.evaluate((id) => {
          const top = document.getElementById(id).getBoundingClientRect().top;
          const header = document.querySelector("header").getBoundingClientRect();
          return Math.abs(top - (id === "home" ? 0 : header.bottom));
        }, id),
      )
      .toBeLessThan(2);
    await expect(page.locator(".section-links [aria-current=location]")).toHaveAttribute(
      "href",
      "#" + id,
    );
  }

  await aligned("features");
  const menu = page.getByRole("button", { name: "Sections", exact: true });
  if (isMobile) {
    await menu.click();
    await page.keyboard.press("Escape");
    await expect(menu).toBeFocused();
  }
  for (const id of ["how-it-works", "dashboard-preview", "contact", "home", "features"]) {
    if (isMobile) await menu.click();
    await page.locator(`.section-links a[href="#${id}"]`).click();
    await aligned(id);
    if (isMobile) await expect(menu).toHaveAttribute("aria-expanded", "false");
    if (id === "dashboard-preview") {
      await expect(page.locator("canvas").first()).toBeVisible();
      const sample = page.locator(".dashboard-sample");
      await expect
        .poll(() => sample.evaluate((el) => el.scrollWidth - el.clientWidth))
        .toBeLessThan(2);
    }
  }
  await page.setViewportSize(isMobile ? { width: 360, height: 780 } : { width: 1518, height: 854 });
  await aligned("features");
  const controls = page.getByRole("group", { name: "Explore features" }).getByRole("button");
  for (const [i, text] of ["Total spent", "Mira receives", "Largest expense"].entries()) {
    await controls.nth(i).click();
    await expect(controls.nth(i)).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#trip-sample")).toContainText(text);
  }
  await expect(page.locator(".sample-meter")).toHaveCount(3);
  await expect(page.locator(".landing-page")).toHaveJSProperty(
    "scrollWidth",
    page.viewportSize().width,
  );
});
