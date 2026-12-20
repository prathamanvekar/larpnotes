import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const root=process.cwd(), out=resolve(root,'.work/oop-examples');
await mkdir(out,{recursive:true});
const compiler=process.env.CXX || 'g++';
let compiled=0,executed=0;
for(const folder of ['knowledge/object-oriented-programming','src/content/oop']) {
 for(const file of (await readdir(resolve(root,folder))).filter(f=>/^\d.*\.md$/.test(f)).sort()) {
  const markdown=await readFile(resolve(root,folder,file),'utf8');
  for(const [index,match] of [...markdown.matchAll(/```cpp\r?\n([\s\S]*?)```/g)].entries()) {
   const code=match[1],stem=`${folder.startsWith('knowledge')?'offline':'website'}-${file.slice(0,-3)}-${index+1}`;
   const source=resolve(out,stem+'.cpp'),executable=resolve(out,stem+'.exe');
   await writeFile(source,code);
   const hasMain=/\bint\s+main\s*\(/.test(code);
   const args=['-std=c++17','-Wall','-Wextra','-Werror','-pedantic',source,...(hasMain?['-o',executable]:['-fsyntax-only'])];
   const compile=spawnSync(compiler,args,{encoding:'utf8',timeout:30000});
   if(compile.error || compile.status!==0)throw new Error(`${stem}: ${compile.error || compile.stderr}`);
   compiled++;
   if(hasMain) {
    const tail=markdown.slice(match.index+match[0].length);
    const expected=tail.match(/^\s*Expected output:\s*```text\r?\n([\s\S]*?)```/);
    if(!expected)throw new Error(`${stem}: runnable example needs an expected output block.`);
    const run=spawnSync(executable,[],{encoding:'utf8',timeout:5000});
    if(run.error || run.status!==0)throw new Error(`${stem}: execution failed: ${run.error || run.stderr}`);
    if(run.stdout.replace(/\r\n/g,'\n').trimEnd()!==expected[1].replace(/\r\n/g,'\n').trimEnd())throw new Error(`${stem}: expected ${JSON.stringify(expected[1])}; got ${JSON.stringify(run.stdout)}`);
    executed++;
   }
  }
 }
}
console.log(`PASS: ${compiled} independent C++17 snippets compile; ${executed} runnable examples match their expected output (${compiler}).`);
