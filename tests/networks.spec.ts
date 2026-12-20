import { readFileSync } from "node:fs";
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { ipv4Subnet, transmissionDelay, hammingOriginal, hammingSyndrome, rsaToy } from '../src/lib/networks';

test('IPv4 arithmetic handles normal prefixes, /0, /31 and /32 without signed overflow', () => {
  expect(ipv4Subnet('192.168.10.77',26)).toMatchObject({ network:'192.168.10.64',last:'192.168.10.127',mask:'255.255.255.192',usable:62,firstHost:'192.168.10.65',lastHost:'192.168.10.126' });
  expect(ipv4Subnet('255.255.255.255',0)).toMatchObject({network:'0.0.0.0',last:'255.255.255.255',size:4294967296});
  expect(ipv4Subnet('203.0.113.11',31)).toMatchObject({network:'203.0.113.10',usable:2,firstHost:'203.0.113.10',lastHost:'203.0.113.11'});
  expect(ipv4Subnet('255.255.255.255',32)).toMatchObject({network:'255.255.255.255',last:'255.255.255.255',usable:1});
  for(const address of ['256.1.1.1','1.2.3','1.2.3.4junk','-1.2.3.4','1..2.3']) expect(()=>ipv4Subnet(address,24)).toThrow();
  for(const prefix of [-1,33,25.5,NaN]) expect(()=>ipv4Subnet('1.2.3.4',prefix)).toThrow();
});

test('Hamming syndromes locate single errors; RSA toy round trips all permitted messages',()=>{
  expect(hammingSyndrome(hammingOriginal).position).toBe(0);
  for(let i=0;i<7;i++) {
    const bits=[...hammingOriginal];bits[i]^=1;
    expect(hammingSyndrome(bits).position).toBe(i+1);
  }
  const bits=[...hammingOriginal];bits[5]^=1;
  expect(hammingSyndrome(bits).checks).toEqual([0,1,1]);
  expect(()=>hammingSyndrome([0,1])).toThrow();
  expect(rsaToy(4)).toEqual({ciphertext:31,recovered:4});
  for(let message=0;message<33;message++) expect(rsaToy(message).recovered).toBe(message);
  for(const message of [-1,33,1.5,NaN]) expect(()=>rsaToy(message)).toThrow();
  expect(transmissionDelay(1500,10)).toBe(1.2);
  expect(transmissionDelay(1500,100)).toBe(0.12);
});

test('home opens the complete CN route, search and local chapter links work',async({page})=>{
  const errors:string[]=[]; page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/');
  await page.getByRole('link',{name:'Open Computer Networks notes'}).click();
  await expect(page).toHaveURL(/\/computer-networks\/$/);
  await expect(page).toHaveTitle('Computer Networks - larpnotes');
  await expect(page.locator('[data-chapter]')).toHaveCount(8);
  expect(await page.locator('[data-chapter]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-chapter')))).toEqual([
    'network-fundamentals','physical-layer','data-link','ip-routing','transport','session-layer','presentation-layer','application',
  ]);
  for(const id of ['physical-layer','session-layer','presentation-layer']) {
    await expect(page.locator(`.contents-rail a[href="#${id}"]`)).toHaveCount(1);
    await expect(page.locator(`.mobile-toc a[href="#${id}"]`)).toHaveCount(1);
  }
  await expect(page.locator('.network-figure')).toHaveCount(4);
  const broken=await page.locator('main a[href^="#"], [data-toc]').evaluateAll(links=>links.map(a=>a.getAttribute('href')!).filter(href=>!document.getElementById(href.slice(1))));
  expect(broken).toEqual([]);
  const duplicateIds=await page.locator('[id]').evaluateAll(nodes=>nodes.map(n=>n.id).filter((id,i,ids)=>ids.indexOf(id)!==i));
  expect(duplicateIds).toEqual([]);
  await page.getByRole('button',{name:'Search notes'}).click();
  await page.getByRole('searchbox').fill('cumulative');
  await expect(page.locator('[data-search-results] li').first()).toBeVisible();
  await page.locator('[data-search-results] a').first().click();
  await expect(page.locator('.search-dialog')).not.toBeVisible();
  await page.getByRole('button',{name:'Search notes'}).click();
  await page.getByRole('searchbox').fill('unfindableabc');
  await expect(page.locator('[data-search-status]')).toContainText('subnet or DNS');
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});

test('protocol demonstrations provide compact diagrams without Next buttons',async({page})=>{
  await page.goto('/computer-networks/');
  for(const kind of ['trace:dns','trace:tcp-handshake','stop-wait','go-back-n','selective-repeat','csma-cd','osi']) {
    const figure=page.locator(`[data-motion="${kind}"]`);
    await expect(figure.locator('svg')).toBeVisible();
    await expect(figure.locator('[data-reset]')).toHaveAccessibleName(/^Reset/);
    await expect(figure.locator('[data-next]')).toHaveCount(0);
  }
});

