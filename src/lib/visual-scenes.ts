import { networkTraces } from '../data/networks';
import { diskRoute, diskMovement, type DiskPolicy } from './teaching';
import { references, replacementTrace, type Policy } from './models';

// Geometry is shared by server-rendered stills and the visible-only playback loop.
export interface Scene { body: string; caption: string; height?: number; width?: number }
const esc = (s: string | number) => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const text = (x:number,y:number,s:string|number,c='') => `<text x="${x}" y="${y}" class="${c}">${esc(s)}</text>`;
const line = (x:number,y:number,X:number,Y:number,c='') => {
 const angle=Math.atan2(Y-y,X-x),endX=X-7*Math.cos(angle),endY=Y-7*Math.sin(angle);
 return `<path d="M${x} ${y}L${X} ${Y}" class="wire ${c}"/>`+(c==='directed'?`<path class="wire" d="M${endX+4*Math.sin(angle)} ${endY-4*Math.cos(angle)}L${X} ${Y}L${endX-4*Math.sin(angle)} ${endY+4*Math.cos(angle)}"/>`:'');
};
const dot = (x:number,y:number,c='packet',r=5) => `<circle cx="${x}" cy="${y}" r="${r}" class="${c}"/>`;
const box = (x:number,y:number,w:number,label:string,on=false,small='') => {
 const words=label.split(' '),rows:string[]=[];
 let row=''; for(const word of words) {if(row.length+word.length+1>w/9){if(row)rows.push(row);row=word;}else row+=(row?' ':'')+word;} if(row)rows.push(row);
 return `<g class="v-node ${on?'is-active':''}"><rect x="${x}" y="${y}" width="${w}" height="42" rx="5"/>${rows.slice(0,2).map((r,i)=>text(x+w/2,y+(rows.length>1?17:25)+i*17,r)).join('')}${small?text(x+w/2,y+62,small,'small'):''}</g>`;
};
// A little stretch follows the direction of travel, returning to a circle at rest.
// Position/timing stay exact for packet delivery, collisions and memory models.
const packet = (a:number[],b:number[],p:number,c='packet') => {
 const x=a[0]+(b[0]-a[0])*p,y=a[1]+(b[1]-a[1])*p;
 const stretch=1+.22*Math.sin(Math.PI*Math.max(0,Math.min(1,p)));
 const angle=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;
 return `<ellipse cx="${x}" cy="${y}" rx="${5*stretch}" ry="${5/stretch}" transform="rotate(${angle} ${x} ${y})" class="${c}"/>`;
};
export const springProgress = (seconds:number) => seconds<=0?0:seconds>=.55-1e-9?1:
 1-Math.exp(-14*seconds)*(Math.cos(12*seconds)+(14/12)*Math.sin(12*seconds));
const clamp = (x:number) => Math.max(0,Math.min(1,x));
export const titles: Record<string,string> = {
 'topology-bus':'Bus', 'topology-star':'Star', 'topology-ring':'Ring', 'topology-mesh':'Mesh', 'topology-tree':'Tree', 'topology-hybrid':'Hybrid',
 lan:'LAN',man:'MAN',wan:'WAN',osi:'The OSI model', aloha:'ALOHA', 'slotted-aloha':'Slotted ALOHA',csma:'CSMA', 'csma-cd':'CSMA/CD', 'csma-ca':'CSMA/CA',
 'sliding-window':'Sliding window','stop-wait':'Stop-and-Wait ARQ','go-back-n':'Go-Back-N ARQ','selective-repeat':'Selective Repeat ARQ',des:'DES',symmetric:'Symmetric block encryption',asymmetric:'Public and private keys',rsa:'RSA',transposition:'Block transposition',rpc:'Remote procedure call',
 process:'Five-state process model','process-seven':'Seven-state process model',race:'Race condition and mutual exclusion',replacement:'Page replacement','page-fault':'TLB lookup and demand paging','disk-scheduling':'Disk scheduling',
 paging:'Paging',segmentation:'Segmentation','paged-segmentation':'Paged segmentation','file-handles':'Names and open handles','file-read':'From names to blocks', 'queues':'Multilevel queues','feedback-queues':'Feedback queues','test-set':'Atomic test-and-set','barber':'Sleeping barber',
};

