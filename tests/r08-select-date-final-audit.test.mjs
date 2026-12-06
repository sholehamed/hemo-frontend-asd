import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {join,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../src/app/',import.meta.url));
const scopes=['features','Projects','Shared/pages','Shared/SelectModal','Shared/layout','Shared/base','Shared/tree-base','shared/components'];
function walk(dir){
 return readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
   const path=join(dir,entry.name);
   return entry.isDirectory()?walk(path):[path];
 });
}
test('R08 page and layout selection and calendar controls use shared components',()=>{
 const all=scopes.flatMap(scope=>walk(join(root,scope))).filter(path=>/\.(html|ts)$/.test(path)&&!/\.spec\.ts$/.test(path));
 const counts={hemo:{dropdown:0,date:0},company:{dropdown:0,date:0}};
 const violations=[];
 for(const path of all){
   const source=readFileSync(path,'utf8').replace(/<!--[\s\S]*?-->/g,'');
   const name=relative(root,path);
   const count=name.startsWith('features/')?counts.hemo:counts.company;
   count.dropdown+=(source.match(/<app-dropdown\b/g)||[]).length;
   count.date+=(source.match(/<app-date-input\b/g)||[]).length;
   for(const [tag] of source.matchAll(/<(?:select|p-select|p-dropdown|p-multiselect|mat-select|p-calendar|p-datepicker|mat-datepicker)\b[^>]*>/gi)){
     violations.push(name+': '+tag);
   }
   for(const [tag] of source.matchAll(/<input\b[^>]*>/gi)){
     if(/\btype\s*=\s*['"](?:date|datetime-local)['"]|\[matDatepicker\]/i.test(tag))violations.push(name+': '+tag);
   }
 }
 assert.deepEqual(violations,[]);
 assert.ok(counts.hemo.dropdown>=77,'HEMO shared dropdown coverage: '+counts.hemo.dropdown);
 assert.ok(counts.hemo.date>=38,'HEMO shared date coverage: '+counts.hemo.date);
 // The fourth occurrence in CreateRole is inside an HTML comment, not an active control.
 assert.ok(counts.company.dropdown>=3,'Company shared dropdown coverage: '+counts.company.dropdown);
 assert.ok(counts.company.date>=6,'Company shared date coverage: '+counts.company.date);
});
