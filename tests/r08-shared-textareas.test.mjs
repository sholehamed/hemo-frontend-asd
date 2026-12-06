import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const files=[
 ['admission/admission-create.component.html',2],['admission/admission-detail.component.ts',2],
 ['admission/admission-review.component.html',1],['admission/patient-identity-edit.component.ts',1],
 ['blood-requests/request-form.component.html',9],['blood-requests/request-detail.component.html',4],
 ['blood-bank/bank-temperature.component.html',1],['blood-bank/bank-unit.component.html',2],
 ['blood-bank/bank-inventory.component.html',1],['blood-bank/bank-receive.component.html',1],
 ['transfusion/transfer-dispatch.component.html',1],['transfusion/transfer-detail.component.html',2],
 ['hemovigilance/hv-create.component.html',3],['hemovigilance/hv-detail.component.html',10],
 ['quality/equipment-detail.component.html',4],['quality/quality-detail.component.html',5],
 ['quality/quality-list.component.html',1],['quality/facility.component.ts',2]
];
for(const [path,count] of files)test('R08 shared textarea '+path,()=>{
 const template=readFileSync(new URL('../src/app/features/'+path,import.meta.url),'utf8');
 assert.doesNotMatch(template,/<textarea\b/i);
 assert.ok((template.match(/<app-input-textarea\b/g)||[]).length>=count);
});