function topology(kind:string,t:number):Scene {
 let nodes:number[][]=[],edges:number[][]=[], caption='';
 if(kind==='bus') {
  nodes=[[90,46],[230,46],[370,46],[510,46]];edges=[];
  return {body:line(45,110,555,110)+line(45,100,45,120)+line(555,100,555,120)+nodes.map(([x,y],i)=>line(x,y+15,x,110)+box(x-25,y-15,50,`${i+1}`)).join('')+dot(45+(t%4)/4*510,110)+text(300,155,'One shared cable','small'),caption:'Every station shares the backbone; only the addressed station accepts the frame.',height:180};
 }
 if(kind==='star') {nodes=[[300,90],[100,35],[500,35],[100,150],[500,150]];edges=[[0,1],[0,2],[0,3],[0,4]];caption='Each device has its own link to the central switch.';}
 if(kind==='ring') {nodes=Array.from({length:6},(_,i)=>[300+180*Math.cos(i*Math.PI/3),95+70*Math.sin(i*Math.PI/3)]);edges=nodes.map((_,i)=>[i,(i+1)%6]);caption='Stations form a loop; a frame or token passes from neighbor to neighbor.';}
 if(kind==='mesh') {nodes=[[110,40],[490,40],[110,150],[490,150]];edges=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];caption='A full mesh links every pair directly; alternate paths remain available.';}
 if(kind==='tree') {nodes=[[300,20],[160,90],[440,90],[70,160],[230,160],[370,160],[530,160]];edges=[[0,1],[0,2],[1,3],[1,4],[2,5],[2,6]];caption='Branches connect devices through a hierarchy of switches.';}
 if(kind==='hybrid') {nodes=[[150,90],[450,90],[65,30],[235,30],[65,150],[235,150],[365,30],[535,30],[365,150],[535,150]];edges=[[0,1],[0,2],[0,3],[0,4],[0,5],[1,6],[1,7],[1,8],[1,9]];caption='Two star networks joined by a backbone combine different structures.';}
 // Follow one continuous walk, including the return path through each switch.
 const routes:Record<string,number[]>={
  star:[1,0,4,0,2,0,3,0,1],ring:[0,1,2,3,4,5,0],
  mesh:[0,3,1,0,2,3,0],tree:[3,1,0,2,6,2,5,2,0,1,4,1,3],
  hybrid:[2,0,1,9,1,6,1,0,5,0,2]
 };
 const walk=routes[kind],phase=(t/1.12)%(walk.length-1),i=Math.floor(phase);
 const from=nodes[walk[i]],to=nodes[walk[i+1]],u=phase-i;
 const point=(v:number)=>from.map((a,j)=>a+(to[j]-a)*v);
 const links=edges.map(([a,b])=>line(...nodes[a] as [number,number],...nodes[b] as [number,number])).join('');
 const devices=nodes.map(([x,y],j)=>{
   const hub=(kind==='star'&&j===0)||(kind==='tree'&&j<3)||(kind==='hybrid'&&j<2);
   if(hub)return `<g transform="translate(${x} ${y})"><rect class="hub" x="-20" y="-12" width="40" height="24" rx="7"/><path class="switch-ports" d="M-10 -3h20l-3 -3M10 3h-20l3 3"/></g>`;
   return `<g transform="translate(${x} ${y})"><rect class="station" x="-13" y="-10" width="26" height="17" rx="4"/><path class="switch-ports" d="M0 7v4m-6 0h12"/></g>`;
 }).join('');
 const [x,y]=point(u),[tx,ty]=point(Math.max(0,u-.14));
 const arrival=u>.76?(u-.76)/.24:0;
 const halo=`<circle cx="${to[0]}" cy="${to[1]}" r="${15+arrival*13}" fill="none" stroke="var(--accent)" opacity="${Math.sin(arrival*Math.PI)*.6}"/>`;
 return {body:links+devices+halo+`<path d="M${tx} ${ty} L${x} ${y}" stroke="var(--accent)" opacity=".55" stroke-width="3" stroke-linecap="round"/>`+dot(x,y),caption,height:190};
}

function scope(kind:string,t:number):Scene {
 const cluster=(x:number,y:number,label:string)=>`<rect class="scope-area" x="${x-58}" y="${y-45}" width="116" height="112" rx="12"/>`+line(x,y,x-32,y-23)+line(x,y,x+32,y-23)+line(x,y,x,y+30)+dot(x,y,'hub',10)+dot(x-32,y-23,'station',7)+dot(x+32,y-23,'station',7)+dot(x,y+30,'station',7)+text(x,y+90,label,'small');
 if(kind==='lan') {
  const points=[[120,40],[480,40],[120,145],[480,145]];
  return {body:`<rect class="scope-area" x="55" y="10" width="490" height="170" rx="16"/>`+points.map(([x,y],i)=>line(300,90,x,y)+box(x-45,y-18,90,['Laptop','Printer','Desktop','Server'][i])).join('')+box(245,69,110,'Switch',true)+packet([120,40],[300,90],(t%2)/2)+text(300,205,'One local site','small'),height:225,caption:'Each nearby device connects through the local switch; the dashed outline marks one LAN.'};
 }
 if(kind==='man')return {body:line(110,75,300,145)+line(300,145,490,75)+line(490,75,110,75)+cluster(110,75,'Campus A')+cluster(300,145,'Campus B')+cluster(490,75,'Campus C')+packet([110,75],[300,145],(t%3)/3),height:250,caption:'A city-scale backbone joins multiple local networks; each dashed group is a LAN.'};
 return {body:cluster(85,80,'LAN / Paris')+cluster(515,80,'LAN / Tokyo')+line(85,80,230,80)+line(230,80,370,80)+line(370,80,515,80)+dot(230,80,'hub',12)+dot(370,80,'hub',12)+text(300,122,'WAN routers','small')+packet([85,80],[515,80],(t%5)/5),height:195,caption:'Distant LANs connect through routers and long-distance links rather than sharing one local medium.'};
}

