import {test, expect} from '@playwright/test';

test('published pages have previews, canonical URLs and scoped issue links', async ({page,request}) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const urls = Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), m => new URL(m[1]));
  expect(urls).toHaveLength(6);
  for (const url of urls) {
    await page.goto(url.pathname);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',url.href);
    const image = new URL((await page.locator('meta[property="og:image"]').getAttribute('content'))!);
    expect((await request.get(image.pathname)).headers()['content-type']).toContain('image/png');
    if (url.pathname === '/') continue;
    const issue = new URL((await page.locator('.page-footer a[href*="issues/new"]').getAttribute('href'))!);
    expect(issue.searchParams.get('body')).toContain(url.href);
    expect(issue.searchParams.get('title')).toContain(await page.locator('h1').innerText());
  }
});

test('copying a concept link removes tracking parameters and opens the section', async ({page,context}) => {
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto('/operating-systems/?ref=test');
  const heading = page.locator('#problem-1-fcfs');
  await page.locator('.numerical-practice > summary').click();
  await heading.hover();
  await heading.locator('.copy-heading').click();
  await expect(heading.locator('.copied')).toHaveCount(1);
  const url = await page.evaluate(()=>navigator.clipboard.readText());
  expect(url).toBe(new URL('/operating-systems/#problem-1-fcfs',page.url()).href);
  await page.goto('/');
  await page.goto(url);
  await expect(heading).toBeInViewport();
});
