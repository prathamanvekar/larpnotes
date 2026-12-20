export interface Frame {vars:Record<string,any>;operation:string;function:string;depth:number;links?:[number,number|null][];layout?:Record<string,any>}
export interface Scenario {title:string;mode:string;context:Record<string,any>;frames:Frame[];result:unknown}
const esc=(v:unknown)=>String(v??'null').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const scalar=(v:any)=>v!==null&&['number','string','boolean'].includes(typeof v);
function cells(label:string,values:any[],active:number[]=[]){
 const seen=new Map<string,number>();
 const compact=values.length>12,medium=!compact&&values.length>10;
 const stride=compact?37:medium?48:54;
 const cellW=compact?33:medium?42:46;
 const totalW=values.length?((values.length-1)*stride+cellW):stride;
 const allBool=values.length>0&&values.every(v=>typeof v==='boolean');
 const legend=compact&&allBool&&label==='prime'?' <span class="dsa-legend">T prime · F composite</span>':'';
 return `<div class="dsa-row" data-key="row-${esc(label)}"><b>${esc(label)}${legend}</b><div class="dsa-strip${compact?' is-compact':medium?' is-medium':''}" style="width:${totalW}px">${values.map((v,i)=>{const s=JSON.stringify(v),count=seen.get(s)||0;seen.set(s,count+1);const isBool=typeof v==='boolean';const display=compact&&isBool?(v?'T':'F'):(typeof v==='object'?JSON.stringify(v):v);const attr=isBool?` title="${esc(v)}" aria-label="${esc(label)}[${i}] = ${esc(v)}"`:'';return `<div data-key="${esc(label+'-'+s+'-'+count)}" class="dsa-cell${active.includes(i)?' is-active':''}${isBool&&!v?' is-false':''}" style="transform:translateX(${i*stride}px)"${attr}><span>${esc(display)}</span><small>${i}</small></div>`;}).join('')}</div></div>`;
}
function network(s:Scenario,f:Frame){
 const context=f.layout||s.context,vertices=context.nodes||[],edges=context.edges||[],tree=s.mode==='tree'||s.mode==='bst';
 const positions=new Map<number,[number,number]>();
 if(tree){const child=new Map<number,number[]>();for(const [u,v]of edges){const list=child.get(u)||[];list.push(v);child.set(u,list);}const incoming=new Set(edges.map((e:number[])=>e[1]));const root=vertices.find((n:number)=>!incoming.has(n));const place=(n:number,lo:number,hi:number,depth:number)=>{positions.set(n,[(lo+hi)/2,35+depth*65]);const children=context.children?.[n]||child.get(n)||[];if(children[0]!==undefined&&children[0]!==null)place(children[0],lo,(lo+hi)/2,depth+1);if(children[1]!==undefined&&children[1]!==null)place(children[1],(lo+hi)/2,hi,depth+1);};if(root!==undefined)place(root,20,580,0);}
 else vertices.forEach((v:number,i:number)=>positions.set(v,[300+210*Math.cos(i*2*Math.PI/vertices.length-Math.PI/2),135+95*Math.sin(i*2*Math.PI/vertices.length-Math.PI/2)]));
 const marker='dsa-arrow-'+s.title.toLowerCase().replace(/[^a-z0-9]+/g,'-');

 const vars=f.vars,current=vars.active??vars.u??vars.node?.node??vars.start;
 const visited=Array.isArray(vars.seen)?vars.seen:Array.isArray(vars.order)?vars.order:[];
 return `<svg viewBox="0 0 600 275" role="img" aria-label="${esc(s.title)}"><defs><marker id="${marker}" viewBox="0 0 10 10" refX="27" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10"/></marker></defs>${edges.map(([u,v,w]:number[])=>{const a=positions.get(u),b=positions.get(v);if(!a||!b)return '';const active=u===vars.u&&v===vars.v;return `<g><path class="dsa-edge ${active?'is-active':''}" d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" ${context.directed?`marker-end="url(#${marker})"`:""}/>${w!==undefined?`<text x="${(a[0]+b[0])/2+8}" y="${(a[1]+b[1])/2-8}">${w}</text>`:''}</g>`;}).join('')}${vertices.map((v:number)=>{const [x,y]=positions.get(v)!;return `<g data-key="vertex-${v}" class="dsa-vertex ${v===current?'is-active':visited.includes(v)?'is-visited':''}" style="transform:translate(${x}px,${y}px)"><circle r="21"/><text y="5" text-anchor="middle">${esc(context.labels?.[v]??v)}</text>${Array.isArray(vars.distance)&&vars.distance[v]!==undefined?`<text y="42" text-anchor="middle">d=${esc(vars.distance[v])}</text>`:''}</g>`;}).join('')}</svg>`;
}
export function dsaFrame(s:Scenario,f:Frame):string{
 const v=f.vars,parts:string[]=[];
 const active=['i','j','mid','left','right','read','write','boundary','root','child','col','c','pos'].map(k=>v[k]).filter(x=>typeof x==='number');
 if(s.mode==='growth'){
  const H=185,Y0=215,X0=40,DX=18;
  const curves=[
   ['log₂ n',(u:number)=>24*Math.log2(1+15*u)/4],
   ['n',(u:number)=>110*u],
   ['n log₂ n',(u:number)=>110*u+45*u*Math.log2(1+15*u)/4],
   ['n²',(u:number)=>Math.min(H,110*u+145*u*u)],
   ['2ⁿ',(u:number)=>Math.min(H,110*u+18*(2**(6.2*u)-1))]
  ] as const;
  const sub=(v.n-1)*4;
  const pts=curves.map(([label,fn],i)=>{
   const coords:(readonly[number,number])[]=[];
   for(let k=0;k<=sub;k++){
    const j=k/4,u=j/15,val=fn(u);
    if(val>=H){
     if(k>0){const pj=(k-1)/4,pv=fn(pj/15),f=(H-pv)/(val-pv);coords.push([+(X0+(pj+f*.25)*DX).toFixed(1),Y0-H]);}
     else coords.push([+(X0+j*DX).toFixed(1),Y0-H]);
     break;
    }
    coords.push([+(X0+j*DX).toFixed(1),+(Y0-val).toFixed(1)]);
   }
   const[endX,endY]=coords[coords.length-1];
   return{i,label,coords,endX,endY};
  });
  const sorted=[...pts].sort((a,b)=>a.endY-b.endY||b.i-a.i);
  const ly=sorted.map(p=>p.endY);
  for(let k=0;k<ly.length;k++)ly[k]=Math.max(k?ly[k-1]+17:34,ly[k]);
  if(ly[ly.length-1]>202){ly[ly.length-1]=202;for(let k=ly.length-2;k>=0;k--)ly[k]=Math.min(ly[k],ly[k+1]-17);}
  const labelY=new Map(sorted.map((p,k)=>[p.i,ly[k]]));
  const legendX=[40,136,214,324,400];
  parts.push(`<svg viewBox="0 0 500 272" role="img" aria-label="Algorithm growth curves showing operations versus input size n"><text x="15" y="18">Operations</text><text x="485" y="18" text-anchor="end">n=${v.n}</text><path class="dsa-edge" d="M40 30V215H465"/><text class="dsa-note" x="465" y="232" text-anchor="end">Input size n →</text>${pts.map(({i,label,coords,endX,endY})=>{
   const ty=labelY.get(i)!;
   const lx=legendX[i];
   return`<path class="dsa-curve curve-${i}" d="${coords.map(([x,y],j)=>`${j?'L':'M'}${x} ${y}`).join(' ')}"/><circle class="dsa-curve-dot curve-${i}" cx="${endX}" cy="${endY}" r="3"/><path class="dsa-curve-leader" d="M${endX+4} ${endY}L${endX+11} ${ty}"/><text class="dsa-curve-label curve-${i}" x="${endX+14}" y="${ty+4}">${label}</text><path class="dsa-curve curve-${i}" d="M${lx} 256H${lx+22}"/><circle class="dsa-curve-dot curve-${i}" cx="${lx+11}" cy="256" r="2.5"/><text class="dsa-curve-legend" x="${lx+28}" y="260">${label}</text>`;
  }).join('')}</svg>`);
 }else if(s.mode==='graph'||s.mode==='tree'||s.mode==='bst')parts.push(network(s,f));
 else if(s.mode==='heap'){
  const a=v.tree||v.heap||v.lower||v.a||[];
  if(Array.isArray(a)&&a.length){const oneBased=s.context.oneBased;const start=oneBased?1:0,nodes=Array.from({length:Math.min(a.length-start,15)},(_,i)=>i+start),edges=nodes.slice(1).map(i=>[oneBased?Math.floor(i/2):Math.floor((i-1)/2),i]);const labels=Object.fromEntries(nodes.map(i=>[i,a[i]]));const scene={...s,mode:'tree',context:{nodes,edges,labels}};parts.push(network(scene,{...f,layout:undefined,vars:{u:v.root??v.index}}));if(oneBased)parts.push('<p class="dsa-note">Root: array index 1. Index 0 is unused.</p>');}
 }else if(s.mode==='linked'){
  const nodes=s.context.nodes as number[],positions=new Map(nodes.map((n,i)=>[n,70+i*190]));
  parts.push(`<svg viewBox="0 0 600 175" role="img" aria-label="Actual next references during list reversal"><defs><marker id="list-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10"/></marker></defs>${(f.links||[]).filter(([,to])=>to!==null).map(([from,to])=>{const a=positions.get(from)!,b=positions.get(to!)!,direction=b>a?1:-1;return `<path class="dsa-edge" marker-end="url(#list-arrow)" d="M${a+25*direction} 75L${b-25*direction} 75"/>`;}).join('')}${nodes.map(n=>{const x=positions.get(n)!,names=Object.entries(v).filter(([,ref]:any)=>ref?.node===n).map(([name])=>name);return `<g class="dsa-vertex ${names.length?'is-active':''}" transform="translate(${x},75)"><circle r="22"/><text y="5" text-anchor="middle">${n}</text><text y="-40" text-anchor="middle">${esc(names.join(', '))}</text></g>`;}).join('')}</svg>`);
 }else if(s.mode==='trie'){
  const terminals=new Set<string>(),prefixes=[''];
  const walk=(node:any,path:string)=>{if(!node||typeof node!=='object')return;for(const [char,child]of Object.entries(node)){if(char==='$terminal'){terminals.add(path);continue;}if(char.length!==1)continue;prefixes.push(path+char);walk(child,path+char);}};
  walk(v.root,'');
  parts.push(`<div class="dsa-trie">${prefixes.map(p=>`<div class="${v.char===p.at(-1)?'is-active':''}" style="margin-left:${p.length*26}px">${esc(p||'root')}${terminals.has(p)?' · word':''}</div>`).join('')}</div>`);
 }else if(s.mode==='hash'){
  const table=v.table||v.buckets||[];parts.push(`<div class="dsa-buckets">${table.map((slot:any,i:number)=>`<div class="${i===(v.index??v.bucket)?'is-active':''}"><b>bucket ${i}</b><span>${Array.isArray(slot)?slot.join(' → ')||'empty':slot===null?'empty':esc(slot)}</span></div>`).join('')}</div>`);
 }else if(s.mode==='queens'){
  const n=v.n||4,path=v.path||[],col=v.col,row=v.row;
  parts.push(`<div class="dsa-board" style="grid-template-columns:repeat(${n},44px)">${Array.from({length:n*n},(_,i)=>{const r=Math.floor(i/n),c=i%n;return `<div class="${path[r]===c?'is-active':''}">${path[r]===c?'Q':r===row&&c===col?'?':''}</div>`;}).join('')}</div>`);
 }else if(s.mode==='intervals'){
  const intervals=v.intervals||v.chosen||v.merged||[];
  parts.push(`<div class="dsa-intervals">${intervals.filter((x:any)=>Array.isArray(x)).map(([a,b]:number[])=>`<div><span>${a} to ${b}</span><i class="${v.start===a?'is-active':''}" style="margin-left:${a*28}px;width:${Math.max(2,(b-a)*28)}px"></i></div>`).join('')}</div>`);
 }
 if(s.mode==='bits')for(const key of ['x','result','a','e'])if(typeof v[key]==='number'&&v[key]>=0&&v[key]<256)parts.push(cells(key,Math.trunc(v[key]).toString(2).padStart(8,'0').split('')));
 const arrays=Object.entries(v).filter(([k,x])=>Array.isArray(x)&&k!=='graph'&&k!=='intervals'&&k!=='edges'&&k!=='solutions'&&!(s.mode==='bits'&&k==='values'));
 const priority=['a','text','pattern','matrix','blocked','dp','dist','distance','tree','pi','z','pref','diff','stack','queue','q','path','result','out','left','right','count','heap','tails','order','parent'];
 arrays.sort(([a],[b])=>{const rank=(x:string)=>{const i=priority.indexOf(x);return i<0?99:i;};return rank(a)-rank(b);});
 for(const [key,a]of arrays.slice(0,s.mode==='graph'||s.mode==='tree'?2:3)){
  if(a.every((x:any)=>Array.isArray(x)&&x.every(scalar))&&a.length&&s.mode==='matrix')parts.push(`<div class="dsa-matrix"><b>${esc(key)}</b><table><tbody>${a.map((row:any[],i:number)=>`<tr>${row.map((x,j)=>`<td class="${i===(v.i??v.row)&&j===(v.j??v.col)?'is-active':''}">${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
  else if(a.every((x:any)=>scalar(x)||x===null))parts.push(cells(key,a,active));
 }
 if(s.mode==='string')for(const key of ['text','pattern','s'])if(typeof v[key]==='string')parts.unshift(cells(key,v[key].split(''),active));
 const scalars=Object.entries(v).filter(([k,x])=>scalar(x)&&!(typeof x==='string'&&x.length>20)&&!['text','pattern','s','order'].includes(k)).slice(0,12);
 const maps=Object.entries(v).filter(([k,x])=>x&&typeof x==='object'&&!Array.isArray(x)&&!('node'in x)&&k!=='graph').slice(0,1);
 if(s.mode==='recursion')parts.unshift(`<div class="dsa-calls">${Array.from({length:f.depth+1},(_,i)=>`<span class="${i===f.depth?'is-active':''}">call ${i+1}</span>`).join('<span>→</span>')}</div>`);
 parts.push(`<dl class="dsa-values">${scalars.map(([k,x])=>`<div><dt>${esc(k)}</dt><dd>${esc(x)}</dd></div>`).join('')}${maps.map(([k,x])=>`<div><dt>${esc(k)}</dt><dd>${esc(JSON.stringify(x))}</dd></div>`).join('')}</dl>`);
 return parts.join('');
}

