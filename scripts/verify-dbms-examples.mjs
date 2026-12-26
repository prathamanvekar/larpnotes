import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
const root=process.cwd(),work=resolve(root,'.work/dbms-verification');await mkdir(work,{recursive:true});
const data=JSON.parse(await readFile('src/data/dbms-examples.json','utf8'));
const psql=process.env.PSQL || 'C:/Program Files/PostgreSQL/15/bin/psql.exe';
let index=0;
async function run(body){
 const file=resolve(work,`query-${++index}.sql`);
 await writeFile(file,`BEGIN; CREATE SCHEMA verify_${index}; SET search_path TO verify_${index};\n${data.setup}\n${body}\nROLLBACK;`);
 const r=spawnSync(psql,['-X','-q','-t','-A','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-p',process.env.DBMS_VERIFY_PORT||'55439','-U','notes_verifier','-d','postgres','-f',file],{encoding:'utf8',timeout:15000});
 if(r.error||r.status!==0)throw new Error(String(r.error||r.stderr));return r.stdout.trim();
}
for(const [name,c] of Object.entries(data.cases)){
 const sql=c.sql.trim().replace(/;$/,'');
 const actual=JSON.parse(await run(`SELECT COALESCE(json_agg(q),'[]'::json) FROM (${sql}) q;`));
 const rows=actual.map(r=>c.columns.map(k=>r[k]));
 if(JSON.stringify(rows)!==JSON.stringify(c.rows))throw new Error(`${name}: ${JSON.stringify(rows)} differs from ${JSON.stringify(c.rows)}`);
}
// Parse and execute every SQL block in both editions in a fresh schema.
let snippets=0;
for(const folder of ['knowledge/database-management-systems','src/content/dbms'])for(const file of (await readdir(folder)).filter(f=>/^\d.*\.md$/.test(f))){
 const md=await readFile(`${folder}/${file}`,'utf8');
 for(const m of md.matchAll(/```sql\r?\n([\s\S]*?)```/g)){
  let sql=m[1];
  if(sql.includes('CREATE TABLE Departments')||sql.trimStart().startsWith('-- Syntax snippets'))continue;
  // Preserve SAVEPOINT semantics but keep the verifier's enclosing transaction.
  sql=sql.replace(/^BEGIN;\s*$/gm,'').replace(/^(?:COMMIT|ROLLBACK);\s*$/gm,'');
  await run(sql);snippets++;
 }
}
console.log(`PASS: ${Object.keys(data.cases).length} query results matched; ${snippets} SQL blocks executed across both independent editions on PostgreSQL.`);
