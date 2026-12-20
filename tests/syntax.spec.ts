import {test,expect} from '@playwright/test';
import {codeToTokens} from 'shiki';
import {syntaxThemes,syntaxPalettes} from '../src/themes/syntax.mjs';

const luminance=(hex:string)=>{
 const c=hex.replace('#','').match(/../g)!.map(n=>parseInt(n,16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
 return c[0]*.2126+c[1]*.7152+c[2]*.0722;
};
const contrast=(a:string,b:string)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};

test('language grammars share cool syntax roles with readable light and dark contrast',async()=>{
 const examples={
  cpp:'#include <iostream>\n// comment\nclass Record { public: int count = 3; void run() { std::cout << "ok"; } };',
  c:'/* comment */\nint main(void) { return 0; }',
  python:'# comment\ndef run(value=1):\n    return "ready"',
  go:'package main\nfunc main() { ok := true; println("ready", ok) }',
  javascript:'// comment\nconst run = (n = 1) => "ready";',
  typescript:'interface Item { name: string }\nconst n: number = 1;',
  java:'class Item { public int size() { return 1; } }',
  rust:'fn main() { let value = Some("ready"); }',
  bash:'#!/bin/bash\necho "ready"', json:'{"ready":true,"count":3}',
  html:'<div class="ready">Hello</div>', css:'.ready { color: blue; padding: 2px; }',
  http:'GET / HTTP/1.1\nHost: example.com', sql:'SELECT name FROM users WHERE id = 1;',
 };
 for(const lang of Object.keys(examples) as (keyof typeof examples)[]) {
  const code=examples[lang];
  const result=await codeToTokens(code,{lang,themes:syntaxThemes});
  for(const token of result.tokens.flat())for(const mode of ['light','dark'] as const) {
   const color=String(token.htmlStyle![mode==='light'?'color':'--shiki-dark']).toLowerCase();
   expect(Object.values(syntaxPalettes[mode]).map(c=>c.toLowerCase()),`${lang}: ${mode} token ${token.content}`).toContain(color);
   expect(contrast(color,syntaxPalettes[mode].background),`${lang}: ${mode} ${color}`).toBeGreaterThanOrEqual(4.5);
  }
 }
});

test('all rendered code blocks use the palette against the actual surfaces in both themes',async({page})=>{
 for(const route of ['operating-systems','computer-networks','object-oriented-programming','database-management-systems']) {
  await page.goto(`/${route}/`);
  for(const mode of ['light','dark'] as const) {
   await page.evaluate(t=>document.documentElement.dataset.theme=t,mode);
   const colors=await page.locator('pre.astro-code span[style]').evaluateAll(nodes=>[...new Set(nodes.filter(n=>n.textContent?.trim()).map(n=>getComputedStyle(n).color))]);
   const allowed=Object.values(syntaxPalettes[mode]).map(hex=>`rgb(${hex.slice(1).match(/../g)!.map(v=>parseInt(v,16)).join(', ')})`);
   expect(colors.length).toBeGreaterThan(2);
   for(const color of colors)expect(allowed).toContain(color);
   await expect(page.locator('pre.astro-code').first()).toHaveCSS('background-color',mode==='light'?'rgb(245, 245, 245)':'rgb(43, 43, 43)');
  }
 }
});
