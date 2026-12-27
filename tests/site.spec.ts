import { test, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";

test("notes route delivers the complete module, valid local anchors and no runtime errors", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const failed: string[] = [];
  page.on("requestfailed", (r) => failed.push(r.url()));
  await page.goto("/operating-systems/");
  await expect(page).toHaveTitle("Operating Systems - larpnotes");
  await expect(page.locator(".skip-link")).toHaveCount(0);
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "larpnotes.", exact: true }),
  ).toBeFocused();
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Operating Systems",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator("[data-chapter]")).toHaveCount(10);
  await expect(page.locator(".diagram")).toHaveCount(27);
  await expect(
    page
      .locator(".prose details > summary")
      .filter({ hasText: /^Check your understanding/ }),
  ).toHaveCount(10);
  await expect(page.locator(".header-context")).toHaveCount(0);
  await expect(
    page.getByRole("heading", {
      name: "Seven-state process model",
      exact: true,
    }),
  ).toHaveCount(1);
  await expect(page.locator('[data-motion="process-seven"] .v-node')).toHaveCount(7);
  const anchors = await page
    .locator('a[href^="#"]')
    .evaluateAll((links) =>
      links
        .map((a) => a.getAttribute("href")!)
        .filter(
          (h) => !document.getElementById(decodeURIComponent(h.slice(1))),
        ),
    );
  expect(anchors).toEqual([]);
  const duplicateIds = await page
    .locator("[id]")
    .evaluateAll((nodes) =>
      nodes.map((n) => n.id).filter((id, i, ids) => ids.indexOf(id) !== i),
    );
  expect(duplicateIds).toEqual([]);
  expect(errors).toEqual([]);
  expect(failed).toEqual([]);
});

test("process models show the lifecycle without per-transition controls", async ({page}) => {
  await page.goto('/operating-systems/');
  for(const kind of ['process','process-seven']) {
    const lab=page.locator(`[data-motion="${kind}"]`);
    await expect(lab.locator('[data-reset]')).toHaveAccessibleName(/^Reset/);
    await expect(lab.locator('svg')).toContainText('Terminated');
    await expect(lab.locator('[data-action]')).toHaveCount(0);
  }
});

test("all scheduling views and protected/unprotected counter runs work", async ({
  page,
}) => {
  await page.goto("/operating-systems/");
  const schedule = page.locator("[data-lab=scheduling]");
  await schedule.getByLabel("CPU scheduling policy").selectOption("SRTF");
  await expect(schedule.locator(".time-block")).toHaveCount(5);
  await expect(schedule.locator("[data-metrics]")).toContainText("1.67");
  await schedule.getByLabel("CPU scheduling policy").selectOption("RR");
  await expect(schedule.locator(".time-block")).toHaveCount(6);
  const race = page.locator('[data-motion="race"]');
  await race.getByLabel('Race condition and mutual exclusion mode').selectOption('Mutex');
  await expect(race.locator('[data-motion-caption]')).toContainText('final value is 2');

});

test("replacement policy and capacity changes reset the demonstration", async ({page}) => {
  await page.goto('/operating-systems/');
  const lab=page.locator('[data-motion="replacement"]');
  await lab.getByLabel('Number of page frames').selectOption('4');
  for(const policy of ['FIFO','LRU','Optimal','Clock']) {
    await lab.getByLabel('Page replacement policy').selectOption(policy);
    await expect(lab.locator('svg')).toContainText('Frame 3');
    await expect(lab).toHaveAttribute('data-time','0.0');
  }
});

