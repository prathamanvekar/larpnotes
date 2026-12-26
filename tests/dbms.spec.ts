import{test,expect}from'@playwright/test';
import{readFileSync}from'node:fs';
import AxeBuilder from '@axe-core/playwright';
import{dbmsFrame}from'../src/lib/dbms-visuals';
test('DBMS topics and complete query results exist in both independent editions',()=>{
 const manifest=JSON.parse(readFileSync('docs/DBMS-SYLLABUS.json','utf8')) as Record<string,string[]>;
 expect(Object.keys(manifest)).toHaveLength(9);
 for(const [file,headings]of Object.entries(manifest))for(const folder of ['src/content/dbms','knowledge/database-management-systems']){
  const text=readFileSync(`${folder}/${file}.md`,'utf8');for(const heading of headings)expect(text).toContain(heading);
  expect(text).not.toMatch(/<!-- (query|sample|setup)/);expect(text).not.toContain(String.fromCharCode(8212));
 }
 expect(dbmsFrame('db-join',2,'left').html).toContain('Cara');
 expect(dbmsFrame('db-join',5,'full').html).toContain('Support');
});
test('DBMS navigation, indexes, search, joins and reduced-motion playback work',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/');await page.getByRole('link',{name:'Open DBMS notes'}).click();
 await expect(page).toHaveURL(/database-management-systems\/$/);await expect(page.locator('[data-chapter]')).toHaveCount(9);await expect(page.locator('[data-db-figure]')).toHaveCount(9);
 const broken=await page.locator('main a[href^="#"],.contents a[href^="#"]').evaluateAll(a=>a.map(n=>n.getAttribute('href')!).filter(h=>!document.getElementById(h.slice(1))));expect(broken).toEqual([]);
 await page.getByRole('button',{name:'Search notes'}).click();await page.getByRole('searchbox').fill('BCNF');await expect(page.locator('[data-search-results] a').first()).toBeVisible();await page.keyboard.press('Escape');
 const root=page.locator('[data-db-figure="db-join"]');await root.scrollIntoViewIfNeeded();await root.locator('select').selectOption('full');await expect(root.locator('[data-db-body]')).toContainText('Support');await root.getByRole('button',{name:/^Reset/}).click();await expect(root).toHaveAttribute('data-step','0');await expect(root.locator('select')).toHaveValue('full');expect(errors).toEqual([]);
});
test('DBMS fits narrow screens, both themes and accessibility checks',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/database-management-systems/');
 expect(await page.locator('[data-db-figure="db-query-order"] .db-canvas').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await page.goto('/database-management-systems/');for(const mode of ['light','dark']){await page.evaluate(t=>document.documentElement.dataset.theme=t,mode);for(const width of [1440,390,320]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);}
});
test('DBMS is readable without JavaScript',async({browser})=>{
 const c=await browser.newContext({javaScriptEnabled:false});const p=await c.newPage();await p.goto('/database-management-systems/');await expect(p.locator('[data-chapter]')).toHaveCount(9);await expect(p.locator('[data-db-figure]')).toHaveCount(9);await expect(p.getByRole('heading',{name:'Third Normal Form (3NF)',exact:true})).toHaveCount(1);await c.close();
});
test('DBMS timelines advance only while visible and reset to the start',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});await page.clock.install();await page.goto('/database-management-systems/');
 const f=page.locator('[data-db-figure="db-anomalies"]');await f.scrollIntoViewIfNeeded();await page.clock.runFor(2300);await expect(f).toHaveAttribute('data-step','1');
 await f.getByRole('button',{name:/^Reset/}).click();await expect(f).toHaveAttribute('data-step','0');
 await f.locator('select').selectOption('dirty');await expect(f.locator('table')).toContainText('ROLLBACK to 100');await expect(f).toHaveAttribute('data-step','0');
 await f.getByRole('button',{name:/^Reset/}).click();await page.clock.runFor(2300);await expect(f).toHaveAttribute('data-step','1');await page.evaluate(()=>scrollTo(0,0));await page.clock.runFor(100);const step=await f.getAttribute('data-step');await page.clock.runFor(5000);await expect(f).toHaveAttribute('data-step',step!);
});
