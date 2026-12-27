import examples from '../data/dbms-examples.json' with {type:'json'};
export const dbmsVisualTitles:Record<string,string>={'db-index-scan':'Find employee 42: scan or seek','db-er':'Relationships become foreign keys','db-er-notation':'ER notation symbols','db-query-order':'Rows become groups, then results','db-join':'Match rows, preserve unmatched rows','db-normalization':'Give each fact one home','db-schedule':'Conflicts determine the serial order','db-anomalies':'Two transactions, different anomalies','db-btree':'Find the leaf, then follow the range'};
const erTile=(label:string,sub:string,svg:string)=>`<div class="db-notation-tile"><svg viewBox="0 0 96 48" width="96" height="48" shape-rendering="geometricPrecision" aria-hidden="true">${svg}</svg><span class="db-notation-label">${label}</span>${sub?`<span class="db-notation-sub">${sub}</span>`:''}</div>`;
const chenSymbols=():string=>[
 erTile('Entity set','rectangle',`<rect x="18" y="10" width="60" height="28" rx="3"/>`),
 erTile('Weak entity','double rectangle',`<rect x="15" y="8" width="66" height="32" rx="3"/><rect x="20" y="13" width="56" height="22" rx="1.5"/>`),
 erTile('Relationship','diamond',`<polygon points="48,5 80,24 48,43 16,24"/>`),
 erTile('Attribute','oval',`<ellipse cx="48" cy="24" rx="30" ry="15"/>`),
 erTile('Derived','dashed oval',`<ellipse cx="48" cy="24" rx="30" ry="15" class="db-sym-dash"/>`),
 erTile('Multivalued','double oval',`<ellipse cx="48" cy="24" rx="32" ry="16"/><ellipse cx="48" cy="24" rx="26.5" ry="11.5"/>`),
 erTile('Identifying rel.','double diamond',`<polygon points="48,4 82,24 48,44 14,24"/><polygon points="48,9.5 72.5,24 48,38.5 23.5,24"/>`),
 erTile('Total particip.','double line',`<rect x="10" y="13" width="20" height="22" rx="2"/><line x1="30" y1="21" x2="64" y2="21"/><line x1="30" y1="27" x2="64" y2="27"/><polygon points="75,13 86,24 75,35 64,24"/>`),
 erTile('Discriminator','dashed underline',`<ellipse cx="48" cy="24" rx="33" ry="15.5"/><text x="48" y="25" class="db-sym-text">dep_no</text><line x1="31" y1="30.5" x2="65" y2="30.5" class="db-sym-disc"/>`),
].join('');
const crowsFootSymbols=():string=>[
 erTile('Exactly one','1..1',`<line x1="12" y1="24" x2="82" y2="24"/><line x1="65" y1="13" x2="65" y2="35"/><line x1="73" y1="13" x2="73" y2="35"/><line x1="82" y1="10" x2="82" y2="38" class="db-sym-edge"/>`),
 erTile('Zero or one','0..1',`<line x1="12" y1="24" x2="82" y2="24"/><circle cx="62" cy="24" r="5.5"/><line x1="74" y1="13" x2="74" y2="35"/><line x1="82" y1="10" x2="82" y2="38" class="db-sym-edge"/>`),
 erTile('One or many','1..N',`<line x1="12" y1="24" x2="82" y2="24"/><line x1="64" y1="13" x2="64" y2="35"/><path d="M69 24L82 14M69 24L82 34"/><line x1="82" y1="10" x2="82" y2="38" class="db-sym-edge"/>`),
 erTile('Zero or many','0..N',`<line x1="12" y1="24" x2="82" y2="24"/><circle cx="60" cy="24" r="5.5"/><path d="M69 24L82 14M69 24L82 34"/><line x1="82" y1="10" x2="82" y2="38" class="db-sym-edge"/>`),
].join('');
const esc=(v:unknown)=>String(v??'NULL').replace(/&/g,'&amp;').replace(/</g,'&lt;');
const table=(title:string,cols:string[],rows:unknown[][],active=-1)=>`<div><strong class="db-table-title">${title}</strong><table><thead><tr>${cols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((r,i)=>`<tr class="${i===active?'db-active':''}">${r.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const node=(name:string,detail:string,active=false)=>`<div class="db-node ${active?'db-active':''}"><b>${name}</b><span>${detail}</span></div>`;
export function dbmsFrame(kind:string,step:number,option='left'):{html:string;caption:string}{
 if(kind==='db-index-scan'){
  const phase=step%9, scanned=Math.min(phase+1,8),ids=[17,5,63,28,91,12,36,42];
  return {html:`<div class="db-two"><div>${table('Table scan · '+scanned+' / 8 rows checked',['row','employee id'],ids.map((id,i)=>[i+1,id]),scanned-1)}</div><div><strong class="db-table-title">Indexed lookup · employee_id = 42</strong><div class="db-flow">${node('Index root','42 selects this leaf',phase===0)}</div><div class="db-flow">${node('Index leaf','42 → row 8',phase===1)}</div><div class="db-flow">${node('Table row 8','employee 42 found',phase>=2)}</div></div></div>`,caption:phase<2?'Both seek the same row. The scan tests rows in storage order; the index follows a search path.':'The indexed lookup has found row 8 while the scan continues. This illustrative layout shows less work, not measured time: index pages and row fetches also cost I/O.'};
 }
 if(kind==='db-er')return {html:`<div class="db-flow">${node('Departments','PK dept_id')}<span>1 to 0..many</span>${node('Employees','PK id · FK dept_id')}</div><div class="db-flow">${node('Students','PK student_id')}<span>1 to many</span>${node('Enrollment','PK (student_id, course_id)')}<span>many to 1</span>${node('Courses','PK course_id')}</div>`,caption:'Foreign keys sit on the many side. Enrollment turns a many-to-many relationship into two one-to-many relationships.'};
 if(kind==='db-er-notation')return {html:`<div class="db-notation"><div class="db-notation-group"><div class="db-notation-heading">Chen notation</div><div class="db-notation-grid db-notation-chen">${chenSymbols()}</div></div><div class="db-notation-group"><div class="db-notation-heading">Crow's-foot line ends</div><div class="db-notation-grid db-notation-crow">${crowsFootSymbols()}</div></div></div>`,caption:'Read Chen shapes by outline style (single, double, dashed) and Crow\u2019s-foot line ends from inside out: optionality first (circle or bar), then multiplicity (bar or foot).'};
 if(kind==='db-join'){
  const k=['inner','left','right','full'].includes(option)?option:'left',c=examples.cases[k as 'left'];
  const input=step%6, employee=input<5?input+1:null, dept=[10,10,null,20,10,30][input];
  const output=c.rows.findIndex(r=>r[0]===employee); 
  return {html:`<div class="db-three">${table('Employees',['id','dept_id'],[[1,10],[2,10],[3,null],[4,20],[5,10]],input<5?input:-1)}${table('Departments',['dept_id','name'],[[10,'Engineering'],[20,'Sales'],[30,'Support']],[10,20,30].indexOf(dept as number))}${table(k.toUpperCase()+' result',['employee','department'],c.rows.map(r=>[r[1],r[2]]),output)}</div>`,caption:'Each result row is a matching pair or a preserved unmatched row. Repeated department matches are separate output rows; NULL is not a match key.'};
 }
 if(kind==='db-query-order'){
  const labels=[['FROM','5 employee rows'],['WHERE','4 assigned rows'],['GROUP BY','2 departments'],['HAVING','1 group with count ≥ 2'],['SELECT','dept_id 10, count 3']];
  return {html:`<div class="db-flow">${labels.map(([a,b],i)=>node(a,b,i===step%5)).join('<span aria-hidden="true">→</span>')}</div>${table('Result',['dept_id','count'],[[10,3]],step%5===4?0:-1)}`,caption:'A concrete pipeline: filter unassigned employees, group by department, retain groups with at least two employees.'};
 }
 if(kind==='db-normalization'){
  const i=step%3;
  const html=i===0?table('1NF: enrollment rows',['student','name','dept','department','course','grade'],[[1,'Ana',10,'Engineering','DB','A'],[1,'Ana',10,'Engineering','OS','B'],[2,'Ben',20,'Sales','DB','B']]):i===1?`<div class="db-two">${table('Student',['id','name','dept','department'],[[1,'Ana',10,'Engineering'],[2,'Ben',20,'Sales']])}${table('Enrollment',['student','course','grade'],[[1,'DB','A'],[1,'OS','B'],[2,'DB','B']])}</div>`:`<div class="db-three">${table('Student',['id','name','dept'],[[1,'Ana',10],[2,'Ben',20]])}${table('Department',['id','name'],[[10,'Engineering'],[20,'Sales']])}${table('Enrollment',['student','course','grade'],[[1,'DB','A'],[1,'OS','B'],[2,'DB','B']])}</div>`;
  return {html,caption:['1NF still repeats student and department facts across enrollments.','2NF removes student facts that depend on only part of the enrollment key.','3NF gives department names their own relation, removing that non-key dependency.'][i]};
 }
 if(kind==='db-anomalies'){
  const timelines:Record<string,string[][]>={lost:[['read 100',''],['','read 100'],['write 90',''],['','write 120: loses T1']],dirty:[['write 90 (uncommitted)',''],['','read 90'],['ROLLBACK to 100','']],repeat:[['read salary 80',''],['','write 90; COMMIT'],['read salary 90','']],phantom:[['query: 2 qualifying rows',''],['','INSERT qualifying row; COMMIT'],['same query: 3 rows','']]};
  const rows=timelines[option]||timelines.lost;
  return {html:table('Execution order',['T1','T2'],rows,step%rows.length),caption:'Read from top to bottom. The highlighted operation advances automatically; the complete timeline stays visible.'};
 }
 if(kind==='db-schedule'){
  const phase=step%6,hit=phase===3||phase===4;
  return {html:`${table('Interleaved schedule',['step','op','effect / conflict'],[[1,'r1(A)','reads A'],[2,'r2(B)','reads B (no conflict)'],[3,'w1(A)','writes A'],[4,'r2(A)','WR conflict: T1 → T2'],[5,'w2(A)','RW/WW conflict: T1 → T2'],[6,'w2(B)','writes B (no conflict)']],phase)}<div class="db-flow">${node('T1','reads/writes A first',hit)}<span>→</span>${node('T2','reads/writes A later',hit)}</div>`,caption:'T1 and T2 are interleaved (r2(B) runs between T1\u2019s ops), yet every conflict on A points T1 → T2. With no cycle, the schedule is equivalent to serial order T1, T2.'};
 }
 if(kind==='db-btree'){
  const i=step%4;
  return {html:`<div class="db-tree"><div>${node('Root separators','20 | 40',i===0)}</div><svg class="db-tree-links" viewBox="0 0 600 35" aria-hidden="true"><path d="M300 0V12M100 35V12H500V35M300 12V35"/></svg><div class="db-flow">${node('Leaf','5 | 10 | 15') }<span>→</span>${node('Leaf','20 | 25 | 35',i===1||i===2)}<span>→</span>${node('Leaf','40 | 45 | 50',i===3)}</div></div>`,caption:['Search range 25..45: separators route the start to the middle leaf.','Locate 25 in the leaf, rather than restarting at the root for every value.','Read 25 and 35, then follow the next-leaf link.','Read 40 and 45; stop before 50. Internal separators guide search, not extra data rows.'][i]};
 }
 throw new Error('Unknown DBMS figure: '+kind);
}
