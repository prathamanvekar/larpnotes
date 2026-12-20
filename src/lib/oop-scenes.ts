import { springProgress, type Scene } from './visual-scenes';

export const oopTitles: Record<string,string> = {
 'oop-objects':'One class, two objects', 'oop-lifetime':'An object has a lifetime',
 'oop-copy':'Copy an address or copy its data', 'oop-hierarchies':'Inheritance shapes',
 'oop-diamond':'Two Person bases or one shared base', 'oop-dispatch':'A base reference, a derived implementation',
 'oop-slicing':'Copy a base value or preserve the object', 'oop-relationships':'Who owns the part?',
 'oop-uml':'Read the relationship', 'oop-raii':'Cleanup follows the owner',
 'oop-ownership':'Strong owners keep the object alive', 'oop-dependencies':'Policy depends on the contract',
};
export const oopStill = new Set(['oop-objects','oop-hierarchies','oop-relationships','oop-uml','oop-dependencies']);
const label=(x:number,y:number,value:string,c='')=>`<text x="${x}" y="${y}" class="${c}">${value}</text>`;
function node(x:number,y:number,w:number,value:string,active=false) {
 const words=value.split(' '),rows:string[]=[];let row='';
 for(const word of words){if(row&&row.length+word.length>w/9){rows.push(row);row=word;}else row+=(row?' ':'')+word;}if(row)rows.push(row);
 return `<g class="v-node ${active?'is-active':''}"><rect x="${x}" y="${y}" width="${w}" height="44" rx="5"/>${rows.slice(0,2).map((r,i)=>label(x+w/2,y+(rows.length>1?17:27)+i*17,r)).join('')}</g>`;
}
function wire(x:number,y:number,X:number,Y:number,dashed=false,arrow=true) {
 const a=Math.atan2(Y-y,X-x),dx=7*Math.cos(a),dy=7*Math.sin(a);
 return `<path class="wire ${dashed?'dashed':''}" d="M${x} ${y}L${X} ${Y}"/>`+(arrow?`<path class="wire" d="M${X-dx+dy*.5} ${Y-dy-dx*.5}L${X} ${Y}L${X-dx-dy*.5} ${Y-dy+dx*.5}"/>`:'');
}
function token(a:number[],b:number[],p:number) {
 const x=a[0]+(b[0]-a[0])*p,y=a[1]+(b[1]-a[1])*p,s=1+.2*Math.sin(Math.PI*Math.max(0,Math.min(1,p))),angle=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;
 return `<ellipse class="packet" cx="${x}" cy="${y}" rx="${5*s}" ry="${5/s}" transform="rotate(${angle} ${x} ${y})"/>`;
}
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const phase=(t:number,n:number,seconds=2)=>Math.floor(t/seconds)%n;
// The unfilled triangle points to the base class, as in UML generalization.
const generalize=(x:number,y:number,X:number,Y:number)=>{
 const a=Math.atan2(Y-y,X-x),edge=Math.min(22/Math.abs(Math.cos(a)),11/Math.abs(Math.sin(a)));
 X-=edge*Math.cos(a);Y-=edge*Math.sin(a);
 const dx=10*Math.cos(a),dy=10*Math.sin(a);
 return wire(x,y,X-dx,Y-dy,false,false)+`<path class="uml-triangle" d="M${X} ${Y}L${X-dx+dy*.6} ${Y-dy-dx*.6}L${X-dx-dy*.6} ${Y-dy+dx*.6}Z"/>`;
};

