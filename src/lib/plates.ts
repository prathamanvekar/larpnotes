import { examples } from '../data/plates';

// Each illustration is rendered at build time. The final state is also the print
// and reduced-motion illustration. Coordinates use a 400-unit drawing surface.
const esc = (s:string) => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const text = (x:number,y:number,s:string,c='') =>
  `<text x="${x}" y="${y}" class="${c}" dy=".34em">${esc(s)}</text>`;
const tile = (x:number,y:number,w:number,h:number,c='',r=7) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${c}"/>`;
const step = (i:number,s:string) => `<g style="--beat:${i*230}ms">${s}</g>`;
const edge = (d:string,i:number,active=true) => step(i,
  `<path d="${d}" class="track"/>`+(active?`<path pathLength="100" d="${d}" class="pulse"/><path pathLength="100" d="${d}" class="traveller"/>`:''));
const node = (x:number,y:number,s:string,i:number) => step(Math.max(0,i),
  `<circle class="${i<0?'':'lit'}" cx="${x}" cy="${y}" r="16"/>`+text(x,y,s));

const glyphs:Record<string,string>={
  screen:'M-9-7H9V5H-9ZM0 5V9M-5 9H5',
  server:'M-9-8H9V-1H-9ZM-9 1H9V8H-9ZM-5-4h1M-5 5h1',
  message:'M-9-6H9V6H-9ZM-9-6L0 1L9-6',
  signal:'M-10 4h4v-8h6v8h6v-8h4',
  chip:'M-6-6H6V6H-6ZM-3-9v3M3-9v3M-3 6v3M3 6v3M-9-3h3M-9 3h3M6-3h3M6 3h3',
  router:'M-9-3H8L5-6M9 3H-8L-5 6',
  disk:'M-8-5a8 3 0 1 0 16 0a8 3 0 1 0-16 0V6a8 3 0 0 0 16 0V-5M-8 0a8 3 0 0 0 16 0',
  file:'M-6-9H2L7-4V9H-6ZM2-9V-4H7M-3 1H4M-3 5H2',
  folder:'M-9-6H-2L1-3H9V7H-9ZM-9 0H9',
  lock:'M-7 0H7V9H-7ZM-4 0V-4a4 4 0 0 1 8 0V0M0 4v2',
  check:'M-7 0l5 5L8-6',
  code:'M-5-4L-9 0l4 4M5-4L9 0L5 4M2-8L-2 8',
  clock:'M-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M0-5V0L4 2',
};
const routes:Record<string,string>={
  'data-communication':'message chip signal chip message',
  'network-layer-basics':'screen router router screen',
  'smtp-simple-mail-transfer-protocol':'message server server message',
  'http-hypertext-transfer-protocol':'screen server check code',
  'router':'screen router router screen',
  'user-mode-kernel-mode-and-system-calls':'screen code chip disk',
  'layered-os-structure':'screen code chip disk',
  'monitors-and-condition-variables':'check clock lock check',
  'memory-hierarchy-and-locality':'chip chip server disk',
  'directories-and-pathname-lookup':'folder folder folder file',
  'recovery-and-write-ahead-logging':'file disk disk',
  'three-level-architecture-and-abstraction':'screen server disk',
};
function draw(kind:string,data:string,id:string):[number,string] {
  let svg='';
  const rows=data.split(';');
  if(kind==='grid'){
    // Leading + marks the cells participating in the operation.
    const cols=Math.max(...rows.map(row=>row.split(' ').length-1)), w=Math.min(84,292/cols);
    rows.forEach((row,i)=>{
      const [label,...cells]=row.split(' ');
      const x=244-w*cells.length/2,y=8+i*38;
      svg+=text(x-13,y+15,label.replaceAll('_',' '),'side');
      cells.forEach((v,j)=>{
        const hit=v.startsWith('+'), value=hit?v.slice(1):v;
        svg+=step(j+i,tile(x+j*w,y,w-4,30,hit?'lit':value==='·'?'void':'')+
          text(x+j*w+w/2-2,y+15,value.replaceAll('_',' ')));
      });
    });
    return [rows.length*38+12,svg];
  }
  if(kind==='time'){
    rows.forEach((row,i)=>{
      const [name,...segments]=row.split(/ (?=\d+(?:\.\d+)?\/)/);
      const y=12+i*38;
      svg+=text(79,y+13,name.replaceAll('_',' '),'side')+tile(92,y,288,26,'void');
      for(const part of segments){
        const [start,end,...words]=part.split('/');
        const label=words.join('/');
        const x=92+Number(start)*24,w=(Number(end)-Number(start))*24;
        svg+=step(Number(start),`<g class="interval" style="--span:${(Number(end)-Number(start))*230}ms">`+tile(x,y,w-2,26,label.startsWith('+')?'lit':'',5)+text(x+w/2-1,y+13,label.replace(/^\+/,'').replaceAll('_',' '))+'</g>');
      }
    });
    const h=rows.length*38+14;
    svg+=`<path d="M92 6V${h-8}" class="cursor"/>`;
    return [h,svg];
  }
  if(kind==='flow'){
    const labels=data.split('|'),w=380/labels.length;
    labels.forEach((_,i)=>{
      if(i)svg+=edge(`M${10+(i-.5)*w} 38h${w}`,(i-1)*2);
    });
    labels.forEach((label,i)=>{
      const x=10+(i+.5)*w;
      const icon=routes[id]?.split(' ')[i];
      svg+=(icon?step(i*2,`<g transform="translate(${x} 38)"><circle r="19" class="lit"/><path class="glyph" d="${glyphs[icon]}"/></g>`):node(x,38,String(i+1),i*2))+text(x,75,label,'note');
      if(i)svg+=`<path class="arrow" d="M${x-w/2-2} 34l4 4-4 4"/>`;
    });
    return [98,svg];
  }
  if(kind==='fork'||kind==='merge'){
    const [one,...many]=data.split('|'),h=48*many.length+8;
    const a=kind==='fork'?80:320,b=400-a;
    many.forEach((v,i)=>{
      const y=28+i*48;
      svg+=edge(kind==='fork'?`M${a} ${h/2} C218 ${h/2} 182 ${y} ${b} ${y}`:`M${b} ${y} C218 ${y} 182 ${h/2} ${a} ${h/2}`,i*2,!v.startsWith('-'));
      svg+=step(i*2+1,tile(b-60,y-16,120,32,v.startsWith('-')?'void':'lit')+text(b,y,v.replace(/^-/,'') ));
    });
    return [h,svg+tile(a-60,h/2-18,120,36)+text(a,h/2,one)];
  }
  if(kind==='tree'){
    const [names,order]=rows,points=[[200,24],[110,79],[290,79],[56,134],[158,134],[242,134],[344,134]];
    const values=names.split(' ');
    values.forEach((v,i)=>{
      if(!i||v==='-')return;
      const [x,y]=points[i],[a,b]=points[(i-1)>>1];
      const child=order.indexOf(String(i)),parent=order.indexOf(String((i-1)>>1));
      const reverse=child>=0&&parent>child;
      svg+=edge(reverse?`M${x} ${y} L${a} ${b}`:`M${a} ${b} L${x} ${y}`,Math.max(0,Math.max(child,parent)-1),child>=0&&parent>=0);
    });
    values.forEach((v,i)=>{if(v!=='-')svg+=node(points[i][0],points[i][1],v,order.indexOf(String(i)));});
    return [160,svg];
  }
  if(kind==='ring'){
    const [labels,sequence]=rows,items=labels.split(' ');
    const points=items.map((_,i)=>[200+117*Math.sin(i*2*Math.PI/items.length),96-71*Math.cos(i*2*Math.PI/items.length)]);
    points.forEach(([x,y],i)=>{
      const [a,b]=points[(i+1)%points.length];
      const k=sequence.indexOf(String(i));
      svg+=edge(`M${x} ${y}L${a} ${b}`,Math.max(0,k),k>=0&&(k<sequence.length-1||sequence.length===items.length));
      const cx=(x+a)/2,cy=(y+b)/2;
      svg+=`<path class="arrow" transform="translate(${cx} ${cy}) rotate(${Math.atan2(b-y,a-x)*180/Math.PI})" d="M-3 -4L2 0L-3 4"/>`;
    });
    items.forEach((v,i)=>svg+=node(points[i][0],points[i][1],v,sequence.indexOf(String(i))));
    return [192,svg];
  }
  if(kind==='wave'){
    const bits=data.split(''),w=360/bits.length;
    let d='';
    bits.forEach((bit,i)=>{
      const x=20+w*i,y=bit==='1'?83:43;
      svg+=text(x+w/2,16,bit)+`<path class="guide" d="M${x} 31v65"/>`;
      d+=(i?'V':'M20 ')+y+'h'+w/2+'V'+(126-y)+'h'+w/2;
    });
    return [108,svg+edge(d,0)];
  }
  if(kind==='bars'){
    const initial=rows[0].split(''),w=350/initial.length;
    initial.forEach((n,i)=>{
      const h=Number(n)*10;
      const positions=rows.map(r=>r.indexOf(n));
      const last=positions[positions.length-1];
      const offsets=positions.map(j=>(j-last)*w+'px');
      svg+=`<g class="sort-key" style="--start:${offsets[0]};--mid:${offsets[1]};--end:${offsets[2]};--last:${offsets[3]}">`+
        tile(25+last*w,101-h,w-6,h,i===last?'':'lit',5)+text(22+(last+.5)*w,119,n)+'</g>';
    });
    return [138,svg];
  }
  throw Error('Unknown drawing '+kind);
}