function osi(t:number):Scene {
 const layers=['Application','Presentation','Session','Transport','Network','Data link','Physical'];
 const duties=['Network services','Format / encrypt','Manage dialogue','End-to-end delivery','Address / route','Local frames','Signals / bits'];
 const phase=t%18,i=Math.floor(phase/1.2),active=i<7?i:Math.max(0,14-i),receiving=i>=8;
 let body=text(125,20,'Sender')+text(475,20,'Receiver');
 layers.forEach((l,j)=>{const y=35+j*39;body+=`<g class="v-node ${!receiving&&active===j?'is-active':''}"><rect x="35" y="${y}" width="180" height="33" rx="4"/>${text(125,y+22,`${7-j}  ${l}`)}</g><g class="v-node ${receiving&&active===j?'is-active':''}"><rect x="385" y="${y}" width="180" height="33" rx="4"/>${text(475,y+22,`${7-j}  ${l}`)}</g>`+text(300,y+22,duties[j],'small');});
 body+=line(125,313,475,313)+line(225,50,225,293,'directed')+line(375,293,375,50,'directed');
 if(phase<8.4)body+=dot(225,50+clamp(phase/8.4)*243);
 else if(phase<9.6)body+=packet([125,313],[475,313],(phase-8.4)/1.2);
 else body+=dot(375,293-clamp((phase-9.6)/8.4)*243);
 return {body,caption:`${receiving?'Receive: remove layer information, moving upward.':'Send: each layer uses the service below it.'} ${active>=3?['','','','Segment','Packet','Frame','Bits'][active]:'Application data'}.`,height:350};
}

function access(kind:string,t:number):Scene {
 // Each lane is time on a shared medium, not a separate physical cable.
 const phase=t%12, cycle=phase/12;
 let bars:{lane:number;start:number;end:number;label:string;bad?:boolean}[]=[],caption='';
 if(kind==='aloha') {bars=[{lane:0,start:1,end:4.5,label:'Frame A',bad:true},{lane:1,start:3,end:6.5,label:'Frame B',bad:true},{lane:0,start:8,end:11.5,label:'Retry A'}];caption=phase<3?'A transmits whenever ready; B has no carrier-sensing rule.':phase<6.5?'Frames overlap on the shared medium. Neither frame survives the collision.':'Independent random backoff separates the retries.';}
 if(kind==='slotted-aloha') {bars=[{lane:0,start:0,end:3,label:'A',bad:true},{lane:1,start:0,end:3,label:'B',bad:true},{lane:0,start:6,end:9,label:'Retry A'},{lane:1,start:9,end:12,label:'Retry B'}];caption=phase<3?'Both choose the same slot: a collision destroys both frames.':'Random slot backoff separates the retransmissions; starts align with slot boundaries.';}
 if(kind==='csma') {bars=[{lane:0,start:1,end:5,label:'A sends'},{lane:1,start:1.5,end:5,label:'Sense: busy'},{lane:1,start:6,end:10,label:'B sends'}];caption=phase<5?'B senses A on the medium and defers.':'When the medium is idle, B transmits. Propagation delay can still allow collisions.';}
 if(kind==='csma-cd') {bars=[{lane:0,start:1,end:3,label:'A sends',bad:true},{lane:1,start:1.3,end:3,label:'B sends',bad:true},{lane:0,start:3,end:4,label:'Jam',bad:true},{lane:1,start:3,end:4,label:'Jam',bad:true},{lane:0,start:6,end:9,label:'Retry A'},{lane:1,start:9.5,end:12,label:'Retry B'}];caption=phase<3?'Both sense idle before the other signal arrives. Their transmissions collide.':phase<4?'Both detect the collision, send a jam signal and abort.':'Random binary exponential backoff separates retries on shared half-duplex Ethernet.';}
 if(kind==='csma-ca') {bars=[{lane:0,start:1,end:3,label:'Backoff 2→0'},{lane:1,start:1,end:3,label:'4→2'},{lane:0,start:3,end:6,label:'DATA A'},{lane:1,start:3,end:6,label:'Freeze at 2'},{lane:1,start:6.2,end:7.4,label:'ACK'},{lane:1,start:8,end:10,label:'2→0'},{lane:1,start:10,end:12,label:'DATA B'}];caption=phase<3?'After an idle interval, random backoff counters count down.':phase<8?'A reaches zero and sends. B freezes its counter while the medium is busy.':'After ACK and another idle interval, B resumes. Avoidance reduces collisions; it cannot eliminate them.';}
 let body=text(35,62,'A')+text(35,125,'B')+line(65,61,565,61)+line(65,124,565,124);
 if(kind==='slotted-aloha') for(let s=0;s<=12;s+=3) body+=line(65+s/12*500,29,65+s/12*500,150,'dashed');
 bars.forEach(b=>{const w=(b.end-b.start)/12*500,x=65+b.start/12*500,y=b.lane?107:44,waiting=/Sense|Freeze|Backoff|→0/.test(b.label);body+=`<g class="${b.bad?'damaged':''} ${waiting?'waiting':''}"><rect class="frame-bar" x="${x}" y="${y}" width="${w}" height="34" rx="4"/>${text(x+w/2,y+22,b.label,'small')}</g>`;});
 body+=line(65+cycle*500,25,65+cycle*500,150,'playhead')+dot(65+cycle*500,19)+text(315,174,'Time →','small');
 if(kind==='aloha'||kind==='slotted-aloha') {
  if(phase>(kind==='aloha'?3:0)&&phase<(kind==='aloha'?6.5:3))body+=text(65+(kind==='aloha'?3.7:1.5)/12*500,95,'×','loss');
  return {body,caption,height:190};
 }
 // The moving signals make the propagation/collision distinct from the timeline.
 body+=line(80,225,520,225)+dot(80,225,'station',8)+dot(520,225,'station',8)+text(55,230,'A','small')+text(545,230,'B','small');
 if(kind==='csma-cd'&&phase>=1&&phase<4) {const travel=clamp((phase-1)/2);body+=packet([90,225],[300,225],travel)+packet([510,225],[300,225],clamp((phase-1.3)/1.7));if(phase>=2.8)body+=text(300,233,'×','loss');}
 else {
  const transmission=bars.find(b=>phase>=b.start&&phase<b.end&&/sends|Retry|DATA|ACK/.test(b.label));
  if(transmission) {
   const {lane,start,end}=transmission;
   body+=packet([lane?510:90,225],[lane?90:510,225],(phase-start)/(end-start));
  }
 }
 return {body,caption,height:250};
}

