import {dbmsFrame} from '../lib/dbms-visuals';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll<HTMLElement>('[data-db-figure]').forEach(root=>{
 const kind=root.dataset.dbFigure!,button=root.querySelector<HTMLButtonElement>('[data-reset]'),select=root.querySelector<HTMLSelectElement>('select');
 if(!button)return;
 let paused=reduced.matches,visible=false,step=0,timer:ReturnType<typeof setInterval>|undefined;
 // Preserve matching elements so highlighted rows and nodes can interpolate smoothly.
 const patch=(old:Element,next:Element)=>{
  if(old.tagName!==next.tagName||old.childNodes.length!==next.childNodes.length){old.replaceWith(next.cloneNode(true));return;}
  for(const a of Array.from(old.attributes))if(!next.hasAttribute(a.name))old.removeAttribute(a.name);
  for(const a of Array.from(next.attributes))if(old.getAttribute(a.name)!==a.value)old.setAttribute(a.name,a.value);
  Array.from(old.childNodes).forEach((n,i)=>{const fresh=next.childNodes[i];if(n.nodeType!==fresh.nodeType)n.replaceWith(fresh.cloneNode(true));else if(n instanceof Element&&fresh instanceof Element)patch(n,fresh);else if(n.textContent!==fresh.textContent)n.textContent=fresh.textContent;});
 };
 const render=()=>{const frame=dbmsFrame(kind,step,select?.value),next=document.createElement('div');next.innerHTML=frame.html;const body=root.querySelector('[data-db-body]')!;next.setAttribute('data-db-body','');patch(body,next);root.dataset.step=String(step);};
 const sync=()=>{clearInterval(timer);if(!paused&&visible&&!document.hidden)timer=setInterval(()=>{step++;render();},2200);};
 button.hidden=false;button.addEventListener('click',()=>{step=0;paused=false;render();sync();});
 if(select){select.disabled=false;select.addEventListener('change',()=>{step=0;render();sync();});}
 const observer=new IntersectionObserver(entries=>{visible=entries[entries.length-1].intersectionRatio>=.2;sync();},{threshold:.2});observer.observe(root);
 document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',()=>{paused=reduced.matches;sync();});window.addEventListener('pagehide',()=>clearInterval(timer));window.addEventListener('pageshow',sync);sync();
});
