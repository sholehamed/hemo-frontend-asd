import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {join,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../src/app/features/',import.meta.url));
function walk(dir){
 return readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
   const path=join(dir,e.name);
   return e.isDirectory()?walk(path):/\.component\.(html|ts)$/.test(e.name)?[path]:[];
 });
}
test('R08 HEMO feature grids use the shared local or external paging contract',()=>{
 let local=0,external=0;
 for(const path of walk(root)){
   const content=readFileSync(path,'utf8'),name=relative(root,path);
   assert.doesNotMatch(content,/<(?:table|p-table)\b/i,name+' contains a direct grid');
   for(const [tag] of content.matchAll(/<app-base\b(?:[^>"']|"[^"]*"|'[^']*')*>/g)){
     const isLocal=tag.includes('[LocalRows]'),isExternal=tag.includes('[ExternalPaging]');
     assert.ok(isLocal!==isExternal,name+' must select exactly one grid mode');
     if(isLocal){
       local++;
       assert.match(tag,/\[LocalColumnCount\]="[^"]+"/,name);
       assert.match(tag,/LocalLabel="[^"]+"/,name);
     }else{
       external++;
       assert.match(tag,/\[ExternalPaging\]="true"/,name);
       assert.match(tag,/\[ExternalPage\]="[^"]+"/,name);
       assert.match(tag,/\(ExternalPageChange\)="[^"]+"/,name);
     }
   }
 }
 assert.ok(local>=24,'Local grid audit baseline: '+local);
 assert.ok(external>=18,'External grid audit baseline: '+external);
});