// ARQ uses simultaneous in-flight frames, with delivery state retained for each stage.
function arq(kind:string,t:number):Scene {
 if(kind==='sliding-window') {
  const i=Math.floor(t/2)%6,p=clamp((t%2)/1.5),base=i<4?1:3;
  let body=text(65,31,'Sender')+text(535,31,'Receiver');
  for(let n=1;n<=6;n++)body+=box(75+n*62,50,48,String(n),n>=base&&n<base+4);
  body+=line(80,150,520,150)+line(520,195,80,195);
  if(i<=2) for(let n=0;n<4;n++)body+=packet([80,140+n*8],[520,140+n*8],clamp((i+(t%2)/2)/3*1.5-n*.12));
  if(i===3||i===5)body+=packet([520,195],[80,195],p);
  if(i===4)for(let n=0;n<2;n++)body+=packet([80,145+n*15],[520,145+n*15],clamp(p*1.3-n*.2));
  body+=text(300,128,'Frames →','small')+text(300,218,'← ACK','small');
  return {body,caption:'Green blocks mark the sender window. Several frames can be in flight; acknowledgements release slots for new frames.',height:230};
 }
 const index=Math.floor(t/2)%7,p=(t%2)/2;
 const stop=kind==='stop-wait',gbn=kind==='go-back-n',sr=kind==='selective-repeat';
 let body=box(20,58,95,'Sender')+box(485,58,95,'Receiver');
 [0,1,2,3].forEach(i=>body+=line(115,40+i*35,485,40+i*35,'dashed'));
 const sending=stop?[0]:index===4?(gbn?[1,2,3]:[1]):[0,1,2,3];
 if(!stop&&(index===0||index===1||index===4)) sending.forEach((n,j)=>{
   const elapsed=index===4?p:(index+p)/2;
   const q=clamp(elapsed*1.4-j*.12),lost=index!==4&&n===1&&q>=.52;
   const y=40+n*35;
   body+=text(300,y-11,n+1,'small');
   if(lost) body+=text(307,y+6,'×','loss');
   else body+=packet([120,y],[480,y],q);
 });
 if(stop&&index!==2) {const back=index===1||index===4||index===6,loss=index===1;body+=packet(back?[480,78]:[120,78],back?[120,78]:[480,78],loss?Math.min(p,.5):p,loss?'lost-packet':'packet');if(loss&&p>.5)body+=text(300,82,'×','loss');}
 if(stop&&index===2)body+=`<circle class="wire" cx="170" cy="145" r="17"/>`+line(170,145,170+12*Math.sin(p*Math.PI*2),145-12*Math.cos(p*Math.PI*2));
 if(!stop&&index===2) {
   for(const n of sr?[1,3,4]:[1]) {
     const y=40+(n-1)*35;
     body+=packet([480,y],[120,y],p)+text(300,y-10,'ACK '+n,'small');
   }
 }
 if(!stop&&index===3)body+=line(120,92,120+360*p,92,'frame-bar');
 if(!stop&&index===5)body+=packet([480,92],[120,92],p);
 if(!stop&&index===6)body+=box(205,70,190,'Ready: 5, 6, 7, 8',true);
 if(sr&&index>=2&&index<=4)body+=box(440,161,140,'Buffered: 3, 4',true);
 if(gbn&&index>=2&&index<=3)body+=text(500,182,'Expected: 2','small');
 const caption=stop?['One outstanding frame; the sender must wait.','ACK disappears on the return path.','No ACK arrived: the sender timer expires.','The same sequence number identifies the retransmission.','The receiver delivers frame 0 only once, then acknowledges it again.','The acknowledgement frees the sender to send the next frame.','One frame completes before the next begins.'][index]:
  [kind==='sliding-window'?'Several frames travel before acknowledgements return.':'Frames 1-4 can be outstanding together.',kind==='sliding-window'?'Acknowledgements free capacity in the window.':'Frame 2 disappears; later frames still reach the receiver.',gbn?'The receiver keeps only the contiguous prefix through frame 1.':sr?'The receiver acknowledges and buffers frames 3 and 4.':'The acknowledged prefix leaves the sender window.','The oldest missing frame triggers recovery.',gbn?'All outstanding frames from 2 onward must be repeated.':sr?'Only the missing frame is retransmitted.':'New frames use the capacity released by ACKs.','All frames through 4 can now be delivered in order.','The sender window moves forward.'][index];
 return {body,caption,height:215};
}

