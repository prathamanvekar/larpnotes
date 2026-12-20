import { test, expect } from "@playwright/test";

test("six subject rows retain five live destinations and a System Design placeholder", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('.home-destination')).toHaveCount(6);
  const subjects = page.locator("a.home-destination");
  await expect(subjects).toHaveCount(5);
  const styles = await subjects.evaluateAll((entries) =>
    entries.map((el) => {
      const style = getComputedStyle(el),
        arrow = getComputedStyle(el.querySelector(".destination-arrow")!);
      return {
        font: style.fontFamily,
        size: style.fontSize,
        weight: style.fontWeight,
        lineHeight: style.lineHeight,
        color: style.color,
        background: style.backgroundColor,
        border: style.borderWidth,
        transition: arrow.transition,
      };
    }),
  );
  for (const style of styles) expect(style).toEqual(styles[0]);
  await expect(page.getByRole('link',{name:'Open DBMS notes'})).toHaveAttribute('href','/database-management-systems/');
  await expect(page.locator('main a')).toHaveCount(5);
  const placeholder=page.locator('.home-destination[data-unavailable]');
  await expect(placeholder).toContainText('System Design');
  await expect(placeholder.getByText('Coming soon')).toBeVisible();
  await expect(placeholder).not.toHaveAttribute('href');
  await expect(placeholder.locator('svg')).toHaveCount(0);

});

test("subject layout grows naturally when additional entries are introduced", async ({
  page,
}) => {
  await page.goto("/");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    const list = document.querySelector(".home-subjects")!,
      template = list.lastElementChild!;
    for (let i = 0; i < 6; i++) list.append(template.cloneNode(true));
  });
  const geometry = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    viewport: innerWidth,
    height: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  }));
  expect(geometry.width).toBeLessThanOrEqual(geometry.viewport);
  expect(geometry.height).toBeGreaterThan(geometry.viewportHeight);
});
