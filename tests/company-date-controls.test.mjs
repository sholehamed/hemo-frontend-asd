import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';

const root='src/app/features';
function files(dir){
 return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]);
}
test('calendar fields in HEMO use company DateInputComponent',()=>{
 const names=files(root).filter(p=>/\.component\.(html|ts)$/.test(p));
 const violations=[];
 let pickers=0;
 for(const path of names){
   const source=readFileSync(path,'utf8');
   pickers+=(source.match(/<app-date-input\b/g)||[]).length;
   for(const match of source.matchAll(/<label[^>]*>([^<]*)<input\b([^>]*)>/g)){
      const [,caption,attrs]=match;
      if(/(?:تاریخ|شمسی|مهلت اجرا|سررسید)/.test(caption)&&!/ساعت/.test(caption))violations.push(path+': '+caption);
   }
   for(const match of source.matchAll(/@case\(\s*['"]date['"]\s*\)\s*\{\s*<([\w-]+)\b/g)){
     if(match[1]!=='app-date-input')violations.push(path+': dynamic date field uses '+match[1]);
   }
   for(const match of source.matchAll(/<input\b([^>]*)>/g)){
     if(/\btype=["']date(?:time-local)?["']/.test(match[1]))violations.push(path+': native calendar');
   }
 }
 assert.deepEqual(violations,[]);
 assert.ok(pickers>=30,'Shared calendar coverage unexpectedly decreased: '+pickers);
});

test('HEMO operational templates do not reintroduce raw legacy input controls',()=>{
 const paths=files(root).filter(p=>/\\.component\\.(html|ts)$/.test(p)&&!p.includes('/login/'));
 const violations=[];
 for(const path of paths){const source=readFileSync(path,'utf8');for(const m of source.matchAll(/<(?:input|select|textarea)\\b[^>]*>/g)){if(!/\\b(?:pInputText|pTextarea)\\b/.test(m[0]))violations.push(path+': '+m[0]);}}
 assert.deepEqual(violations,[]);
});