function trace(kind:string,t:number):Scene {
 if(kind==='dns') {
  const nodes=[[65,110],[230,110],[450,35],[450,115],[450,195]],names=['Client','Resolver','Root','.com TLD','Authority'];
  const transfers=[[0,1],[1,2],[2,1],[1,3],[3,1],[1,4],[4,1],[1,0]];
  const i=Math.floor(t/2)%8,p=clamp((t%2)/1.4),[from,to]=transfers[i];
  let body=[[0,1],[1,2],[1,3],[1,4]].map(([a,b])=>line(...nodes[a] as [number,number],...nodes[b] as [number,number])).join('');
  body+=nodes.map(([x,y],j)=>box(x-52,y-21,104,names[j],j===(p<1?from:to))).join('');
  if(p<1)body+=packet(nodes[from],nodes[to],p);
  return {body,caption:'Uncached lookup: the resolver follows referrals, then returns the authoritative answer to the client.',height:230};
 }
 const tr=networkTraces[kind],i=Math.floor(t/2.8)%tr.steps.length,p=(t%2.8)/2.8,s=tr.steps[i];
 const xs=tr.actors.map((_,j)=>65+j*470/(tr.actors.length-1));
 const height=65+tr.steps.length*44;
 const labels=kind==='packet-path'?['ARP','MAC','Frame','Frame','New frame']:['TCP','IP','Ethernet','IP','TCP','HTTP'];
 let body=tr.actors.map((a,j)=>box(xs[j]-58,4,116,a,j===s.from||j===s.to)+line(xs[j],46,xs[j],height-8,'dashed')).join('');
 tr.steps.forEach(({from,to,label},j)=>{
  const y=82+j*44,x=xs[from],end=xs[to];
  body+=`<g opacity="${j===i?1:.64}">`+line(x,y,end,y,'directed')+text((x+end)/2,y-10,kind==='tcp-handshake'?label:labels[j],'small')+'</g>';
  if(i===j)body+=packet([x,y],[end,y],clamp(p*1.4));
 });
 return {body,caption:s.detail,height};
}

function flow(labels:string[],active:number,caption:string,time:number):Scene {
 const width=labels.length<=3?150:115,gap=(560-labels.length*width)/(labels.length-1);
 const center=(i:number)=>20+i*(width+gap)+width/2;
 const previous=time<1.6?active:(active+labels.length-1)%labels.length;
 const elapsed=time%1.6;
 const body=labels.map((l,i)=>{const x=20+i*(width+gap);return (i?line(x-gap,72,x,72):'')+box(x,51,width,l,i===active);}).join('')+
  packet([center(previous),115],[center(active),115],springProgress(elapsed));
 return {body,caption,height:140};
}

function crypto(kind:string,t:number):Scene {
 const stage=Math.floor(t/2)%4;
 if(kind==='transposition') {
  const letters=['A','B','C','D'],order=[2,0,3,1],p=clamp((t%8-2)/3);
  let body=text(65,54,'Input')+text(535,54,'Output');
  for(let i=0;i<4;i++){const y=40+i*35,Y=40+order.indexOf(i)*35;body+=line(140,y,460,Y,'dashed')+dot(140+320*p,y+(Y-y)*p)+text(115,y+5,letters[i])+text(485,y+5,letters[order[i]]);}
  return {body:body+text(300,187,'Key permutation: 3, 1, 4, 2','small'),caption:'Only positions change: ABCD becomes CADB; the symbols themselves are unchanged.',height:205};
 }
 if(kind==='des') {
  let body=text(300,20,'64-bit block → initial permutation','small')+box(65,43,100,'Lᵢ: 32 bits',stage===0)+box(285,43,100,'Rᵢ: 32 bits',stage===0);
  body+=line(115,85,115,169)+line(335,85,335,110)+box(270,110,130,'f-function',stage===1)+line(270,131,160,131)+line(160,131,160,190)+line(160,190,135,190)+box(65,169,100,'XOR',stage===2);
  body+=box(445,110,140,'Kᵢ: 48 bits',stage===1)+line(445,131,400,131)+text(510,86,'56-bit key','small')+text(510,175,'Key schedule','small');
  body+=line(335,95,235,95)+line(235,95,235,244)+line(235,244,115,244)+line(115,211,115,227)+line(115,227,335,267);
  body+=box(65,244,100,'Lᵢ₊₁ = Rᵢ',stage===3)+box(270,267,130,'Rᵢ₊₁',stage===3);
  body+=packet([335,95],[335,110],stage===1?(t%2)/2:0)+text(300,340,'16 rounds → swap halves → final permutation','small');
  return {body,caption:'One Feistel round: expand R, XOR a subkey, substitute and permute; XOR the result with L. DES is obsolete.',height:360};
 }
 if(kind==='rsa')return {body:text(300,22,'p, q → n = pq; choose e, derive d','small')+box(15,85,110,'Message m',stage===0)+box(205,85,190,'mᵉ mod n',stage===1)+box(475,85,110,'Ciphertext c',stage===2)+line(125,106,205,106,'directed')+line(395,106,475,106,'directed')+text(300,62,'Public key (n, e)','small')+line(300,67,300,85)+box(205,185,190,'cᵈ mod n',stage===3)+line(530,127,530,206)+line(530,206,395,206,'directed')+line(205,206,70,206,'directed')+text(70,188,'Message m','small')+text(300,258,'Private key (n, d)','small')+line(300,240,300,227)+packet(stage<2?[125,106]:[530,206],stage<2?[475,106]:[70,206],(t%4)/4),caption:'The public exponent encrypts; the matching private exponent recovers the message. Textbook arithmetic is shown here; practical RSA needs secure padding.',height:280};
 if(kind==='asymmetric')return {body:box(15,66,125,'Plaintext')+box(225,66,150,'Encrypt',stage<2)+box(460,66,125,'Ciphertext')+line(140,87,225,87)+line(375,87,460,87)+text(300,36,'Recipient public key','small')+text(300,155,'Recipient private key → decrypt → plaintext','small'),caption:'Anyone can encrypt to the recipient. Only the matching private key decrypts the message.',height:185};
 return {body:['SubBytes','ShiftRows','MixColumns','AddRoundKey'].map((l,j)=>box(15+j*150,65,120,l,j===stage)+(j?line(j*150-15,86,j*150+15,86,'directed'):'')).join('')+text(300,24,'AES-128: 128-bit block → 10 rounds → ciphertext','small')+box(435,145,150,'128-bit key')+line(510,145,510,107,'directed')+text(240,173,'Key schedule supplies round keys','small')+packet([20,120],[580,120],(t%8)/8),caption:'Shown: one main AES round. An initial key addition comes first; the final round omits MixColumns. Decryption uses the same secret key.',height:210};
}

