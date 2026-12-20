import {test,expect} from '@playwright/test';
import {scene,springProgress} from '../src/lib/visual-scenes';
import {diskRoute,diskMovement,type DiskPolicy} from '../src/lib/teaching';

test('flow dot springs to the highlighted node on the same stage clock, including loop wrap',()=>{
 const x=(t:number)=>Number(scene('test-set',t).body.match(/<ellipse cx="([^"]+)"/)![1]);
 expect(x(0)).toBe(95);
 expect(x(1.6)).toBeCloseTo(95);
 expect(x(1.6+.22)).toBeCloseTo(300, -1);
 expect(x(1.6+.55)).toBe(300);
 expect(x(3.2+.55)).toBe(505);
 expect(x(4.8+.55)).toBe(95);
 expect(springProgress(.3)).toBeGreaterThan(1);
 expect(springProgress(.55)).toBe(1);
 // Stretch settles at delivery without changing the endpoint coordinates.
 const arrival=scene('trace:tcp-handshake',2).body;
 expect(arrival).toContain('rx="5" ry="5"');
});

test('every disk policy keeps the model route and total physical travel',()=>{
 for(const policy of ['FCFS','SSTF','SCAN','C-SCAN','LOOK','C-LOOK'] as DiskPolicy[]) {
  const route=diskRoute(policy),s=scene('disk-scheduling',0,policy);
  expect(s.body).toContain(`${diskMovement(route)} cylinders`);
  expect(route.filter(s=>s.kind==='request').map(s=>s.cylinder).sort((a,b)=>a-b)).toEqual([10,20,80,90]);
 }
 expect(scene('replacement',31.3,'FIFO',3).caption).toContain('9 faults');
 expect(scene('replacement',31.3,'FIFO',4).caption).toContain('10 faults');
});

test('process, memory and ARQ scenes retain meaningful intermediate states',()=>{
 expect(scene('process',7).caption).toContain('Blocked');
 expect(scene('process-seven',9.3).caption).toContain('susp');
 expect(scene('trace:dns',5).body).toContain('.com TLD');
 expect(scene('selective-repeat',5).body).toContain('Buffered');
 expect(scene('go-back-n',5).caption).toContain('contiguous prefix');
 expect(scene('page-fault',3,'resident').caption).toContain('not a page fault');
 expect(scene('page-fault',7,'absent').caption).toContain('backing storage');
});

test('ARQ timeout is idle, ordinary windows succeed, RPC returns and access labels stay readable',()=>{
 expect(scene('stop-wait',4.5).body).not.toContain('class="packet"');
 expect(scene('stop-wait',6.5).body).toContain('class="packet"');
 for(let t=0;t<12;t+=.5) {
  const result=scene('sliding-window',t);
  expect(result.body+result.caption).not.toMatch(/lost|Timeout/);
 }
 expect(scene('sliding-window',7).body).toContain('← ACK');
 expect(scene('sliding-window',9).body.match(/<ellipse/g)).toHaveLength(2);
 expect(scene('rpc',5).body).toContain('args: [2, 3]');
 expect(scene('rpc',11).body).toContain('result: 5');
 expect(scene('rpc',11).body).not.toContain('Reply');
 for(const kind of ['aloha','slotted-aloha','csma','csma-cd','csma-ca'])expect(scene(kind,0).body).not.toContain('opacity="0.2"');
});

test('visible diagrams autoplay, reset without captions and stop offscreen',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto('/computer-networks/');
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 const root=page.locator('[data-motion="csma-cd"]');
 await root.scrollIntoViewIfNeeded();
 await expect(root).toHaveAttribute('data-playing','true');
 await expect.poll(async()=>Number(await root.getAttribute('data-time'))).toBeGreaterThan(.5);
 await expect(root.locator('figcaption')).toHaveCount(0);
 await root.getByRole('button',{name:/^Reset/}).click();
 expect(Number(await root.getAttribute('data-time'))).toBeLessThan(.5);
 await expect.poll(async()=>Number(await root.getAttribute('data-time'))).toBeGreaterThan(.5);
 await page.evaluate(()=>scrollTo(0,0));
 await expect(root).toHaveAttribute('data-playing','false');
 const offscreen=await root.getAttribute('data-time');
 await page.waitForTimeout(250);
 await expect(root).toHaveAttribute('data-time',offscreen!);
 expect(errors).toEqual([]);
});

test('reduced motion starts still, explicit playback works and configuration interrupts safely',async({page})=>{
 await page.goto('/operating-systems/');
 const root=page.locator('[data-motion="disk-scheduling"]');
 await root.scrollIntoViewIfNeeded();
 await expect(page.locator('[data-motion="process-seven"] figcaption')).toHaveCount(0);
 await root.getByRole('button',{name:/^Reset/}).click();
 await expect.poll(async()=>Number(await root.getAttribute('data-time'))).toBeGreaterThan(.3);
 await root.locator('select').selectOption('C-SCAN');
 await expect(root.locator('svg')).toContainText('168 cylinders');
 await expect.poll(async()=>Number(await root.getAttribute('data-time'))).toBeLessThan(1);
 await root.getByRole('button',{name:/^Reset/}).click();
 await expect(root.locator('select')).toHaveValue('C-SCAN');
});
