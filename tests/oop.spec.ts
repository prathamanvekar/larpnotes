import {readFileSync} from 'node:fs';
import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {oopScene,oopTitles} from '../src/lib/oop-scenes';

test('all OOP coverage checkpoints have individual explanations in both independent editions',()=>{
 const manifest=JSON.parse(readFileSync('docs/OOP-SYLLABUS.json','utf8')) as Record<string,string[]>;
 expect(Object.keys(manifest)).toHaveLength(8);
 for(const [file,headings] of Object.entries(manifest))for(const folder of ['src/content/oop','knowledge/object-oriented-programming']) {
  const markdown=readFileSync(`${folder}/${file}.md`,'utf8');
  for(const heading of headings) {
   const lines=markdown.split(/\r?\n/),i=lines.findIndex(l=>l.replace(/^#+ /,'')===heading);
   expect(i,`${folder}: ${heading}`).toBeGreaterThan(-1);
   expect(lines.slice(i+1).join('\n').split(/\n##/)[0]).toMatch(/[a-zA-Z]{10}/);
  }
  expect(markdown).not.toContain(String.fromCharCode(8212));
  expect([...markdown.matchAll(/```([^\r\n]+)\r?\n/g)].map(m=>m[1])).not.toContain('java');
  if(folder.startsWith('knowledge'))expect(markdown).not.toContain('<!-- diagram:');
 }
});

test('OOP scenes preserve ownership, slicing, lifetime and dispatch distinctions',()=>{
 expect(Object.keys(oopTitles)).toHaveLength(12);
 for(const kind of Object.keys(oopTitles))for(const time of [0,2.5,5,7.5])expect(oopScene(kind,time).body).not.toMatch(/NaN|undefined/);
 expect(oopScene('oop-diamond',0,'Non-virtual').body.match(/Person: id/g)).toHaveLength(2);
 expect(oopScene('oop-diamond',0,'Virtual').body.match(/Person: id/g)).toHaveLength(1);
 expect(oopScene('oop-ownership',7.5).caption).toContain('last strong owner');
 expect(oopScene('oop-slicing',0).caption).toContain('only the base part');
 expect(oopScene('oop-slicing',3).caption).toContain('original Alert');
 expect(oopScene('oop-dispatch',6).caption).toContain('card implementation');
 expect(oopScene('oop-hierarchies',0,'',true).width).toBe(360);
 expect(oopScene('oop-uml',0,'',true).width).toBe(360);
});

test('home opens the complete OOP module; index, anchors, search and code highlighting work',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');
 await page.getByRole('link',{name:'Open OOPs notes',exact:true}).click();
 await expect(page).toHaveURL(/\/object-oriented-programming\/$/);
 await expect(page).toHaveTitle('Object-Oriented Programming - larpnotes');
 await expect(page.locator('[data-chapter]')).toHaveCount(8);
 await expect(page.locator('.motion-figure')).toHaveCount(12);
 await expect(page.locator('[data-static-figure]')).toHaveCount(5);
 const broken=await page.locator('main a[href^="#"],.contents a[href^="#"]').evaluateAll(links=>links.map(a=>a.getAttribute('href')!).filter(h=>!document.getElementById(h.slice(1))));
 expect(broken).toEqual([]);
 const duplicates=await page.locator('[id]').evaluateAll(nodes=>nodes.map(n=>n.id).filter((id,i,ids)=>ids.indexOf(id)!==i));expect(duplicates).toEqual([]);
 await expect(page.locator('pre.astro-code')).toHaveCount(38);
 await page.getByRole('button',{name:'Search notes'}).click();
 await page.getByRole('searchbox').fill('slicing');
 await expect(page.locator('[data-search-results] a').first()).toBeVisible();
 await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Search notes'}).click();
  await page.getByRole('searchbox').fill('SOLID');
  await expect(page.locator('[data-search-results] a[href="#oop-design"]')).toContainText('SOLID design principles');
  await page.locator('[data-search-results] a[href="#oop-design"]').click();
  await expect(page).toHaveURL(/#oop-design$/);
 expect(errors).toEqual([]);
});

test('OOP diamond selection and visible playback work without repeated step controls',async({page})=>{
 await page.goto('/object-oriented-programming/');
 const root=page.locator('[data-motion="oop-diamond"]');
 await root.scrollIntoViewIfNeeded();
 await expect(root.locator('svg')).toContainText('Person: id 1');
 await root.locator('select').selectOption('Virtual');
 await expect(root.locator('svg')).toContainText('Person: id 42');
 await expect(root.locator('svg')).not.toContainText('Person: id 2');
 await root.getByRole('button',{name:/^Reset/}).click();
 await expect.poll(async()=>Number(await root.getAttribute('data-time'))).toBeGreaterThan(.2);
 await root.getByRole('button',{name:/^Reset/}).click();
 expect(Number(await root.getAttribute('data-time'))).toBeLessThan(.2);
 await expect(page.locator('[data-next],[data-step]')).toHaveCount(0);
});

test('OOP supports narrow screens, both themes and accessible controls',async({page})=>{
 await page.goto('/object-oriented-programming/');
 for(const theme of ['light','dark']) {
  await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  for(const width of [1440,390,320]) {
  await page.setViewportSize({width,height:900});
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   if(width<600)await expect(page.locator('[data-static-figure="oop-uml"] .oop-narrow')).toBeVisible();
  }
  const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(result.violations.map(v=>`${v.id}: ${v.nodes.map(n=>n.target.join(' ')).join(',')}`)).toEqual([]);
 }
});

test('OOP remains independently readable and navigable without JavaScript',async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false});const page=await context.newPage();
 await page.goto('/object-oriented-programming/');
 await expect(page.locator('[data-chapter]')).toHaveCount(8);
 await expect(page.locator('figure.motion-figure')).toHaveCount(12);
 await expect(page.locator('[data-reset]').first()).not.toBeVisible();
 await page.locator('h2#oop-polymorphism a').click();
 await expect(page).toHaveURL(/#oop-polymorphism$/);
 await context.close();
});