function disk(t:number,policy:DiskPolicy):Scene {
 const route=diskRoute(policy),moves=route.map((s,i)=>({from:i?route[i-1].cylinder:50,to:s.cylinder,kind:s.kind,duration:Math.abs(s.cylinder-(i?route[i-1].cylinder:50))*.045+1.2}));
 const total=moves.reduce((a,m)=>a+m.duration,0)+2;
 let local=t%total,index=0;
 while(index<moves.length-1&&local>moves[index].duration){local-=moves[index].duration;index++;}
 const m=moves[index],seek=m.duration-1.2,p=clamp(local/seek),pos=m.from+(m.to-m.from)*p;
 const x=(c:number)=>45+c/99*510;
 let body=line(45,92,555,92)+text(45,130,'0','small')+text(555,130,'99','small');
 [10,20,80,90].forEach(c=>{const serviced=route.slice(0,index+(p===1?1:0)).some(s=>s.cylinder===c&&s.kind==='request');body+=dot(x(c),92,serviced?'served':'station',9)+text(x(c),65,c,'small');});
 const visited=[50,...route.slice(0,index).map(s=>s.cylinder),pos];
 body+=`<path class="head-trail" d="${visited.map((c,i)=>`${i?'L':'M'}${x(c)} ${170+i*13}`).join(' ')}"/>`;
 body+=`<g transform="translate(${x(pos)} 92)"><path class="disk-head" d="M-10 25L0 8L10 25Z"/>${text(0,46,Math.round(pos),'small')}</g>`;
 const read=p===1&&m.kind==='request',wrap=m.kind==='wrap'||(policy==='C-LOOK'&&m.to<m.from);
 if(read)body+=`<circle cx="${x(pos)}" cy="92" r="15" stroke="var(--accent)" stroke-width="2" fill="none"/>`;
 body+=text(300,283,`50 → ${route.map(s=>s.cylinder).join(' → ')} · ${diskMovement(route)} cylinders`,'small');
 return {body,caption:`Requests: 10, 20, 80, 90. Initial direction: upward. ${wrap?'No intermediate requests are serviced during the circular return.':m.kind==='turn'?'SCAN reaches the physical endpoint before changing direction.':read?'The head pauses to service this request.':'The head moves to the next stop selected by '+policy+'.'}`,height:305};
}

function replacement(t:number,policy:Policy,capacity:number):Scene {
 const trace=replacementTrace(references,capacity,policy),i=Math.floor(t/2.6)%(trace.length+1),s=trace[Math.min(i,trace.length-1)],progress=(t%2.6)/2.6;
 let body=references.map((r,j)=>box(12+j*49,12,42,String(r),j===i)).join('');
 const before=i===0?Array(capacity).fill(null):trace[i-1].frames;
 const frames=progress<.4?before:s.frames;
 frames.forEach((v,j)=>{body+=box(95+j*105,137,85,v===null?'Empty':`Page ${v}`,j===s.slot&&progress>=.4,`Frame ${j}${policy==='Clock'?` · R=${s.bits[j]}`:''}`);});
 if(i<trace.length)body+=packet([33+i*49,60],[137+s.slot*105,130],clamp(progress/.4));
 if(i<trace.length&&progress>=.4&&!s.hit&&s.evicted!==null)body+=`<g opacity="${1-clamp((progress-.4)*2)}">${text(137+s.slot*105,118-(progress-.4)*75,s.evicted,'small')}</g>`;
 body+=text(300,245,`${i===trace.length?s.faults:progress<.4?(i?trace[i-1].faults:0):s.faults} page faults${policy==='Clock'?` · next hand: frame ${s.hand}`:''}`,'small');
 const reason=policy==='FIFO'?'Oldest loaded page leaves first.':policy==='LRU'?'Least recently used page leaves first.':policy==='Optimal'?'The page needed farthest in the future leaves first.':'The hand clears reference bits of 1, then replaces a page with bit 0.';
 return {body,caption:`${reason} ${i===trace.length?`Completed: ${s.faults} faults with ${capacity} frames.`:s.hit?'This reference is already in RAM; no page is evicted.':s.evicted===null?'No eviction is needed while a frame is empty.':`Victim: page ${s.evicted}.`}`,height:265};
}