test("translation validates input and deadlock comparison changes its graph", async ({
  page,
}) => {
  await page.goto("/operating-systems/");
  const translation = page.locator("[data-lab=translation]");
  await translation.getByLabel("Virtual address (hex)").fill("FFFF");
  await translation.getByLabel("Mapped physical frame").fill("255");
  await expect(translation.locator("[data-physical]")).toHaveText("0xFFFFF");
  await translation.getByLabel("Virtual address (hex)").fill("invalid");
  await expect(translation.locator("[data-physical]")).toHaveText("-");
  await expect(translation.getByLabel("Virtual address (hex)")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  const deadlock = page.locator("[data-lab=deadlock]");
  await deadlock.getByRole("button").click();
  await expect(deadlock.getByRole("button")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(deadlock.locator("[data-status]")).toContainText(
    "Circular wait is prevented",
  );
});

test("search finds body concepts, handles empty results, and moves to the selected heading", async ({
  page,
}) => {
  await page.goto("/operating-systems/");
  await page.getByRole("button", { name: "Search notes" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("searchbox").fill("copy-on-write");
  await expect(page.locator("[data-search-results] li")).not.toHaveCount(0);
  await page.locator("[data-search-results] a").first().click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(page).toHaveURL(/#/);
  await page.getByRole("button", { name: "Search notes" }).click();
  await page.getByRole("searchbox").fill("no-such-concept-xyz");
  await expect(page.locator("[data-search-status]")).toContainText(
    "No matching concepts",
  );
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
});

test("Ctrl+F opens custom search, ignores modified combos, and yields on second press", async ({
  page,
}) => {
  await page.goto("/operating-systems/");
  await expect(page.getByRole("dialog")).not.toBeVisible();

  // Ctrl+Shift+F and Ctrl+Alt+F (AltGr) are not hijacked.
  for (const init of [
    { key: "F", ctrlKey: true, shiftKey: true },
    { key: "f", ctrlKey: true, altKey: true },
  ]) {
    const prevented = await page.evaluate((opts) => {
      const ev = new KeyboardEvent("keydown", { ...opts, cancelable: true, bubbles: true });
      window.dispatchEvent(ev);
      return ev.defaultPrevented;
    }, init);
    expect(prevented).toBe(false);
    await expect(page.getByRole("dialog")).not.toBeVisible();
  }

  // First Ctrl+F prevents native find and opens our search dialog with focus.
  const firstPrevented = await page.evaluate(() => {
    const ev = new KeyboardEvent("keydown", { key: "f", ctrlKey: true, cancelable: true, bubbles: true });
    window.dispatchEvent(ev);
    return ev.defaultPrevented;
  });
  expect(firstPrevented).toBe(true);
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("searchbox")).toBeFocused();

  // Pressing Ctrl+F again while the input is focused closes custom search and lets native find run.
  const secondPrevented = await page.evaluate(() => {
    const ev = new KeyboardEvent("keydown", { key: "f", ctrlKey: true, cancelable: true, bubbles: true });
    window.dispatchEvent(ev);
    return ev.defaultPrevented;
  });
  expect(secondPrevented).toBe(false);
  await expect(page.getByRole("dialog")).not.toBeVisible();
});

test("Focus exit keeps the sidebar clear of the moving notes", async ({page}) => {
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.setViewportSize({width:1440,height:850});
  await page.goto("/operating-systems/");
  await page.locator(".focus-entry").click();
  await page.locator("#notes").evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
  const gaps = await page.evaluate(() => {
    const notes = document.querySelector<HTMLElement>("#notes")!;
    const rail = document.querySelector<HTMLElement>(".contents-rail")!;
    document.querySelector<HTMLButtonElement>(".focus-exit")!.click();
    const animations = [...notes.getAnimations(), ...rail.getAnimations()];
    const gaps: number[] = [];
    for (let t = 0; t <= 320; t += 8) {
      for (const motion of animations) {
        motion.pause();
        motion.currentTime = t;
      }
      const style = getComputedStyle(rail);
      if (style.visibility === "visible" && Number(style.opacity) > 0)
        gaps.push(rail.getBoundingClientRect().left - notes.getBoundingClientRect().right);
    }
    animations.forEach(a => a.finish());
    return gaps;
  });
  for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(15);
  await expect(page.locator(".contents-rail")).toBeVisible();
  await expect(page.locator(".contents-rail")).toHaveCSS("opacity", "1");
});

test("edge hover scrolls independently and long jumps resume without flashing the top", async ({page}) => {
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.setViewportSize({width: 1366, height: 720});
  await page.addInitScript(() => {
    const recordFirstFrame = () => {
      if (!document.querySelector("#notes") || getComputedStyle(document.body).opacity === "0") {
        requestAnimationFrame(recordFirstFrame);
        return;
      }
      document.documentElement.dataset.initialY = String(scrollY);
    };
    requestAnimationFrame(recordFirstFrame);
  });
  const url = "/data-structures-and-algorithms/";
  await page.goto(url);
  const index = page.locator(".contents-rail");
  const label = index.locator(".index-label").first();
  await expect(label).toHaveCSS("opacity", "0");
  await page.mouse.move(1350, 320);
  await expect(label).toHaveCSS("opacity", "1");
  await page.mouse.wheel(0, 1800);
  await expect.poll(() => index.locator(".contents").evaluate(el => el.scrollTop)).toBeGreaterThan(100);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  const link = index.locator(".toc-chapter > a").last();
  const target = page.locator((await link.getAttribute("href"))!);
  await link.click();
  expect(Math.abs((await target.boundingBox())!.y - 110)).toBeLessThan(12);
  await expect(label).toHaveCSS("opacity","0");
  await page.goto("/");
  await page.goto(url);
  await expect(page.locator(".resume-toast")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-initial-y", /^[1-9]\d+/);
  expect(Math.abs((await target.boundingBox())!.y - 110)).toBeLessThan(2);
});

test("the index stays at the right edge and gives way to inline contents on tablets", async ({page}) => {
  await page.goto("/operating-systems/");
  const rail = page.locator(".contents-rail");
  const inline = page.locator(".mobile-toc");
  for (const width of [1920, 1440, 1200, 920, 919, 820, 390]) {
    await page.setViewportSize({width, height: 800});
    const notes = (await page.locator("#notes").boundingBox())!;
    // Measure the available page area excluding the browser's reserved scrollbar gutter.
    const viewport = await page.evaluate(() => document.body.getBoundingClientRect().width);
    if (width >= 920) {
      await expect(inline).toBeHidden();
      const index = (await rail.boundingBox())!;
      expect(Math.abs(viewport - index.x - index.width)).toBeLessThan(1);
      expect(index.x - notes.x - notes.width).toBeGreaterThanOrEqual(20);
    } else {
      await expect(rail).toBeHidden();
      await expect(inline).toBeVisible();
    }
    expect(Math.abs(notes.x + notes.width / 2 - viewport / 2)).toBeLessThan(1);
    const brand = (await page.locator(".wordmark").boundingBox())!;
    expect(Math.abs(notes.x - brand.x)).toBeLessThan(1);
  }
});

test("line index tracks chapters and eases nearby rows together", async ({page}) => {
  await page.setViewportSize({width: 1024, height: 800});
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/data-structures-and-algorithms/");
  const list = page.locator(".contents-rail .contents");
  const links = list.locator("a");
  await expect(links).toHaveCount(27);
  await page.getByRole("heading", {name:"Binary search on answer", exact:true})
    .evaluate(el => el.scrollIntoView({behavior:"instant"}));
  const current = list.locator("[aria-current] .index-label");
  await expect(current).toHaveText("Searching");
  await page.locator(".rail-toggle").hover();
  await links.nth(3).hover();
  const effect = (i: number) => links.nth(i).evaluate(el =>
    Number(getComputedStyle(el).getPropertyValue("--effect")));
  await expect.poll(() => effect(3)).toBeGreaterThan(.95);
  expect(await effect(4)).toBeGreaterThan(await effect(5));
  await page.mouse.move(200, 200);
  await expect.poll(() => effect(3)).toBe(0);
  await expect(current).toHaveText("Searching");
  expect(await effect(6)).toBe(1);
});

test("edge index opens from the keyboard without shifting the notes", async ({page}) => {
  await page.setViewportSize({width: 960, height: 660});
  await page.goto("/data-structures-and-algorithms/");
  const toggle = page.locator(".rail-toggle");
  const list = page.locator(".contents-rail .contents");
  const chapter = page.locator("[data-chapter]").last();
  const paragraph = chapter.locator(".prose > p").first();
  await page.evaluate(() => document.fonts.ready);
  await toggle.focus();
  await paragraph.evaluate(el => el.scrollIntoView({behavior: "instant"}));
  await expect(list.locator(".active > a")).toContainText("27");
  await expect(list.locator("[aria-current]")).toBeInViewport();
  const before = (await paragraph.boundingBox())!.y;
  const label = list.locator("[aria-current] .index-label");
  await expect(label).toHaveCSS("opacity","0");
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(label).toHaveCSS("opacity","1");
  await expect.poll(async () => Math.abs((await paragraph.boundingBox())!.y - before)).toBeLessThan(2);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(label).toHaveCSS("opacity","0");
  await expect(toggle).toBeFocused();
});

test("active contents follows headings, and theme survives reload", async ({
  page,
}) => {
  await page.goto("/operating-systems/");
  await page.locator(".rail-toggle").hover();
  await page.locator('.contents-rail a[href="#memory"]').click();
  await expect(
    page.locator(".contents-rail [data-toc-group=memory]"),
  ).toHaveClass(/active/);
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Switch to light theme" }).click();
});

test("notes remain complete with JavaScript disabled", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/operating-systems/");
  await expect(page.locator("[data-chapter]")).toHaveCount(10);
  await expect(
    page.getByRole("heading", { name: "Working sets and thrashing" }),
  ).toBeVisible();
  await page.locator('.contents-rail a[href="#deadlocks"]').click();
  await expect(page).toHaveURL(/#deadlocks$/);
  await context.close();
});

test("desktop and mobile reading layouts fit, with screenshots for review", async ({
  page,
}) => {
  await mkdir(".impeccable/review", { recursive: true });
  for (const [name, width, height] of [
    ["desktop", 1440, 1000],
    ["mobile", 390, 844],
    ["narrow", 320, 740],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/operating-systems/");
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `.impeccable/review/${name === "desktop" ? "desktop-top" : name}.png`,
    });
    if (width < 760) {
      await page.locator(".mobile-toc summary").click();
      await page.locator('.mobile-contents a[href="#virtual-memory"]').click();
      await expect(page.locator(".mobile-toc")).not.toHaveAttribute("open");
    }
    for (const id of [
      "processes",
      "scheduling",
      "synchronization",
      "memory",
      "virtual-memory",
      "files",
    ]) {
      await page.locator(`h2#${id}`).scrollIntoViewIfNeeded();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
    if (name !== "narrow") {
      await page.locator("[data-motion=process]").scrollIntoViewIfNeeded();
      await page.screenshot({ path: `.impeccable/review/${name}-process.png` });
      await page.locator("[data-motion=replacement]").scrollIntoViewIfNeeded();
      await page.screenshot({
        path: `.impeccable/review/${name}-replacement.png`,
      });
    }
  }
});

test("light, dark, mobile and open-search states pass automated WCAG checks", async ({
  page,
}) => {
  await page.goto("/operating-systems/");
  for (const theme of ["light", "dark"]) {
    await page.evaluate(
      (t) => (document.documentElement.dataset.theme = t),
      theme,
    );
    const report = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(
      report.violations,
      JSON.stringify(
        report.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => n.target),
        })),
      ),
    ).toEqual([]);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Search notes" }).click();
  await page.getByRole("searchbox").fill("memory");
  const report = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(report.violations).toEqual([]);
});
