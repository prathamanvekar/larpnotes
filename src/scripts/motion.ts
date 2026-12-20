import { scene } from '../lib/visual-scenes';

const preference = matchMedia('(prefers-reduced-motion: reduce)');
type Player = { root: HTMLElement; visible: boolean; paused: boolean; time: number; draw: () => void; button: HTMLButtonElement };
const players: Player[] = [];
let frame = 0, last = 0;
function needsFrame() { return !document.hidden && players.some(p => p.visible && !p.paused); }
function schedule() { if (!frame && needsFrame()) { last=performance.now(); frame=requestAnimationFrame(tick); } }
function tick(now:number) {
  frame=0;
  const delta=Math.min((now-last)/1000,.1); last=now;
  for(const p of players) if(p.visible&&!p.paused&&!document.hidden) p.time+=delta;
  for(const p of players) if(p.visible&&!p.paused) p.draw();
  if(needsFrame()) frame=requestAnimationFrame(tick);
}
const observer=new IntersectionObserver(entries=>{
  for(const entry of entries) { const p=players.find(p=>p.root===entry.target); if(p) {p.visible=entry.intersectionRatio>=.2; p.root.dataset.playing=String(p.visible&&!p.paused);} }
  schedule();
},{threshold:.2});
async function initializePlayers() {
const roots=[...document.querySelectorAll<HTMLElement>('[data-motion]')];
const oopRenderer=roots.some(root=>root.dataset.motion!.startsWith('oop-')) ? (await import('../lib/oop-scenes')).oopScene : null;
roots.forEach(root=>{
  const canvas=root.querySelector<SVGGElement>('[data-scene]')!;
  const caption=root.querySelector<HTMLElement>('[data-motion-caption]');
  const button=root.querySelector<HTMLButtonElement>('[data-reset]')!;
  const option=root.querySelector<HTMLSelectElement>('[data-motion-option]');
  const capacity=root.querySelector<HTMLSelectElement>('[data-motion-capacity]');
  let previousBody = '';
  const p:Player={root,visible:false,paused:preference.matches,time:0,button,draw:()=>{
    const next=root.dataset.motion!.startsWith('oop-') ? oopRenderer!(root.dataset.motion!,p.time,option?.value) : scene(root.dataset.motion!,p.time,option?.value,Number(capacity?.value||3));
    if (next.body !== previousBody) {
      canvas.innerHTML=next.body;
      previousBody=next.body;
    }
    if(p.time===0 && caption && caption.textContent!==next.caption) caption.textContent=next.caption;
    root.dataset.time=p.time.toFixed(1);
  }};
  const update=()=>{root.dataset.playing=String(p.visible&&!p.paused);};
  button.hidden=false;
  button.addEventListener('click',()=>{p.time=0;p.paused=false;p.draw();update();schedule();});
  for(const select of [option,capacity])if(select) {select.addEventListener('change',()=>{p.time=0;p.draw();schedule();});select.disabled=false;}
  preference.addEventListener('change',()=>{p.paused=preference.matches;update();schedule();});
  players.push(p); update(); observer.observe(root);
});
}
void initializePlayers();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
window.addEventListener('pagehide',()=>{cancelAnimationFrame(frame);frame=0;});
window.addEventListener('pageshow',()=>schedule());