function describe(kind:string,data:string){
  const rows=data.split(';');
  if(kind==='time')return rows.map(row=>{
    const [lane,...parts]=row.split(/ (?=\d+(?:\.\d+)?\/)/);
    return lane+': '+parts.map(part=>part.replace(/^(.*?)\/(.*?)\/(.*)$/, '$3 from $1 to $2')).join(', ');
  }).join('. ');
  if(kind==='tree'){
    const names=rows[0].split(' ');
    return 'Root '+names[0]+'. '+names.slice(0,3).map((name,i)=>{
      const children=names.slice(2*i+1,2*i+3).filter(s=>s!=='-');
      return children.length?name+' has children '+children.join(' and '):'';
    }).join('. ')+'. Highlighted: '+[...rows[1]].map(k=>names[Number(k)]).join(', ');
  }
  if(kind==='ring')return 'Clockwise: '+rows[0].split(' ').join(', ');
  if(kind==='bars')return rows.map(r=>[...r].join(', ')).join(' then ');
  if(kind==='wave')return 'Bits: '+[...data].join(', ');
  if(kind==='grid')return rows.map(row=>row.split(' ').join(', ')).join('. ');
  if(kind==='merge')return data.split('|').slice(1).join(', ')+' to '+data.split('|')[0];
  return data.replaceAll('|',kind==='fork'?', ':' then ');
}
export function illustrate(subject:string,html:string){
  const entries=examples[subject];
  const illustrated = html.replace(/<h3 id="([^"]+)"[^>]*>[\s\S]*?<\/h3>[\s\S]*?(?=<h[23] |<p class="source-links"|$)/g,(section,id:string)=>{
    const recipe=entries[id];
    if(!recipe)return section;
    const [kind,data,caption]=recipe;
    const [height,body]=draw(kind,data,id);
    const description=describe(kind,data).replaceAll('_',' ').replaceAll('+','').replaceAll('·',' blank ');
    const art=`<figure class="plate" data-plate="${kind}"><svg role="img" aria-label="${esc(description)}" viewBox="0 0 400 ${height}">${body}</svg><figcaption>${esc(caption)}</figcaption></figure>`;
    const end=section.indexOf('</p>');
    if(end<0||!/<\/h3>\s*<p>/.test(section))return section+art;
    return section.slice(0,end+4)+art+section.slice(end+4);
  });
  return chapterReview(illustrated).replace(/<pre\b[^>]*data-language="([\w+-]+)"[^>]*>[\s\S]*?<\/pre>/g,
    (block, language:string) => {
      if (language === 'text') return block;
      const names:Record<string,string> = {cpp:'C++', python:'Python'};
      const label = names[language] ?? language.toUpperCase();
      return `<figure class="code-sample"><figcaption>${label}</figcaption>${block}</figure>`;
    });
}

