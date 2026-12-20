import {dsaFrame,type Scenario} from '../lib/dsa-visuals';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function patch(old:Node,fresh:Node){
 if(old.nodeType!==fresh.nodeType||(old instanceof Element&&fresh instanceof Element&&old.tagName!==fresh.tagName)){old.parentNode?.replaceChild(fresh.cloneNode(true),old);return;}
 if(!(old instanceof Element)||!(fresh instanceof Element)){if(old.textContent!==fresh.textContent)old.textContent=fresh.textContent;return;}
 for(const a of Array.from(old.attributes))if(!fresh.hasAttribute(a.name))old.removeAttribute(a.name);
 for(const a of Array.from(fresh.attributes))if(old.getAttribute(a.name)!==a.value)old.setAttribute(a.name,a.value);
 const keyed=new Map(Array.from(old.children).filter(n=>n.hasAttribute('data-key')).map(n=>[n.getAttribute('data-key'),n]));
 Array.from(fresh.childNodes).forEach((child,i)=>{const key=child instanceof Element?child.getAttribute('data-key'):null;let current=key?keyed.get(key):old.childNodes[i];if(!current){old.insertBefore(child.cloneNode(true),old.childNodes[i]||null);return;}if(current!==old.childNodes[i])old.insertBefore(current,old.childNodes[i]||null);patch(current,child);});
 while(old.childNodes.length>fresh.childNodes.length)old.lastChild?.remove();
}
document.querySelectorAll<HTMLElement>('[data-dsa]').forEach(root=>{
 let data:Scenario[]|undefined,loading:Promise<void>|undefined,step=0,visible=false,paused=reduced.matches,timer:ReturnType<typeof setInterval>|undefined;
 const replay=root.querySelector<HTMLButtonElement>('[data-reset]')!,speed=root.querySelector<HTMLSelectElement>('[data-speed]')!,select=root.querySelector<HTMLSelectElement>('[data-scenario]');
 const canvas=root.querySelector<HTMLElement>('.dsa-canvas')!,stage=root.querySelector<HTMLElement>('.dsa-stage');
 const updateOverflow=()=>{
   if(!stage)return;
   const max=Math.max(0,canvas.scrollWidth-canvas.clientWidth);
   const left=canvas.scrollLeft>2,right=max-canvas.scrollLeft>2;
   const state=left&&right?'both':left?'left':right?'right':'';
   if(state)stage.dataset.overflow=state;else delete stage.dataset.overflow;
 };
 const render=()=>{
   if(!data)return;
   const scene=data[Number(select?.value||0)],frame=scene.frames[step];
   const body=root.querySelector('[data-dsa-body]')!,fresh=document.createElement('div');
   fresh.setAttribute('data-dsa-body','');fresh.innerHTML=dsaFrame(scene,frame);patch(body,fresh);
   root.querySelector('[data-dsa-title]')!.textContent=scene.title;
   root.dataset.mode=scene.mode;
   replay.setAttribute('aria-label',`Reset ${scene.title} animation`);
   root.dataset.step=String(step);
   updateOverflow();
 };
 const sync=()=>{clearInterval(timer);if(data&&!paused&&visible&&!document.hidden)timer=setInterval(()=>{const frames=data![Number(select?.value||0)].frames;step=(step+1)%frames.length;render();},Number(speed.value));};
 const load=()=>loading??=(async()=>{
   try{
     const res=await fetch(root.dataset.source!);if(!res.ok)throw Error();
     data=await res.json();replay.hidden=false;root.querySelector<HTMLElement>('.dsa-controls')!.hidden=false;
     if(select)select.disabled=false;sync();
   }catch{
     const message=document.createElement('figcaption');
     message.textContent='Playback could not load. The static figure remains available.';
     root.append(message);
   }
 })();
 canvas.addEventListener('scroll',updateOverflow,{passive:true});
 if('ResizeObserver'in window)new ResizeObserver(updateOverflow).observe(canvas);
 updateOverflow();
 replay.addEventListener('click',()=>{step=0;paused=false;render();sync();});speed.addEventListener('change',sync);
 select?.addEventListener('change',()=>{step=0;render();sync();});
 new IntersectionObserver(entries=>{visible=entries[entries.length-1].intersectionRatio>=.15;if(visible)void load();sync();},{threshold:.15}).observe(canvas);
 document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',()=>{paused=reduced.matches;sync();});window.addEventListener('pagehide',()=>clearInterval(timer));window.addEventListener('pageshow',sync);
});