function process(t:number,seven:boolean):Scene {
 const names=seven?['New','Ready','Running','Blocked','Blocked / suspended','Ready / suspended','Ready','Running','Ready','Running','Terminated']:['New','Ready','Running','Blocked','Ready','Running','Ready','Running','Terminated'];
 const locations:Record<string,number[]>={'New':[65,65],'Ready':[220,65],'Running':[390,65],'Terminated':[535,65],'Blocked':[390,170],'Ready / suspended':[220,275],'Blocked / suspended':[390,275]};
 const paths:Record<string,number[][]>={
  'New>Ready':[[124,65],[161,65]],'Ready>Running':[[279,65],[331,65]],
  'Running>Terminated':[[449,65],[476,65]],'Running>Blocked':[[390,86],[390,149]],
  'Running>Ready':[[390,44],[390,12],[220,12],[220,44]],
  'Blocked>Ready':[[331,170],[220,170],[220,86]],
  'Ready>Ready / suspended':[[205,86],[205,254]],'Ready / suspended>Ready':[[235,254],[235,86]],
  'Blocked>Blocked / suspended':[[375,191],[375,254]],'Blocked / suspended>Blocked':[[405,254],[405,191]],
  'Blocked / suspended>Ready / suspended':[[331,275],[279,275]],
 };
 const index=Math.floor(t/2.3)%names.length,p=clamp((t%2.3)/1.5);
 let body=Object.entries(paths).filter(([key])=>seven||!key.includes('suspended')).map(([,points])=>points.slice(1).map((b,j)=>line(points[j][0],points[j][1],b[0],b[1],j===points.length-2?'directed':'')).join('')).join('');
 body+=text(305,30,'Preempt','small')+text(451,123,'Wait for I/O','small')+text(284,190,'I/O complete','small');
 if(seven) body+=text(155,226,'Suspend','small')+text(275,216,'Activate','small')+text(330,239,'Suspend','small')+text(450,226,'Activate','small')+text(305,317,'I/O complete','small');
 const active=names[index>0&&p<1?index-1:index];
 body+=[...new Set(names)].map(n=>box(locations[n][0]-59,locations[n][1]-21,118,n,n===active)).join('');
 if(index>0) {
  const points=paths[names[index-1]+'>'+names[index]],lengths=points.slice(1).map((b,j)=>Math.hypot(b[0]-points[j][0],b[1]-points[j][1]));
  let distance=lengths.reduce((a,b)=>a+b,0)*p,segment=0;
  while(segment<lengths.length-1&&distance>lengths[segment])distance-=lengths[segment++];
  body+=`<polyline points="${points.join(' ')}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1-p}"/>`;
  if(p<1)body+=packet(points[segment],points[segment+1],distance/lengths[segment]);
 }
 return {body,caption:names[index],height:seven?325:205};
}

function race(t:number,locked:boolean):Scene {
 const steps=locked?[['Read 0','Wait','0'],['Compute 1','Wait','0'],['Write 1','Wait','1'],['Unlock','Read 1','1'],['Done','Compute 2','1'],['Done','Write 2','2']]:[['Read 0','Idle','0'],['Compute 1','Read 0','0'],['Write 1','Compute 1','1'],['Done','Write 1','1'],['Done','Done','1']];
 const i=Math.floor(t/1.8)%steps.length,s=steps[i];
 let body=box(20,40,150,'Thread A',true)+box(430,40,150,'Thread B',!locked||i>=3)+box(225,90,150,`Counter = ${s[2]}`,true)+line(170,61,225,111)+line(430,61,375,111)+text(95,115,s[0],'small')+text(505,115,s[1],'small')+text(300,180,locked?`Lock owner: ${i<3?'A':'B'}`:'Two increments, one lost update');
 for(const [j,coord] of [[0,[170,61]],[1,[430,61]]] as [number,number[]][]) {const action=s[j],store=[j===0?225:375,111];if(action.startsWith('Read'))body+=packet(store,coord,(t%1.8)/1.8);if(action.startsWith('Write'))body+=packet(coord,store,(t%1.8)/1.8);}
 return {body,caption:locked?'A holds the lock through read, increment and write. B reads only after A unlocks; the final value is 2.':'Both threads read 0 before B writes. Their private increments both produce 1; the final write overwrites the earlier update.',height:210};
}

function fault(t:number,mode:string):Scene {
 const i=Math.floor(t/2)%6;
 const explanations=mode==='resident'?['The CPU splits the address into a page number and offset.','The TLB has no cached translation; this alone is not a page fault.','The page-table entry is present: obtain its physical frame.','Fill the TLB and access RAM with the unchanged offset.','The next access can use the cached TLB translation.','No storage I/O was needed.']:mode==='invalid'?['Translate a requested virtual address.','No TLB entry matches.','The page-table check finds an invalid mapping or forbidden access.','Raise a protection/address exception; no page-in can make this access valid.','The OS handles the fault, often by signaling the process.','Permission checks apply even when an address is mapped.']:['The CPU requests a virtual page.','The translation is not cached in the TLB.','The mapping is valid but nonresident: trap to the OS.','The OS reads the page from backing storage into a frame.','Update the page table and translation cache as appropriate.','Retry the interrupted instruction; the RAM access can now complete.'];
 const nodes=[[65,70],[230,70],[420,70],[520,190],[230,190]];
 const names=['CPU','TLB','Page table','RAM','Disk'];
 const routes=mode==='resident'?[[0,1],[1,2],[2,1],[1,3],[0,1],[1,3]]:mode==='invalid'?[[0,1],[1,2],[2,0],[0,0],[0,0],[0,0]]:[[0,1],[1,2],[2,4],[4,3],[3,2],[0,3]];
 const [a,b]=routes[i];
 let body=line(65,70,230,70)+line(230,70,420,70)+line(420,70,520,190)+line(420,70,230,190)+line(230,190,520,190);
 body+=nodes.map(([x,y],j)=>box(x-50,y-21,100,names[j],j===a||j===b)).join('');
 body+=a===b?text(65,120,'×','loss'):packet(nodes[a],nodes[b],clamp((t%2)/1.4));
 return {body,caption:explanations[i],height:230};
}

