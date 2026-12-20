import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";

test("home has five notes destinations and shares the selected theme with the notes", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveTitle("larpnotes");
  await expect(page.locator("main a")).toHaveCount(5);
  await expect(page.locator(".home-destination")).toHaveCount(6);
  const destination = page.getByRole("link", {
    name: "Open Operating Systems notes",
  });
  await expect(destination).toHaveAttribute("href", "/operating-systems/");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await destination.click();
  await expect(page).toHaveURL(/\/operating-systems\/$/);
  await expect(page.locator("[data-chapter]")).toHaveCount(10);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("link", { name: "larpnotes.", exact: true }).click();
  await expect(page).toHaveURL(/4322\/$/);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("legacy root heading links continue to open their notes section", async ({
  page,
}) => {
  await page.goto("/#memory");
  await expect(page).toHaveURL(/\/operating-systems\/#memory$/);
  await expect(page.locator("h2#memory")).toBeVisible();
});

test("home link works without JavaScript and keyboard navigation activates it", async ({
  browser,
  page,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const fallback = await context.newPage();
  await fallback.goto("/");
  await fallback
    .getByRole("link", { name: "Open Operating Systems notes" })
    .click();
  await expect(fallback.locator("[data-chapter]")).toHaveCount(10);
  await context.close();
  await page.goto("/");
  const destination = page.getByRole("link", {
    name: "Open Operating Systems notes",
  });
  await destination.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/operating-systems\/$/);
  await page.goto("/");
  await expect(page.locator(".skip-link")).toHaveCount(0);
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Switch to dark theme" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Open DSA notes" }),
  ).toBeFocused();
});

test("home fits desktop, mobile and narrow screens in both themes with no accessibility violations", async ({
  page,
}) => {
  await mkdir(".impeccable/review", { recursive: true });
  for (const theme of ["light", "dark"])
    for (const [width, height] of [
      [1440, 1000],
      [390, 844],
      [320, 740],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await page.waitForFunction(
        () => !document.documentElement.classList.contains("home-intro"),
      );
      await page.evaluate((t) => {
        document.documentElement.dataset.theme = t;
      }, theme);
      await page.evaluate(() => document.fonts.ready);
      const geometry = await page.evaluate(() => ({
        width: document.documentElement.scrollWidth,
        height: document.documentElement.scrollHeight,
        viewportWidth: innerWidth,
        viewportHeight: innerHeight,
      }));
      expect(geometry.width).toBeLessThanOrEqual(geometry.viewportWidth);
      expect(geometry.height).toBeLessThanOrEqual(geometry.viewportHeight);
      await page.screenshot({
        path: `.impeccable/review/home-${theme}-${width}.png`,
      });
      const report = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(
        report.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => n.target),
        })),
      ).toEqual([]);
    }
});

test("motion changes transforms without moving the hit target and reverses naturally", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.waitForFunction(
    () => !document.documentElement.classList.contains("home-intro"),
  );
  const destination = page.locator('[data-subject="operating-systems"]'),
    arrow = destination.locator(".destination-arrow");
  const box = await destination.boundingBox();
  await destination.hover();
  await expect
    .poll(() => arrow.evaluate((el) => getComputedStyle(el).transform))
    .not.toBe("none");
  expect(await destination.boundingBox()).toEqual(box);
  const transition = await arrow.evaluate(
    (el) => getComputedStyle(el).transitionProperty,
  );
  expect(transition).toBe("transform");
  await page.mouse.move(0, 0);
  await expect
    .poll(() => arrow.evaluate((el) => getComputedStyle(el).transform))
    .toBe("none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await destination.hover();
  expect(await arrow.evaluate((el) => getComputedStyle(el).transform)).toBe(
    "none",
  );
  expect(
    await arrow.evaluate((el) => getComputedStyle(el).transitionDuration),
  ).toBe("0s");
});

test("home is immediately visible on load and reload", async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  for (let i=0;i<2;i++) {
    if(i) await page.reload(); else await page.goto('/');
    await expect(page.locator('html')).not.toHaveClass(/home-intro/);
    for (const item of await page.locator('.home-subjects > li').all()) await expect(item).toHaveCSS('opacity','1');
  }
});

test("home navigation and browser history use native destinations", async ({page}) => {
  await page.goto('/');
  await page.getByRole('link',{name:'Open Operating Systems notes'}).click();
  await expect(page).toHaveURL(/operating-systems\/$/);
  await expect(page.locator('[data-chapter=fundamentals]')).toHaveCSS('opacity','1');
  await page.goBack();
  await expect(page).toHaveURL(/4322\/$/);
  await expect(page.locator('html')).not.toHaveClass(/home-intro|os-entering|os-from-home/);
});
