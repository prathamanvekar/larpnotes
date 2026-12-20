import examples from '../data/dbms-examples.json' with {type:'json'};
export const dbmsVisualTitles:Record<string,string>={'db-index-scan':'Find employee 42: scan or seek','db-er':'Relationships become foreign keys','db-query-order':'Rows become groups, then results','db-join':'Match rows, preserve unmatched rows','db-normalization':'Give each fact one home','db-schedule':'Conflicts determine the serial order','db-anomalies':'Two transactions, different anomalies','db-btree':'Find the leaf, then follow the range'};
const esc=(v:unknown)=>String(v??'NULL').replace(/&/g,'&amp;').replace(/</g,'&lt;');
const table=(title:string,cols:string[],rows:unknown[][],active=-1)=>`<div><strong class="db-table-title">${title}</strong><table><thead><tr>${cols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((r,i)=>`<tr class="${i===active?'db-active':''}">${r.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const node=(name:string,detail:string,active=false)=>`<div class="db-node ${active?'db-active':''}"><b>${name}</b><span>${detail}</span></div>`;
export function dbmsFrame(kind:string,step:number,option='left'):{html:string;caption:string}{
 if(kind==='db-index-scan'){
  const phase=step%9, scanned=Math.min(phase+1,8),ids=[17,5,63,28,91,12,36,42];
  return {html:`<div class="db-two"><div>${table('Table scan · '+scanned+' / 8 rows checked',['row','employee id'],ids.map((id,i)=>[i+1,id]),scanned-1)}</div><div><strong class="db-table-title">Indexed lookup · employee_id = 42</strong><div class="db-flow">${node('Index root','42 selects this leaf',phase===0)}</div><div class="db-flow">${node('Index leaf','42 → row 8',phase===1)}</div><div class="db-flow">${node('Table row 8','employee 42 found',phase>=2)}</div></div></div>`,caption:phase<2?'Both seek the same row. The scan tests rows in storage order; the index follows a search path.':'The indexed lookup has found row 8 while the scan continues. This illustrative layout shows less work, not measured time: index pages and row fetches also cost I/O.'};
 }
 if(kind==='db-er')return {html:`<div class="db-flow">${node('Departments','PK dept_id')}<span>1 to 0..many</span>${node('Employees','PK id · FK dept_id')}</div><div class="db-flow">${node('Students','PK student_id')}<span>1 to many</span>${node('Enrollment','PK (student_id, course_id)')}<span>many to 1</span>${node('Courses','PK course_id')}</div>`,caption:'Foreign keys sit on the many side. Enrollment turns a many-to-many relationship into two one-to-many relationships.'};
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
 if(kind==='db-schedule')return {html:`${table('Schedule',['step','operation'],[[1,'r1(A)'],[2,'w1(A)'],[3,'r2(A)'],[4,'w2(A)'],[5,'r2(B)'],[6,'w2(B)']],step%6)}<div class="db-flow">${node('T1','earlier access to A',true)}<span>→</span>${node('T2','conflicting later access')}</div>`,caption:'Only T1 → T2 exists. The acyclic graph admits serial order T1, T2; serializability does not require this schedule to be physically serial.'};
 if(kind==='db-btree'){
  const i=step%4;
  return {html:`<div class="db-tree"><div>${node('Root separators','20 | 40',i===0)}</div><svg class="db-tree-links" viewBox="0 0 600 35" aria-hidden="true"><path d="M300 0V12M100 35V12H500V35M300 12V35"/></svg><div class="db-flow">${node('Leaf','5 | 10 | 15') }<span>→</span>${node('Leaf','20 | 25 | 35',i===1||i===2)}<span>→</span>${node('Leaf','40 | 45 | 50',i===3)}</div></div>`,caption:['Search range 25..45: separators route the start to the middle leaf.','Locate 25 in the leaf, rather than restarting at the root for every value.','Read 25 and 35, then follow the next-leaf link.','Read 40 and 45; stop before 50. Internal separators guide search, not extra data rows.'][i]};
 }
 throw new Error('Unknown DBMS figure: '+kind);
}
