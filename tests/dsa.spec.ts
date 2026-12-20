import{test,expect}from'@playwright/test';
import{readFileSync}from'node:fs';
import AxeBuilder from'@axe-core/playwright';
import{dsaFrame,type Scenario}from'../src/lib/dsa-visuals';
import traces from'../src/data/dsa-traces.json' with {type:'json'};
test('segment root and trie terminal markers reflect recorded storage',()=>{
 const groups=traces as unknown as Record<string,Scenario[]>;
 const segment=groups['segment-tree'][0],frame=segment.frames.find(f=>f.vars.tree?.[1]===10)!;
 expect(dsaFrame(segment,frame)).toMatch(/<text y="5" text-anchor="middle">10<\/text>/);
 const trie=groups.trie[0],created=trie.frames.find(f=>f.vars.root?.c?.a?.t&&!f.vars.root.c.a.t.$terminal)!,marked=trie.frames.find(f=>f.vars.root?.c?.a?.t?.$terminal)!;
 expect(dsaFrame(trie,created)).not.toContain('cat · word');expect(dsaFrame(trie,marked)).toContain('cat · word');
});
test('all DSA scenes render every recorded algorithm state without losing values',()=>{
 const groups=traces as unknown as Record<string,Scenario[]>;expect(Object.keys(groups)).toHaveLength(31);
 for(const scenarios of Object.values(groups))for(const s of scenarios){expect(s.frames.length).toBeGreaterThan(1);for(const f of s.frames){const html=dsaFrame(s,f);expect(html).not.toContain('NaN');expect(html).not.toContain('undefined');}}
 const registry=JSON.parse(readFileSync('src/data/dsa-practice.json','utf8'));expect(Object.keys(registry)).toHaveLength(25);for(const arr of Object.values(registry)as any[][]){expect(arr.length).toBeGreaterThanOrEqual(3);for(const p of arr){expect(p.url).toMatch(/^https:\/\/leetcode.com\/problems\/[a-z0-9-]+\/$/);expect(['Easy','Medium','Hard']).toContain(p.difficulty);}}
});
test('DSA home link, all chapters, unique anchors, search and practice destinations work',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/');await page.getByRole('link',{name:'Open DSA notes'}).click();await expect(page.locator('[data-chapter]')).toHaveCount(27);await expect(page.locator('[data-dsa]')).toHaveCount(31);
 const duplicates=await page.locator('main h2[id],main h3[id]').evaluateAll(nodes=>nodes.map(n=>n.id).filter((id,i,all)=>all.indexOf(id)!==i));expect(duplicates).toEqual([]);
 await page.getByRole('button',{name:'Search notes'}).click();await page.getByRole('searchbox').fill('Kruskal');await expect(page.locator('[data-search-results] a').first()).toBeVisible();await page.keyboard.press('Escape');
 await expect(page.getByRole('link',{name:'Range Sum Query - Mutable',exact:true})).toHaveAttribute('href','https://leetcode.com/problems/range-sum-query-mutable/');expect(errors).toEqual([]);
});
test('DSA scenarios, replay, speed and reduced-motion controls work',async({page})=>{
 await page.goto('/data-structures-and-algorithms/');const f=page.locator('[data-dsa=sorting]');await f.scrollIntoViewIfNeeded();await f.getByRole('button',{name:/^Reset/}).click();await f.locator('[data-speed]').selectOption('400');await expect.poll(async()=>Number(await f.getAttribute('data-step'))).toBeGreaterThan(0);await f.locator('[data-scenario]').selectOption('3');await expect(f.locator('[data-dsa-title]')).toContainText('Merge');await f.locator('[data-reset]').click();await expect(f).toHaveAttribute('data-step','0');
});
test('DSA is readable without scripts',async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false}),page=await context.newPage();await page.goto('/data-structures-and-algorithms/');await expect(page.locator('[data-chapter]')).toHaveCount(27);await expect(page.locator('.dsa-canvas')).toHaveCount(31);await expect(page.locator('.dsa-figure details')).toHaveCount(0);await context.close();
});
test('DSA fits narrow screens and passes automated accessibility in both themes',async({page})=>{
 test.setTimeout(60000);await page.goto('/data-structures-and-algorithms/');for(const mode of ['light','dark']){await page.evaluate(t=>document.documentElement.dataset.theme=t,mode);for(const width of [1440,390,320]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(result.violations).toEqual([]);}
});