test('subnet calculator validates and handles the /31 and /32 exceptions',async({page})=>{
  await page.goto('/computer-networks/#subnetting');
  const root=page.locator('[data-network-subnet]');
  await root.locator('[data-address]').fill('192.168.10.130');
  await root.getByRole('button',{name:'Calculate subnet'}).click();
  await expect(root.locator('[data-results]')).toContainText('192.168.10.128');
  await root.locator('[data-address]').fill('999.0.0.1');
  await root.getByRole('button',{name:'Calculate subnet'}).click();
  await expect(root.locator('[data-error]')).toContainText('last valid calculation');
  await expect(root.locator('[data-results]')).toContainText('192.168.10.128');
  await root.locator('[data-address]').fill('203.0.113.11');
  for(const prefix of ['31','32']) {
    await root.locator('[data-prefix]').fill(prefix);
    await root.getByRole('button',{name:'Calculate subnet'}).click();
    await expect(root.locator('[data-status]')).toContainText(`/${prefix}`);
    await expect(root.locator('[data-results]')).not.toContainText('Broadcast');
  }
});

test('Hamming, RSA and delay controls explain results and validate input',async({page})=>{
  await page.goto('/computer-networks/');
  const hamming=page.locator('[data-network-hamming]');
  await hamming.getByRole('button',{name:/^Flip bit 6 \(data\)/}).click();
  await expect(hamming.locator('[data-status]')).toContainText('Syndrome 110');
  await expect(hamming.locator('[data-status]')).toContainText('position 6');
  await hamming.getByRole('button',{name:/^Flip bit 1 \(parity\)/}).click();
  await expect(hamming.locator('[data-status]')).toContainText('multiple bits');
  await hamming.getByRole('button',{name:'Reset bits'}).click();
  await expect(hamming.locator('[data-status]')).toContainText('Syndrome 000');
  const rsa=page.locator('[data-network-rsa]');
  await rsa.locator('input').fill('7');
  await rsa.getByRole('button',{name:'Encrypt and decrypt'}).click();
  await expect(rsa.locator('[data-ciphertext]')).toHaveText('13');
  await expect(rsa.locator('[data-recovered]')).toHaveText('7');
  await rsa.locator('input').fill('33');
  await rsa.getByRole('button',{name:'Encrypt and decrypt'}).click();
  await expect(rsa.locator('[data-status]')).toContainText('last valid calculation');
  await expect(rsa.locator('[data-recovered]')).toHaveText('7');
  const delay=page.locator('[data-network-delay]');
  await delay.locator('select').selectOption('100');
  await expect(delay.locator('[data-status]')).toContainText('Transmission: 0.12 ms. Propagation: 20 ms');
});

test('CN remains complete and navigable without JavaScript',async({browser})=>{
  const context=await browser.newContext({javaScriptEnabled:false});
  const page=await context.newPage();
  await page.goto('/computer-networks/');
  await expect(page.locator('[data-chapter]')).toHaveCount(8);
  await expect(page.locator('main')).toContainText('Block transposition cipher');
  await expect(page.locator('[data-network-subnet] [data-results]')).toContainText('192.168.10.64');
  await expect(page.locator('[data-motion="trace:tcp-handshake"] svg')).toContainText('SYN');
  await expect(page.locator('[data-motion="trace:tcp-handshake"] [data-reset]')).not.toBeVisible();
  await context.close();
});

test('CN supports both themes, narrow screens, keyboard controls and accessibility',async({page})=>{
  await page.goto('/computer-networks/');
  for(const theme of ['light','dark']) {
    await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
    for(const width of [1440,390,320]) {
      await page.setViewportSize({width,height:900});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      await expect(page.locator('.prose p').first()).toHaveCSS('font-size','17px');
    }
    const scan=await new AxeBuilder({page}).analyze();
    expect(scan.violations).toEqual([]);
  }
  const play=page.locator('[data-motion="trace:tcp-handshake"] [data-reset]');
  await play.scrollIntoViewIfNeeded();
  await play.focus(); await page.keyboard.press('Enter');
  await expect(page.locator('[data-motion="trace:tcp-handshake"]')).toHaveAttribute('data-playing','true');

});

test('every definitive syllabus topic has its own heading and explanation in both editions',()=>{
  const manifest=JSON.parse(readFileSync('docs/NETWORKS-SYLLABUS.json','utf8')) as Record<string,string[]>;
  expect(Object.keys(manifest)).toHaveLength(8);
  for(const [file,headings] of Object.entries(manifest)) for(const folder of ['src/content/cn','knowledge/computer-networks']) {
    const text=readFileSync(`${folder}/${file}.md`,'utf8');
    for(const heading of headings) {
      const lines=text.split(/\r?\n/);
      const index=lines.findIndex(line=>/^#{2,4} /.test(line)&&line.replace(/^#+ /,'')===heading);
      expect(index,`${folder}: ${heading}`).toBeGreaterThan(-1);
      const explanation=[];
      for(let i=index+1;i<lines.length&&!/^#{1,4} /.test(lines[i]);i++) explanation.push(lines[i]);
      expect(explanation.join(' ').replace(/<!--.*?-->/g,''),heading).toMatch(/[A-Za-z]{4}/);
    }
    expect(text).not.toContain(String.fromCharCode(8212));
  }
});