export function oopScene(kind:string,t:number,option='',compact=false):Scene {
 if(kind==='oop-objects')return {
  body:node(210,15,180,'Ticket class')+wire(270,59,140,107)+wire(330,59,460,107)+node(45,107,190,'Ticket 7')+node(365,107,190,'Ticket 8')+label(140,181,'priority = 3','small')+label(460,181,'priority = 0','small')+label(300,235,'Same operations, independent state','small'),
  caption:'Two objects can have the same type and different state. Each keeps its own identity.',height:255};
 if(kind==='oop-lifetime'||kind==='oop-raii') {
  const raii=kind==='oop-raii',i=phase(t,4),elapsed=t%2;
  const captions=raii?['The owner acquires its resource during construction.','Operations borrow the resource while its owner lives.','An early return or exception leaves the scope.','The fully constructed owner releases its resource during destruction.']:
   ['The constructor establishes the object\'s initial state.','The live object accepts operations through its interface.','Control leaves the object\'s scope.','The destructor runs once for this completed lifetime.'];
  const words=raii?['Acquire','Use','Leave scope','Release']:['Construct','Use object','Leave scope','Destroy'];
  const centers=[75,225,375,525];
  let body=words.map((w,j)=>node(20+j*150,35,110,w,j===i)+(j?wire(j*150-20,57,j*150+20,57):'')).join('');
  if(raii) {
   body+=node(55,150,190,i===3?'Owner destroyed':'Scoped owner',i!==3)+node(355,150,190,i===3?'File handle closed':'File handle open',i!==3);
   if(i!==3)body+=wire(245,172,355,172);
  } else {
   body+=node(190,150,220,i===0?'Object initializing':i===3?'Lifetime ended':'Object alive',i===1||i===2);
  }
  body+=token([centers[t<2?0:(i+3)%4],105],[centers[i],105],springProgress(elapsed));
  return {body,caption:captions[i],height:210};
 }
 if(kind==='oop-copy') {
  const i=phase(t,3,2.5),value=i===2?'9':'4';
  let body=label(150,20,'Shallow address copy')+label(450,20,'Independent value copy');
  body+=node(20,45,100,'View A')+node(180,45,100,'View B',i===2)+node(100,145,100,`int: ${value}`,i===2);
  body+=wire(70,89,130,145)+wire(230,89,170,145);
  body+=node(320,45,100,'Original')+node(480,45,100,'Copy',i===2)+node(320,145,100,'data: 4')+node(480,145,100,`data: ${value}`,i===2)+wire(370,89,370,145)+wire(530,89,530,145);
  if(i===1)body+=token([70,105],[230,105],clamp((t%2.5)/1.5));
  return {body,caption:i===0?'Start with an address to one integer, and a vector that owns its elements.':i===1?'Copying the raw pointer shares an address. Copying the vector creates independent elements.':'Change through the copy: both views see 9; the original vector still contains 4.',height:215};
 }
 if(kind==='oop-hierarchies') {
  // Five compact panels are geometry, not clickable steps.
  const mini=(x:number,y:number,caption:string,nodes:number[][],edges:number[][])=>label(x+90,y+10,caption,'small')+edges.map(([a,b])=>generalize(x+nodes[a][0],y+nodes[a][1],x+nodes[b][0],y+nodes[b][1])).join('')+nodes.map(([X,Y],i)=>`<g class="v-node"><rect x="${x+X-22}" y="${y+Y-11}" width="44" height="22" rx="3"/>${label(x+X,y+Y+5,String.fromCharCode(65+i))}</g>`).join('');
  const body=compact?mini(0,0,'Single',[[90,45],[90,110]],[[1,0]])+mini(180,0,'Multiple',[[45,45],[135,45],[90,110]],[[2,0],[2,1]])+
   mini(0,150,'Multilevel',[[90,40],[90,92],[90,144]],[[1,0],[2,1]])+mini(180,150,'Hierarchical',[[90,40],[35,110],[145,110]],[[1,0],[2,0]])+
   mini(90,315,'Hybrid / diamond',[[90,40],[35,95],[145,95],[90,150]],[[1,0],[2,0],[3,1],[3,2]]):
   mini(0,0,'Single',[[90,45],[90,110]],[[1,0]])+mini(205,0,'Multiple',[[45,45],[135,45],[90,110]],[[2,0],[2,1]])+mini(410,0,'Multilevel',[[90,40],[90,92],[90,144]],[[1,0],[2,1]])+
   mini(75,170,'Hierarchical',[[90,40],[35,110],[145,110]],[[1,0],[2,0]])+mini(335,170,'Hybrid / diamond',[[90,40],[35,95],[145,95],[90,150]],[[1,0],[2,0],[3,1],[3,2]]);
  return {body,caption:'An unfilled triangle points toward the base. Multiple inheritance joins bases; hybrid combines shapes.',height:compact?490:345,width:compact?360:600};
 }
 if(kind==='oop-diamond') {
  const shared=option==='Virtual',i=phase(t,3),p=clamp((t%2)/1.4);
  let body=node(225,10,150,'Assistant',i===0)+node(65,95,150,'Student',i===1)+node(385,95,150,'Employee',i===1)+wire(265,54,140,95)+wire(335,54,460,95);
  if(shared)body+=node(225,195,150,'Person: id 42',i===2)+wire(140,139,265,195)+wire(460,139,335,195);
  else body+=node(65,195,150,'Person: id 1',i===2)+node(385,195,150,'Person: id 2',i===2)+wire(140,139,140,195)+wire(460,139,460,195);
  if(i===1)body+=token([300,60],[140,90],p)+token([300,60],[460,90],p);
  if(i===2)body+=token([140,145],shared?[265,190]:[140,190],p)+token([460,145],shared?[335,190]:[460,190],p);
  return {body,caption:shared?'Both virtual-inheritance paths reach one Person subobject, initialized by Assistant.':'Without virtual inheritance, the Assistant contains a separate Person subobject along each path.',height:260};
 }
 if(kind==='oop-dispatch') {
  const i=phase(t,4),p=clamp((t%2)/1.4);
  let body=node(20,25,160,'Payment&',i===0)+node(240,25,175,'CardPayment object',i===1)+wire(180,47,240,47)+node(240,110,175,'Conceptual vptr',i===2)+wire(327,69,327,110)+node(240,195,175,'CardPayment vtable',i===2)+wire(327,154,327,195)+node(432,195,160,'CardPayment::pay()',i===3)+wire(415,217,432,217);
  const routes=[[[180,47],[240,47]],[[327,69],[327,110]],[[327,154],[327,195]],[[415,217],[432,217]]];
  body+=token(routes[i][0],routes[i][1],p);
  return {body,caption:['A base reference denotes the existing card object; nothing is copied.','The dynamic type remains CardPayment.','A common implementation finds the virtual target through dispatch-table information.','The virtual call executes the card implementation, despite the reference\'s base type.'][i],height:265};
 }
 if(kind==='oop-slicing') {
  const i=phase(t,2,3),p=clamp((t%3)/1.6);
  let body=node(20,55,160,'Original Alert')+node(365,20,210,'Message value',i===0)+node(365,145,210,'Message& reference',i===1)+wire(180,65,365,42)+wire(365,167,180,86,true);
  body+=label(100,133,'Base + derived state','small')+label(470,95,'New base object → message','small')+label(470,222,'Same Alert → alert','small');
  body+=i===0?token([180,65],[365,42],p):token([365,167],[180,86],p);
  return {body,caption:i===0?'Copying into a base value copies only the base part. Its virtual call sees a Message object.':'Binding a reference preserves the original Alert and its derived virtual behavior.',height:250};
 }
 if(kind==='oop-relationships') {
  let body=node(15,15,145,'Document')+node(420,15,165,'Page values')+wire(160,37,420,37)+label(290,27,'owns','small');
  body+=node(15,105,145,'Team')+node(420,105,165,'Documents')+wire(160,127,420,127,true)+label(290,117,'borrows','small');
  body+=node(15,195,145,'Document')+node(420,195,165,'Printer')+wire(160,217,420,217,true)+label(290,207,'uses for a call','small');
  return {body,caption:'Owned parts follow their owner\'s lifetime. Borrowed objects and temporary collaborators have another owner.',height:265};
 }
 if(kind==='oop-uml') {
  if(compact) return {
   body:`<g class="v-node"><rect x="20" y="20" width="230" height="150" rx="5"/>${label(135,50,'Document')}${label(135,88,'- pages','small')}${label(135,122,'+ addPage(text)','small')}${label(135,148,'+ printTo(printer)','small')}</g>`+
    node(170,240,170,'Page')+node(20,350,170,'Printer')+wire(220,186,255,240,false,false)+`<path class="uml-diamond" d="M220 170L226 178L220 186L214 178Z"/>`+
    label(250,190,'1','small')+label(290,230,'0..*','small')+wire(90,170,90,350,true),
   caption:'Filled diamond: Document owns Pages. Dashed arrow: dependency. + is public; - is private.',height:420,width:360};
  let body=`<g class="v-node"><rect x="30" y="30" width="210" height="150" rx="5"/>${label(135,60,'Document')}${label(135,98,'- pages','small')}${label(135,132,'+ addPage(text)','small')}${label(135,158,'+ printTo(printer)','small')}</g>`;
  body+=node(425,42,145,'Page')+node(425,150,145,'Printer')+wire(256,64,425,64,false,false)+`<path class="uml-diamond" d="M240 64L248 58L256 64L248 70Z"/>`+label(275,50,'1','small')+label(390,50,'0..*','small')+wire(240,158,425,172,true);
  return {body,caption:'Filled diamond: Document owns Pages. Dashed arrow: dependency. + is public; - is private.',height:220};
 }
 if(kind==='oop-ownership') {
  const i=phase(t,4,2.5),count=i<2?2:i===2?1:0,p=clamp((t%2.5)/1.5);
  let body=node(20,35,135,i<3?'Owner A':'A released',i<3)+node(445,35,135,i<2?'Owner B':'B released',i<2)+node(215,120,170,count?'Object alive':'Object destroyed',count>0)+node(20,215,155,'Weak observer')+node(405,215,175,`Strong count: ${count}`);
  if(i<3)body+=wire(155,57,250,120);
  if(i<2)body+=wire(445,57,350,120);
  body+=wire(175,237,215,142,true);
  if(i===1)body+=token([155,57],[250,120],p);
  return {body,caption:i<2?'Two shared owners keep the object alive. The weak observer contributes no strong ownership.':i===2?'Releasing B leaves one strong owner, so the object survives.':'The last strong owner is gone. The weak observer remains, but lock() now returns an empty owner.',height:285};
 }
 if(kind==='oop-dependencies')return {body:node(15,65,150,'Checkout')+node(245,65,160,'PaymentMethod')+node(445,15,145,'Card provider')+node(445,155,145,'TestPayment')+wire(165,87,245,87)+wire(445,37,405,77,true)+wire(445,177,405,97,true),caption:'Checkout uses the abstraction. Providers implement that contract; construction supplies the chosen collaborator.',height:225};
 throw new Error(`Unknown OOP visual: ${kind}`);
}
