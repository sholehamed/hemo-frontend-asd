import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const paths=['admission/admission-table.component.ts','admission/admission-picker.component.ts','admission/admission-dashboard.component.ts','admission/admission-his.component.ts','blood-bank/bank-inventory.component.html'];
for(const path of paths)test('R08 local grid '+path,()=>{
 const text=readFileSync(new URL('../src/app/features/'+path,import.meta.url),'utf8');
 assert.match(text,/<app-base\b[^>]*\[LocalRows\]/);
 assert.match(text,/<ng-template #Header>/);
 assert.match(text,/<ng-template #Body let-/);
 assert.doesNotMatch(text,/<(?:table|p-table)\b/i);
});