export function scene(kind:string,t:number,option='',capacity=3):Scene {
 if(kind.startsWith('topology-'))return topology(kind.slice(9),t);
 if(['lan','man','wan'].includes(kind))return scope(kind,t);
 if(kind==='osi')return osi(t);
 if(['aloha','slotted-aloha','csma','csma-cd','csma-ca'].includes(kind))return access(kind,t);
 if(['sliding-window','stop-wait','go-back-n','selective-repeat'].includes(kind))return arq(kind,t);
 if(kind.startsWith('trace:'))return trace(kind.slice(6),t);
 if(['des','symmetric','asymmetric','rsa','transposition'].includes(kind))return crypto(kind,t);
 if(kind==='disk-scheduling')return disk(t,(option||'FCFS') as DiskPolicy);
 if(kind==='replacement')return replacement(t,(option||'FIFO') as Policy,capacity);
 if(kind==='process'||kind==='process-seven')return process(t,kind==='process-seven');
 if(kind==='race')return race(t,option==='Mutex');
 if(kind==='page-fault')return fault(t,option||'resident');
 if(kind==='rpc') {
  const phase=Math.floor(t/2)%6,p=clamp((t%2)/1.5);
  let body=`<rect class="scope-area" x="15" y="30" width="200" height="185" rx="10"/><rect class="scope-area" x="385" y="30" width="200" height="185" rx="10"/>`+text(115,20,'Client')+text(485,20,'Server');
  body+=box(40,55,150,'Call add(2, 3)',phase===0||phase===5)+box(40,140,150,'Encode / decode',phase===1)+box(410,55,150,'Invoke add()',phase===3)+box(410,140,150,'Decode / encode',phase===4);
  body+=line(115,97,115,140,'directed')+line(190,161,410,161,'directed')+line(485,140,485,97,'directed')+line(410,118,190,118,'directed');
  if(phase===0||phase===1)body+=packet([115,97],[115,140],p);
  if(phase===2)body+=packet([190,161],[410,161],p)+text(300,192,'{ args: [2, 3] }','small');
  if(phase===3)body+=packet([485,140],[485,97],p);
  if(phase===4)body+=packet([485,97],[485,140],p);
  if(phase===5)body+=packet([410,118],[190,118],p)+text(300,101,'{ result: 5 }','small');
  return {body,caption:'Arguments travel as serialized bytes. The server invokes the procedure and sends a serialized result back to the client.',height:230};
 }
 if(kind==='paging') {
  const map=[2,0,3,1];
  return {body:text(120,20,'Virtual pages')+text(480,20,'Physical frames')+map.map((f,i)=>box(65,36+i*49,110,`Page ${i}`,Math.floor(t/1.5)%4===i)+box(425,36+i*49,110,`Frame ${i}`)+line(175,57+i*49,425,57+f*49)+(Math.floor(t/1.5)%4===i?packet([175,57+i*49],[425,57+f*49],(t%1.5)/1.5):'')).join(''),caption:'Equal-size pages map to any free frame. The page offset is preserved.',height:245};
 }
 if(kind==='segmentation')return {body:box(30,30,160,'Code: offset 40')+box(230,30,140,'Base 1000')+box(430,30,140,'Address 1040')+line(190,51,230,51)+line(370,51,430,51)+text(300,120,'Check: 0 ≤ offset < segment limit')+`<rect class="frame-bar" x="40" y="155" width="170" height="35" rx="4"/><rect class="scope-area" x="210" y="155" width="75" height="35"/><rect class="frame-bar" x="285" y="155" width="275" height="35" rx="4"/>`+text(125,178,'Code')+text(247,178,'Hole','small')+text(422,178,'Data'),caption:'Segments have different lengths, bases and permissions; gaps can cause external fragmentation.',height:220};
 const flows:Record<string,[string[],string]>={
  'paged-segmentation':[['Segment + page','Segment table','Page table','Frame + offset'],'Segment bounds select a page table; that page entry selects a frame. The offset does not change.'],
  'file-handles':[['fd 3','Open description','Inode','Data blocks'],'The descriptor refers to open-file state. A directory name independently refers to the same inode.'],
  'file-read':[['Path / offset','File mapping','Cache check','Driver / disk'],'A cache hit returns data immediately; a miss maps blocks and sends device I/O.'],
  queues:[['System queue','Interactive','Batch','CPU'],'Fixed queue membership; the scheduler applies the configured priority between queues.'],
  'feedback-queues':[['High: q = 2','Middle: q = 4','Low: FCFS'],'A CPU-heavy task uses its slice and moves down; periodic boosts can prevent starvation.'],
  'test-set':[['Read old lock','Set lock = 1','Old 0: enter'],'Read and set are one atomic operation. An old value of 1 means another thread owns the lock.'],
  barber:[['Customer arrives','Free chair?','Wait / haircut'],'No free waiting chair: leave. No customers: the barber sleeps until a customer wakes them.'],
  rpc:[['Client call','Encode / send','Decode / invoke','Return result'],'Arguments cross the network as serialized bytes; the reply returns a serialized result. Network failures can interrupt the call.'],
 };
 const [labels,caption]=flows[kind]||[['Input','Transform','Output'],'Follow the data through the stages.'];
 const f=flow(labels,Math.floor(t/1.6)%labels.length,caption,t);
 if(kind==='file-handles')return {body:f.body+text(300,140,'Directory: notes.txt → same inode','small'),caption,height:165};
 if(kind==='file-read')return {body:f.body+line(370,93,370,140)+line(370,140,180,140)+text(260,166,'Cache hit → return bytes','small'),caption,height:190};
 return {body:f.body,caption,height:145};
}
