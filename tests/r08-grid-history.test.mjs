import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const expected=[
  {
    "p": "admission/admission-review.component.html",
    "expr": "history()",
    "label": "سابقه پذیرش",
    "count": 5
  },
  {
    "p": "admission/admission-review.component.html",
    "expr": "reviews()",
    "label": "تاریخچه بررسی‌های پرونده",
    "count": 4
  },
  {
    "p": "blood-bank/bank-unit.component.html",
    "expr": "d.tests",
    "label": "نتایج آزمایش سازگاری",
    "count": 6
  },
  {
    "p": "blood-bank/bank-unit.component.html",
    "expr": "d.events",
    "label": "تاریخچه عملیات واحد خون",
    "count": 5
  },
  {
    "p": "quality/equipment-detail.component.html",
    "expr": "d.incidents",
    "label": "سوابق حوادث تجهیز",
    "count": 5
  },
  {
    "p": "quality/equipment-detail.component.html",
    "expr": "d.temperatures",
    "label": "سوابق ثبت دما",
    "count": 4
  },
  {
    "p": "quality/facility.component.ts",
    "expr": "form.history??[]",
    "label": "تاریخچه تغییرات اطلاعات مرکز",
    "count": 4
  },
  {
    "p": "transfusion/transfer-detail.component.html",
    "expr": "d.vitals",
    "label": "تاریخچه پایش علائم حیاتی",
    "count": 9
  },
  {
    "p": "hemovigilance/hv-detail.component.html",
    "expr": "d.vitals",
    "label": "علائم حیاتی ثبت‌شده",
    "count": 7
  },
  {
    "p": "blood-requests/request-detail.component.html",
    "expr": "d.history",
    "label": "تاریخچه تصمیم‌های درخواست",
    "count": 5
  }
];
for(const {p,expr,label,count} of expected)test('R08 history grid '+label,()=>{
 const text=readFileSync(new URL('../src/app/features/'+p,import.meta.url),'utf8');
 const block=[...text.matchAll(/<app-base\b[^>]*\[LocalRows\]="([^"]+)"[^>]*>[\s\S]*?<\/app-base>/g)].find(m=>m[1]===expr)?.[0];
 assert.ok(block,'LocalRows binding is missing');
 assert.ok(block.includes('[LocalColumnCount]="'+count+'"'));
 assert.ok(block.includes('LocalLabel="'+label+'"'));
 assert.match(block,/<ng-template #Header>/);
 assert.match(block,/<ng-template #Body let-/);
 assert.match(block,/LocalEmptyMessage="/);
});
