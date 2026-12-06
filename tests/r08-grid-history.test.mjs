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

// Projected Body templates have no inferred row type; keep typed map access in the owning component.
const typedLookups=[
  {
    "p": "blood-bank/bank-unit.component",
    "old": "{{statuses[e.newStatus]}}",
    "binding": "{{eventStatusLabel(e.newStatus)}}",
    "helper": "readonly eventStatusLabel=(status:UnitStatus):string=>UNIT_STATUS[status];"
  },
  {
    "p": "blood-requests/request-detail.component",
    "old": "{{status[h.newStatus]}}",
    "binding": "{{historyStatusLabel(h.newStatus)}}",
    "helper": "readonly historyStatusLabel=(status:RequestStatus):string=>REQUEST_STATUS_LABEL[status];"
  },
  {
    "p": "hemovigilance/hv-detail.component",
    "old": "{{phases[v.phase]}}",
    "binding": "{{vitalPhaseLabel(v.phase)}}",
    "helper": "readonly vitalPhaseLabel=(phase:VitalPhase):string=>PHASES[phase];"
  },
  {
    "p": "transfusion/transfer-detail.component",
    "old": "{{phaseLabels[v.phase]}}",
    "binding": "{{vitalPhaseLabel(v.phase)}}",
    "helper": "readonly vitalPhaseLabel=(phase:VitalPhase):string=>PHASES[phase];"
  }
];
for(const {p,old,binding,helper} of typedLookups)test('R08 typed history label '+p,()=>{
 const html=readFileSync(new URL('../src/app/features/'+p+'.html',import.meta.url),'utf8');
 const ts=readFileSync(new URL('../src/app/features/'+p+'.ts',import.meta.url),'utf8');
 assert.ok(html.includes(binding));
 assert.ok(!html.includes(old));
 assert.ok(ts.includes(helper));
});


test('R08 history print and wrapping rules are in the stylesheet compiled by Angular',()=>{
 const angular=JSON.parse(readFileSync(new URL('../angular.json',import.meta.url),'utf8'));
 const options=angular.projects['sakai-ng'].architect.build.options;
 assert.ok(options.styles.includes('src/styles.scss'));
 const entry=readFileSync(new URL('../src/styles.scss',import.meta.url),'utf8');
 assert.ok(entry.includes("@use './assets/hemo/hemo-pages'"));
 const active=readFileSync(new URL('../src/assets/hemo/_hemo-pages.scss',import.meta.url),'utf8');
 assert.match(active,/\.hemo-page \.base-local-scroll \.base-history-text\s*\{/);
 assert.match(active,/\.hemo-page \.print-target \.base-local-scroll table\s*\{\s*min-width: 0 !important/);
 assert.match(active,/\.hemo-page \.print-target \.base-local-scroll \.p-datatable-table-container\s*\{\s*overflow: visible !important/);
});
