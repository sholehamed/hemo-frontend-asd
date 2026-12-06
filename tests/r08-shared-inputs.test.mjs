import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const files=[
 ['blood-requests/request-form',11,2],['blood-bank/bank-temperature',1,1],
 ['blood-bank/bank-unit',1,1],['blood-bank/bank-receive',0,2],
 ['transfusion/transfer-dispatch',2,0],['transfusion/transfer-detail',3,2],
 ['hemovigilance/hv-create',1,1],['hemovigilance/hv-detail',1,1],
 ['quality/equipment-detail',3,2],['quality/quality-detail',3,1],
 ['quality/quality-list',1,1]
];
for(const [path,numbers,times] of files)test('R08 shared inputs '+path,()=>{
 const template=readFileSync(new URL('../src/app/features/'+path+'.component.html',import.meta.url),'utf8');
 assert.doesNotMatch(template,/<input\b/i);
 assert.ok((template.match(/<app-input-number\b/g)||[]).length>=numbers);
 assert.ok((template.match(/<app-input-string\b[^>]*Direction="ltr"[^>]*\[maxlength\]="null"/g)||[]).length>=times);
});
