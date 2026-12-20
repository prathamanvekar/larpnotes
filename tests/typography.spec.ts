import { test, expect } from "@playwright/test";

test("definitions remain paragraphs and typography follows one role-based hierarchy", async ({
  page,
}) => {
  await page.goto("/operating-systems/");
  await expect(
    page.getByRole("heading", {
      name: "Demand paging and page faults",
      exact: true,
    }),
  ).toHaveCount(1);
  await expect(
    page
      .locator(".toc-subheadings a")
      .filter({ hasText: "A page fault is a CPU exception" }),
  ).toHaveCount(0);
  const definition = page
    .locator("[data-chapter=virtual-memory] .prose > p")
    .filter({ hasText: /^A page fault is a CPU exception/ });
  await expect(definition).toHaveCount(1);
  const titles = await page.locator(".prose h3").allTextContents();
  expect(titles.every((title) => title.length <= 100)).toBe(true);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    const sizes = await page.evaluate(() => {
      const collect = (selector: string) => [
        ...new Set(
          [...document.querySelectorAll(selector)].map((el) =>
            parseFloat(getComputedStyle(el).fontSize),
          ),
        ),
      ];
      return {
        page: collect("main > h1.page-title"),
        chapter: collect(".chapter > h2"),
        section: collect(".prose h3"),
        subsection: collect(".prose h4"),
        body: collect(
          ".prose > p:not(.source-links), .prose details > p",
        ),
        references: collect(".prose .source-links"),
      };
    });
    expect(sizes.page).toHaveLength(1);
    expect(sizes.chapter).toHaveLength(1);
    expect(sizes.section).toHaveLength(1);
    expect(sizes.subsection).toHaveLength(1);
    expect(sizes.body).toEqual([17]);
    expect(sizes.page[0]).toBeGreaterThan(sizes.chapter[0]);
    expect(sizes.chapter[0]).toBeGreaterThan(sizes.section[0]);
    expect(sizes.section[0]).toBeGreaterThan(sizes.subsection[0]);
    expect(sizes.subsection[0]).toBeGreaterThan(sizes.body[0]);
    expect(sizes.references).toEqual([12.75]);
  }
});