function scheduleChart(_: string, schedule: string) {
  const tokens = schedule.split(" ");
  const end = Number(tokens[tokens.length - 1]);
  const intervals: string[] = [];
  const bars: string[] = [];
  for (let i = 1; i < tokens.length; i += 2) {
    const start = Number(tokens[i - 1]);
    const process = tokens[i];
    const stop = Number(tokens[i + 1]);
    if (stop <= start) throw new Error(`Invalid schedule: ${schedule}`);
    intervals.push(`${process} runs from ${start} to ${stop}`);
    bars.push(`<span class="slot-${process}" style="flex:${stop-start}"><small>${start}</small>${process}</span>`);
  }
  return `<div class="schedule-chart" role="img" aria-label="Gantt chart. ${intervals.join('. ')}.">${bars.join('')}<small>${end}</small></div>`;
}

function chapterReview(html:string) {
  const icon = (path:string) => `<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
  const arrow = `<span class="review-arrow">${icon('m6 9 6 6 6-6')}</span>`;
  const book = icon('M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14');
  return html.replace(/<details><summary>(Check your understanding|Check yourself|Interview recap): (.*?)<\/summary>/g,
    (_,label:string,question:string) =>
      `<details class="self-check"><summary><span class="review-label">${label}</span><span class="review-question">${question.replace(/^[a-z]/,c=>c.toUpperCase())}</span>${arrow}</summary>`)
    .replace(/<summary class="practice-toggle">(.*?)<\/summary>/g, `<summary>$1${arrow}</summary>`)
    .replace(/<div data-schedule="(\d+(?: P[123] \d+)+)"><\/div>/g, scheduleChart)
    .replace(/<p class="source-links">Sources:\s*([\s\S]*?)<\/p>/g, (_,links:string) => {
      const count = links.match(/<a\s/g)?.length ?? 0;
      return `<details class="source-links"><summary>${book}Sources <span class="source-count">${count}</span>${arrow}</summary><div>${links}</div></details>`;
    });
}
