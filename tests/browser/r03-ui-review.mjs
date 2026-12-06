import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const base='http://127.0.0.1:18002';
const chunks=[];
for await(const chunk of process.stdin)chunks.push(chunk);
const input=Buffer.concat(chunks);
const sessions=JSON.parse(input.toString('utf8'));
const existing=spawnSync(process.execPath,[fileURLToPath(new URL('./r03-live-browser.mjs',import.meta.url))],{input,encoding:'utf8',timeout:120000,env:{...process.env,HEMO_UI_FIXTURE_HANDOFF:'1'}});
if(existing.status!==0||!existing.stdout?.includes('R03_BROWSER_PASS')){
  // Only report the safe scenario name, never raw errors/headers/token/DOM.
  const stage=existing.stderr?.match(/R03 browser failed at ([a-z0-9-]+)/)?.[1]??'unknown';
  const passed=(existing.stdout??'').split('\n').filter(line=>/^PASS [a-zA-Z0-9 -]+$/.test(line));
  for(const line of passed)console.log(line);
  console.error('R03 baseline browser failed at '+stage);process.exit(1);
}
const baselineLines=existing.stdout.split('\n');
const fixtureLine=baselineLines.find(line=>line.startsWith('R03_FIXTURE '));
const fixture=fixtureLine?JSON.parse(fixtureLine.slice('R03_FIXTURE '.length)):null;
assert.ok(fixture&&/^[0-9a-f-]{36}$/i.test(fixture.id)&&/^FIX-BROWSER-\d+$/.test(fixture.his),'Missing synthetic fixture handoff');
// Do not print the handoff in CI logs.
console.log(baselineLines.filter(line=>!line.startsWith('R03_FIXTURE ')).join('\n'));
const browser=await chromium.launch({headless:true});
const contexts=[];
let scenario='startup';
async function open(name,width){
  const context=await browser.newContext({viewport:{width,height:900}});
  contexts.push(context);
  await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
  await context.addInitScript(({token,role})=>{
    if(location.origin!=='http://127.0.0.1:18002')return;
    sessionStorage.setItem('Token',token);
    sessionStorage.setItem('UserRole',String(role));
    sessionStorage.setItem('userRole',String(role));
    sessionStorage.setItem('firstName','Synthetic');
    sessionStorage.setItem('lastName','Browser');
  },sessions[name]);
  const page=await context.newPage();page.setDefaultTimeout(20000);
  return page;
}
async function visible(page,selector){await page.locator(selector).first().waitFor({state:'visible'});}
async function scoped(page){
  await visible(page,'.router-outlet.hemo-page');
  assert.equal(await page.locator('.router-outlet.hemo-page').evaluate(e=>getComputedStyle(e).direction),'rtl');
  assert.equal(await page.locator('html').getAttribute('lang'),'fa');
}
async function fits(page){
  const root=page.locator('.router-outlet.hemo-page');
  // Sakai animates its main-container margin on desktop/mobile changes.
  // Wait for the actual layout to satisfy the same limits, not an arbitrary sleep.
  try {
    await page.waitForFunction(()=>{
      const e=document.querySelector('.router-outlet.hemo-page');
      if(!e)return false;
      const r=e.getBoundingClientRect();
      return e.clientWidth>0&&r.width<=innerWidth+1&&e.scrollWidth<=e.clientWidth+2;
    },null,{timeout:5000});
  } catch {
    // Geometry and fixed element names only; no patient content, values or URLs.
    const sizes=await root.evaluate(e=>({
      width:e.clientWidth,scroll:e.scrollWidth,rect:Math.round(e.getBoundingClientRect().width),viewport:innerWidth,
      overflow:[...e.querySelectorAll('app-wristband,app-patient-identity-edit,p-panel,.p-panel-content,.grid,input,textarea,svg')].filter(n=>n.scrollWidth>n.clientWidth+2||n.getBoundingClientRect().width>e.clientWidth+2).slice(0,12).map(n=>({tag:n.tagName.toLowerCase(),width:Math.round(n.getBoundingClientRect().width),scroll:n.scrollWidth,client:n.clientWidth}))
    }));
    // Use a machine-readable, non-sensitive suffix that the backend harness retains.
    scenario+='-w'+sizes.width+'-s'+sizes.scroll+'-r'+sizes.rect+'-v'+sizes.viewport;
    console.error('R03 layout geometry '+JSON.stringify(sizes));
    throw new Error('Page content overflows horizontally');
  }
  const bounds=await root.evaluate(e=>({width:e.clientWidth,scroll:e.scrollWidth,rect:e.getBoundingClientRect().width,viewport:innerWidth}));
  assert.ok(bounds.width>0&&bounds.rect<=bounds.viewport+1,'Page wider than viewport');
  assert.ok(bounds.scroll<=bounds.width+2,'Page content overflows horizontally');
}
async function shot(page,name){
  if(process.env.HEMO_UI_SCREENSHOTS)await page.screenshot({path:join(process.env.HEMO_UI_SCREENSHOTS,name+'.png'),fullPage:true,animations:'disabled'});
}
try{
  scenario='mobile-dashboard';
  const manager=await open('hemo.dashboard.manager',390);
  await manager.goto(base+'/hemo/dashboard');
  await scoped(manager);
  await visible(manager,'[data-module="quality"] .dashboard-metric strong');
  assert.equal(await manager.locator('.module-panel').count(),7);
  assert.equal(await manager.locator('.module-panel').first().evaluate(e=>getComputedStyle(e).borderTopStyle),'solid');
  await fits(manager);await shot(manager,'dashboard-mobile');
  console.log('PASS mobile RTL dashboard and seven sections');
  scenario='desktop-dashboard-dark';
  await manager.setViewportSize({width:1440,height:960});
  await manager.locator('.layout-config-menu > button').first().click();
  await manager.locator('html.app-dark').waitFor({state:'attached'});
  assert.equal(await manager.locator('.module-panel').first().evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(32, 43, 56)');
  scenario='desktop-dashboard-dark-header';
  const header=manager.locator('.dashboard-header');
  assert.equal(await header.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(32, 43, 56)');
  assert.equal(await header.locator('h1').evaluate(e=>getComputedStyle(e).color),'rgb(231, 238, 247)');
  scenario='desktop-dashboard-dark-metric';
  const metricColors=await manager.locator('.dashboard-metric:not(.attention)').first().evaluate(e=>({background:getComputedStyle(e).backgroundColor,color:getComputedStyle(e).color}));
  assert.deepEqual(metricColors,{background:'rgb(24, 34, 47)',color:'rgb(231, 238, 247)'});
  assert.equal(await manager.locator('.dashboard-metric:not(.attention) strong').first().evaluate(e=>getComputedStyle(e).color),'rgb(163, 208, 255)');
  scenario='desktop-dashboard-section-navigation';
  assert.equal(await manager.locator('.section-nav button').count(),7);
  await manager.locator('.section-nav button').last().click();
  assert.equal(await manager.evaluate(()=>document.activeElement?.getAttribute('data-module')),'quality');
  await fits(manager);await shot(manager,'dashboard-desktop-dark');
  console.log('PASS desktop dark scoped theme');
  scenario='mobile-admission-form';
  const admission=await open('hemo.admission',390);
  await admission.goto(base+'/admission/new');
  scenario='mobile-admission-scope';
  await scoped(admission);
  const form=admission.locator('app-admission-create .company-admission-pilot form');
  scenario='mobile-admission-fields-ready';
  await form.locator('[data-testid="admission-hisNumber"] input').waitFor({state:'visible'});
  scenario='mobile-admission-grid';
  assert.equal(await form.locator('.admission-fields').evaluate(e=>getComputedStyle(e).display),'grid');
  scenario='mobile-admission-full-width';
  assert.ok(await form.locator('.admission-fields > div').first().evaluate(e=>e.getBoundingClientRect().width>=e.parentElement.clientWidth-2),'Expected full-width field on mobile');
  scenario='mobile-admission-shared-inputs';
  assert.ok(await form.locator('app-input-string').count()>5,'Company shared input missing');
  scenario='mobile-admission-dropdowns';
  // The company shell also contains a role selector (app-dropdown).
  // Four direct dropdowns remain; the fifth is the lazy catalog picker.
  assert.equal(await form.locator('app-dropdown').count(),4,'Company dropdown missing');
  scenario='mobile-admission-type-catalog';
  const typePicker=form.getByTestId('admission-type-picker');
  await typePicker.getByRole('button',{name:'انتخاب نوع پذیرش',exact:true}).waitFor();
  const typeLookup=admission.waitForResponse(r=>new URL(r.url()).pathname==='/Identity/HemoMasterData/AdmissionTypeLookup'&&r.request().method()==='POST');
  await typePicker.getByRole('button',{name:'انتخاب نوع پذیرش',exact:true}).click();
  const typeResponse=await typeLookup;
  assert.equal(typeResponse.status(),200);
  assert.ok((await typeResponse.json()).data.some(x=>x.name==='بستری'));
  await typePicker.locator('app-dropdown').getByRole('combobox').click();
  await admission.getByRole('option',{name:'بستری',exact:true}).click();
  await typePicker.getByRole('button',{name:'تأیید انتخاب',exact:true}).click();
  await form.locator('small').filter({hasText:'بستری'}).first().waitFor();
  console.log('PASS admission type catalog uses company dropdown and live lookup');
  scenario='mobile-admission-alert-metadata';
  await form.getByTestId('alert-note-allergy').waitFor();
  assert.ok((await form.getByTestId('alert-note-allergy').textContent()).includes('Synthetic local label'));
  for(const field of ['allergy','alloantibody','leukoreduced','irradiated']){
    const note=form.getByTestId('alert-note-'+field);
    await note.waitFor();
    assert.equal(await note.locator('..').locator('app-checkbox').count(),1);
  }
  console.log('PASS scoped alert metadata preserves four clinical checkboxes');
  scenario='mobile-admission-date-picker';
  const birthPicker=form.getByTestId('admission-birthDate');
  assert.equal(await birthPicker.count(),1,'Company date picker missing');
  await birthPicker.locator('input').click();
  await visible(admission,'mat-calendar');
  await admission.locator('mat-calendar .mat-calendar-body-cell:not([disabled])').first().click();
  assert.ok((await birthPicker.locator('input').inputValue()).length>0);
  await birthPicker.getByRole('button',{name:'انتخاب تاریخ تولد',exact:true}).click();
  await visible(admission,'mat-calendar');
  await admission.locator('mat-calendar .mat-calendar-body-cell:not([disabled])').nth(1).click();
  assert.ok((await birthPicker.locator('input').inputValue()).length>0);
  console.log('PASS admission shared date picker opens from field and calendar button');
  scenario='mobile-admission-panels';
  assert.ok(await form.locator('p-panel').count()>=3,'Company panel missing');
  scenario='mobile-admission-submit-size';
  const submit=form.locator('button[type="submit"]');
  assert.equal(await submit.count(),1);
  assert.ok(await submit.evaluate(e=>e.getBoundingClientRect().height>=44));
  scenario='mobile-admission-overflow';
  await fits(admission);
  scenario='mobile-admission-screenshot';
  await shot(admission,'admission-mobile');
  await admission.setViewportSize({width:1440,height:960});
  scenario='desktop-admission-overflow';
  await fits(admission);
  scenario='desktop-admission-screenshot';
  await shot(admission,'admission-desktop');
  await admission.setViewportSize({width:390,height:900});
  console.log('PASS mobile company form grid and controls');
  scenario='mobile-table';
  await admission.goto(base+'/admission/list');
  await scoped(admission);await visible(admission,'.company-admission-pilot app-base [data-testid="admission-result-row"]');
  assert.equal(await admission.locator('.company-admission-pilot .table-wrap').evaluate(e=>getComputedStyle(e).overflowX),'auto');
  const list=admission.locator('.company-admission-pilot');
  scenario='mobile-table-base';
  assert.equal(await list.locator('app-base p-table').count(),1,'Company BaseComponent missing');
  scenario='mobile-table-dropdowns';
  assert.equal(await list.locator('app-dropdown').count(),4,'Company filter dropdown missing');
  scenario='r08-grid-mobile-style';
  const r08ListHeader=list.locator('app-base .p-datatable-table thead th').first();
  assert.equal(await r08ListHeader.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(245, 247, 250)');
  assert.equal(await r08ListHeader.evaluate(e=>getComputedStyle(e).paddingInlineStart),'8px');
  const r08ListContainer=list.locator('app-base .p-datatable-table-container');
  assert.equal(await r08ListContainer.evaluate(e=>getComputedStyle(e).overscrollBehaviorInline),'contain');
  scenario='mobile-table-overflow';
  await fits(admission);await shot(admission,'admission-list-mobile');
  await admission.setViewportSize({width:1440,height:960});
  await fits(admission);await shot(admission,'admission-list-desktop');
  scenario='r08-grid-dark-toggle';
  await admission.locator('.layout-config-menu > button').first().click();
  await admission.locator('html.app-dark').waitFor({state:'attached'});
  // LayoutService changes the root class inside startViewTransition; PrimeNG also
  // transitions cell colors. Wait for the actual computed result, not just the class.
  scenario='r08-grid-dark-colors';
  const r08GridColorSelector='.company-admission-pilot app-base .p-datatable-table thead th';
  async function r08WaitGridColors(background,color){
    try{
      await admission.waitForFunction(({selector,background,color})=>{
        const element=document.querySelector(selector);
        if(!element)return false;
        const style=getComputedStyle(element);
        return style.backgroundColor===background&&style.color===color;
      },{selector:r08GridColorSelector,background,color},{timeout:5000});
    }catch{
      // Only fixed visual CSS properties, never patient data or raw DOM.
      const colors=await r08ListHeader.evaluate(e=>{const s=getComputedStyle(e);return [s.backgroundColor,s.color];});
      scenario+='-bg'+colors[0].replace(/[^0-9]/g,'-')+'-fg'+colors[1].replace(/[^0-9]/g,'-');
      throw new Error('Grid colors did not settle');
    }
  }
  await r08WaitGridColors('rgb(24, 34, 47)','rgb(231, 238, 247)');
  assert.equal(await r08ListHeader.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(24, 34, 47)');
  assert.equal(await r08ListHeader.evaluate(e=>getComputedStyle(e).color),'rgb(231, 238, 247)');
  scenario='r08-grid-dark-layout';
  await fits(admission);await shot(admission,'admission-list-desktop-dark');
  scenario='r08-grid-light-restore';
  await admission.locator('.layout-config-menu > button').first().click();
  await admission.locator('html.app-dark').waitFor({state:'detached'});
  await r08WaitGridColors('rgb(245, 247, 250)','rgb(38, 51, 71)');
  console.log('PASS HEMO grid light and dark styling and mobile scroll');
  console.log('PASS table scroll contained within mobile layout');
  scenario='print-wristband-fixture-search';
  await admission.locator('[data-testid="admission-search"] input').fill(fixture.his);
  const search=admission.waitForResponse(r=>new URL(r.url()).pathname==='/Identity/PatientAdmission/BindPaging'&&r.request().method()==='POST'&&r.request().postDataJSON()?.search===fixture.his);
  await admission.getByTestId('admission-search-submit').click();
  const searchResponse=await search;
  assert.equal(searchResponse.status(),200);
  assert.ok((await searchResponse.json()).data.some(row=>row.guid===fixture.id));
  scenario='r08-csv-button';
  await admission.locator('app-base a[href="/admission/detail/'+fixture.id+'"]').waitFor({state:'visible'});
  const r08CsvButton=admission.getByTestId('admission-export-csv');
  await r08CsvButton.waitFor({state:'visible'});
  scenario='r08-csv-api-request';
  const r08CsvResponseWait=admission.waitForResponse(r=>new URL(r.url()).pathname==='/Identity/PatientAdmission/BindPaging'&&r.request().method()==='POST').catch(()=>null);
  const r08CsvDownloadWait=admission.waitForEvent('download').catch(()=>null);
  await r08CsvButton.click();
  const r08CsvResponse=await r08CsvResponseWait;
  assert.ok(r08CsvResponse);
  scenario='r08-csv-api-filter';
  assert.equal(r08CsvResponse.request().postDataJSON()?.pageSize,100);
  assert.equal(r08CsvResponse.request().postDataJSON()?.search,fixture.his);
  scenario='r08-csv-api-status';
  assert.equal(r08CsvResponse.status(),200);
  scenario='r08-csv-download';
  const r08Csv=await r08CsvDownloadWait;
  assert.ok(r08Csv);
  try{
    scenario='r08-csv-file-name';
    assert.equal(r08Csv.suggestedFilename(),'hemo-admission.csv');
    const r08CsvStream=await r08Csv.createReadStream();
    const r08CsvChunks=[];
    for await(const chunk of r08CsvStream)r08CsvChunks.push(chunk);
    const r08CsvText=Buffer.concat(r08CsvChunks).toString('utf8');
    scenario='r08-csv-file-header';
    assert.ok(r08CsvText.startsWith('\uFEFF'));
    assert.equal(r08CsvText.split('\r\n')[0],'\uFEFF"نام","نام خانوادگی","شناسه","شماره پرونده","بخش","تخت","گروه خونی","وضعیت هویت","تاریخ پذیرش"');
    scenario='r08-csv-file-row';
    assert.ok(r08CsvText.includes('"'+fixture.his+'"'));
  }finally{await r08Csv.delete();}
  console.log('PASS filtered admission CSV download and UTF-8 header');
  scenario='print-wristband-fixture-link';
  const detail=admission.locator('app-base a[href="/admission/detail/'+fixture.id+'"]');
  await detail.waitFor({state:'visible'});
  const detailResponse=admission.waitForResponse(r=>new URL(r.url()).pathname==='/Identity/PatientAdmission/'+fixture.id&&r.request().method()==='GET');
  await detail.click();
  scenario='print-wristband-detail-http';
  const response=await detailResponse;
  assert.equal(response.status(),200);
  const record=await response.json();
  assert.equal(record.guid,fixture.id);
  scenario='print-wristband-server-code';
  assert.match(record.wristbandCode,/^HEMO-[0-9A-F]{32}$/);
  scenario='print-wristband-detail-route';
  await admission.waitForURL('**/admission/detail/'+fixture.id);
  await visible(admission,'app-wristband .wristband');
  scenario='print-wristband-render-ready';
  await admission.waitForFunction(()=>{
    const button=document.querySelector('[data-testid="wristband-print"]');
    const bars=document.querySelectorAll('app-wristband .wristband svg g rect');
    return button instanceof HTMLButtonElement&&!button.disabled&&bars.length>5;
  });
  scenario='print-wristband-barcode-visible';
  await visible(admission,'app-wristband .wristband svg');
  assert.ok(await admission.locator('app-wristband .wristband svg g rect').first().evaluate(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility==='visible';}));
  scenario='print-wristband-desktop-overflow';
  await fits(admission);await shot(admission,'admission-detail-desktop');
  await admission.setViewportSize({width:390,height:900});
  scenario='print-wristband-mobile-overflow';
  await fits(admission);
  scenario='print-wristband-mobile-barcode';
  assert.ok(await admission.locator('app-wristband .wristband svg g rect').first().evaluate(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility==='visible';}));
  await shot(admission,'admission-detail-mobile');
  await admission.emulateMedia({media:'print'});
  scenario='print-wristband-hide-company-layout';
  assert.equal(await admission.locator('.layout-topbar').evaluate(e=>getComputedStyle(e).visibility),'hidden');
  scenario='print-wristband-visible-target';
  assert.equal(await admission.locator('.wristband').evaluate(e=>getComputedStyle(e).visibility),'visible');
  scenario='print-wristband-visible-barcode';
  assert.equal(await admission.locator('app-wristband .wristband svg g rect').first().evaluate(e=>getComputedStyle(e).visibility),'visible');
  scenario='print-wristband-hide-other-patient-data';
  assert.equal(await admission.locator('.company-admission-pilot h1').first().evaluate(e=>getComputedStyle(e).visibility),'hidden');
  await admission.emulateMedia({media:'screen'});
  console.log('PASS wristband print isolation');
  // A synthetic, nonclinical DOM fixture verifies print flow independently of real wristband isolation.
  scenario='multi-section-report-print';
  await manager.evaluate(()=>{
    const root=document.querySelector('.router-outlet.hemo-page');
    const fixture=document.createElement('div');fixture.id='synthetic-print-fixture';
    fixture.innerHTML='<section class="print-target" style="min-height:80px">Synthetic A</section><div class="no-print">Hidden action</div><section class="print-target" style="min-height:80px">Synthetic B</section>';
    root.appendChild(fixture);
  });
  await manager.emulateMedia({media:'print'});
  const report=manager.locator('#synthetic-print-fixture');
  const sections=await report.locator('.print-target').evaluateAll(nodes=>nodes.map(e=>({position:getComputedStyle(e).position,visibility:getComputedStyle(e).visibility,top:e.getBoundingClientRect().top,bottom:e.getBoundingClientRect().bottom})));
  assert.equal(sections.length,2);
  assert.ok(sections.every(e=>e.position==='static'&&e.visibility==='visible'));
  assert.ok(sections[1].top>=sections[0].bottom-1,'Report sections overlap');
  assert.equal(await report.locator('.no-print').evaluate(e=>getComputedStyle(e).display),'none');
  await manager.emulateMedia({media:'screen'});
  await report.evaluate(e=>e.remove());
  console.log('PASS synthetic multi-section report print flow');
  // R05 runs against the pinned backend's opt-in synthetic master data.
  scenario='r05-manager-page';
  const master=await open('hemo.admin',1440);
  const api='/Identity/HemoMasterData';
  const listed=master.waitForResponse(r=>new URL(r.url()).pathname===api+'/PhysicianList'&&r.request().method()==='POST');
  await master.goto(base+'/hemo/master-data/physicians');
  await scoped(master);
  const listResponse=await listed;assert.equal(listResponse.status(),200);
  const profile=(await listResponse.json()).data.find(x=>x.medicalCouncilNumber==='DEMO-R05-DOCTOR');
  assert.ok(profile?.selectable);
  const doctorRow=master.locator('app-base tr').filter({hasText:'DEMO-R05-DOCTOR'});
  await doctorRow.waitFor({state:'visible'});
  await fits(master);await shot(master,'physician-management-desktop');
  await master.setViewportSize({width:390,height:900});await fits(master);await shot(master,'physician-management-mobile');
  scenario='r05-manager-edit';
  await doctorRow.getByRole('button',{name:'ویرایش',exact:true}).click();
  const specialty=master.getByTestId('physician-specialty').locator('input');
  await specialty.fill('Synthetic browser R05');
  master.once('dialog',dialog=>dialog.accept());
  const edited=master.waitForResponse(r=>new URL(r.url()).pathname===api+'/PhysicianEdit'&&r.request().method()==='POST');
  const refreshed=master.waitForResponse(r=>new URL(r.url()).pathname===api+'/PhysicianList'&&r.request().method()==='POST');
  await master.getByRole('button',{name:'ذخیره',exact:true}).click();
  const editedResponse=await edited;
  assert.equal(editedResponse.status(),204);
  assert.equal(editedResponse.request().postDataJSON().version,profile.version);
  assert.equal(editedResponse.request().postDataJSON().guid,profile.guid);
  assert.equal((await (await refreshed).json()).data.find(x=>x.guid===profile.guid).specialty,'Synthetic browser R05');
  await doctorRow.getByText('Synthetic browser R05',{exact:true}).waitFor();
  console.log('PASS R05 real physician management and versioned edit');

  scenario='r05-admission-physician-lookup';
  await admission.goto(base+'/admission/detail/'+fixture.id);
  const picker=admission.locator('app-physician-picker');
  await picker.getByRole('button',{name:'انتخاب از فهرست پزشکان'}).waitFor();
  const lookup=admission.waitForResponse(r=>new URL(r.url()).pathname===api+'/PhysicianLookup'&&r.request().method()==='POST');
  await picker.getByRole('button',{name:'انتخاب از فهرست پزشکان'}).click();
  const lookupResponse=await lookup;assert.equal(lookupResponse.status(),200);
  const chosen=(await lookupResponse.json()).data.find(x=>x.userGuid===profile.userGuid);
  assert.ok(chosen);
  await picker.locator('app-dropdown').getByRole('combobox').click();
  await admission.getByRole('option').filter({hasText:'DEMO-R05-DOCTOR'}).click();
  await picker.getByRole('button',{name:'انتخاب پزشک',exact:true}).click();
  assert.equal(await admission.getByTestId('detail-physician').locator('input').inputValue(),chosen.name);
  scenario='r05-admission-physician-save';
  const updated=admission.waitForResponse(r=>new URL(r.url()).pathname==='/Identity/PatientAdmission'&&r.request().method()==='PUT');
  const reloaded=admission.waitForResponse(r=>new URL(r.url()).pathname==='/Identity/PatientAdmission/'+fixture.id&&r.request().method()==='GET');
  await admission.getByRole('button',{name:'ذخیره تغییرات'}).click();
  const updatedResponse=await updated;assert.equal(updatedResponse.status(),204);
  assert.equal(updatedResponse.request().postDataJSON().physicianUserGuid,chosen.userGuid);
  const linked=await (await reloaded).json();
  assert.equal(linked.physicianUserGuid,chosen.userGuid);
  assert.equal(linked.physician,chosen.name);
  console.log('PASS R05 admission physician linkage persisted over HTTP');
  scenario='r05-viewer-denied-management';
  const viewer=await open('hemo.viewer',390);
  await viewer.goto(base+'/hemo/master-data/physicians');
  await viewer.waitForURL('**/auth/forbidden');
  assert.equal(await viewer.locator('app-base').count(),0);
  console.log('PASS R05 viewer denied physician management');

  scenario='r05-care-manager-page';
  await master.setViewportSize({width:1440,height:960});
  const careResponse=(page,endpoint,method='POST',filter=()=>true)=>page.waitForResponse(r=>new URL(r.url()).pathname===api+'/'+endpoint&&r.request().method()===method&&filter(r.request().postDataJSON()));
  const wardListed=careResponse(master,'CareLocationList','POST',b=>b?.kind==='Ward');
  await master.goto(base+'/hemo/master-data/care-locations');
  await scoped(master);
  const wards=await wardListed;assert.equal(wards.status(),200);
  const ward=(await wards.json()).data.find(x=>x.name==='بخش آموزشی R05');
  assert.ok(ward?.selectable);
  await master.locator('app-base tr').filter({hasText:ward.name}).waitFor();
  await fits(master);await shot(master,'care-location-management-desktop');
  await master.setViewportSize({width:390,height:900});await fits(master);await shot(master,'care-location-management-mobile');
  await master.setViewportSize({width:1440,height:960});
  async function kind(label,value){
    const stage=scenario;
    const combo=master.getByTestId('care-location-kind').getByRole('combobox');
    scenario=stage+'-dropdown-ready';
    // Wait for the page state, not for unrelated listboxes or a trial click.
    const results=master.getByTestId('care-location-results');
    await results.locator('xpath=self::*[@aria-busy="false"]').waitFor({state:'visible'});
    // Use the accessible keyboard opening action rather than a click that toggles
    // an overlay while its previous hide transition is still completing.
    scenario=stage+'-dropdown-closed';
    if(await combo.getAttribute('aria-expanded')==='true')await combo.press('Escape');
    await master.locator('[data-testid="care-location-kind"] [role="combobox"][aria-expanded="false"]').waitFor({state:'visible'});
    await master.getByRole('listbox').waitFor({state:'hidden'});
    scenario=stage+'-dropdown-open';
    await combo.focus();
    await combo.press('ArrowDown');
    await master.locator('[data-testid="care-location-kind"] [role="combobox"][aria-expanded="true"]').waitFor({state:'visible'});
    scenario=stage+'-option-ready';
    const option=master.getByRole('listbox').getByRole('option',{name:label,exact:true});
    await option.waitFor({state:'visible'});
    scenario=stage+'-lookup';
    // Attach both rejection handlers immediately so closing a page cannot mask a click failure.
    const [response]=await Promise.all([
      careResponse(master,'CareLocationList','POST',b=>b?.kind===value),
      option.click()
    ]);
    assert.equal(response.status(),200);
    scenario=stage+'-render-results';
    const result=await response.json();
    const rendered=master.locator('[data-testid="care-location-results"][data-care-kind="'+value+'"][aria-busy="false"]');
    await rendered.waitFor({state:'visible'});
    scenario=stage+'-render-heading';
    await rendered.getByRole('heading',{name:'فهرست '+label,exact:true}).waitFor({state:'visible'});
    // If the actual dropdown is still open, dismiss it with the keyboard as a user would.
    scenario=stage+'-close-overlay';
    if(await combo.getAttribute('aria-expanded')==='true')await combo.press('Escape');
    await master.locator('[data-testid="care-location-kind"] [role="combobox"][aria-expanded="false"]').waitFor({state:'visible'});
    await master.getByRole('listbox').waitFor({state:'hidden'});
    scenario=stage;
    return result;
  }
  async function createLocation(kindLabel,kindValue,parentKind,parentLabel,parentGuid,name){
    await master.getByRole('button',{name:'ثبت '+kindLabel,exact:true}).click();
    const editor=master.locator('app-care-location-picker');
    const parentListed=careResponse(master,'CareLocationList','POST',b=>b?.kind===parentKind&&b.active===true);
    await editor.getByRole('button',{name:parentKind==='Ward'?'انتخاب بخش والد':'انتخاب اتاق والد',exact:true}).click();
    const parentResponse=await parentListed;assert.equal(parentResponse.status(),200);
    assert.ok((await parentResponse.json()).data.some(x=>x.guid===parentGuid&&x.selectable));
    await editor.locator('app-dropdown').getByRole('combobox').click();
    await master.getByRole('option',{name:parentLabel,exact:true}).click();
    await editor.getByRole('button',{name:'تأیید انتخاب',exact:true}).click();
    await master.getByTestId('care-location-name').locator('input').fill(name);
    master.once('dialog',dialog=>dialog.accept());
    const created=careResponse(master,'CareLocationCreate');
    const refreshed=careResponse(master,'CareLocationList','POST',b=>b?.kind===kindValue);
    await master.getByRole('button',{name:'ذخیره',exact:true}).click();
    const response=await created;assert.equal(response.status(),200);
    assert.deepEqual(response.request().postDataJSON(),{kind:kindValue,name,parentGuid});
    const id=await response.json();
    const list=await refreshed;assert.equal(list.status(),200);
    assert.ok((await list.json()).data.some(x=>x.guid===id&&x.parentGuid===parentGuid&&x.name===name));
    await master.locator('app-base tr').filter({hasText:name}).waitFor();
    return id;
  }
  scenario='r07-facility-code';
  const facilityPage=await kind('بیمارستان / مرکز','Facility');
  assert.equal(facilityPage.data.length,1);
  const facilityRow=facilityPage.data[0];
  assert.match(facilityRow.code,/^[1-9][0-9]*$/);
  await master.locator('app-base tr').filter({hasText:facilityRow.name}).waitFor();
  assert.equal(await master.getByRole('button',{name:'ویرایش',exact:true}).count(),0);
  scenario='r07-ward-code';
  const wardCodePage=await kind('بخش','Ward');
  scenario='r07-ward-code-http';
  assert.equal(wardCodePage.data.find(x=>x.guid===ward.guid)?.code,'DEMO01');
  scenario='r07-ward-code-editor';
  await master.locator('app-base tr').filter({hasText:ward.name}).getByRole('button',{name:'ویرایش',exact:true}).click();
  const wardCodeField=master.getByTestId('care-ward-code').locator('input');
  await wardCodeField.waitFor({state:'visible'});
  assert.equal(await wardCodeField.inputValue(),'DEMO01');
  assert.equal(await wardCodeField.evaluate(e=>e.readOnly||e.disabled),true);
  await master.getByRole('button',{name:'انصراف',exact:true}).click();
  console.log('PASS scoped hospital code and immutable seeded ward code');
  scenario='r05-care-create-room';
  await kind('اتاق','Room');
  const roomName='Synthetic browser room R05';
  const roomGuid=await createLocation('اتاق','Room','Ward',ward.name,ward.guid,roomName);
  scenario='r05-care-create-bed';
  await kind('تخت','Bed');
  const bedName='R05-BROWSER-01';
  const bedGuid=await createLocation('تخت','Bed','Room',ward.name+' / '+roomName,roomGuid,bedName);
  // Retrieve current version through the real list before editing.
  scenario='r05-care-edit-bed';
  const listAgain=careResponse(master,'CareLocationList','POST',b=>b?.kind==='Bed');
  await master.getByRole('button',{name:'جستجو',exact:true}).click();
  const bedRow=(await (await listAgain).json()).data.find(x=>x.guid===bedGuid);
  assert.ok(bedRow?.version);
  await master.locator('app-base tr').filter({hasText:bedName}).getByRole('button',{name:'ویرایش',exact:true}).click();
  const renamedBed='R05-BROWSER-02';
  await master.getByTestId('care-location-name').locator('input').fill(renamedBed);
  master.once('dialog',dialog=>dialog.accept());
  const careEdited=careResponse(master,'CareLocationEdit');
  const careRefreshed=careResponse(master,'CareLocationList','POST',b=>b?.kind==='Bed');
  await master.getByRole('button',{name:'ذخیره',exact:true}).click();
  const careEditResponse=await careEdited;assert.equal(careEditResponse.status(),204);
  assert.deepEqual(careEditResponse.request().postDataJSON(),{kind:'Bed',guid:bedGuid,name:renamedBed,active:true,version:bedRow.version});
  assert.ok((await (await careRefreshed).json()).data.some(x=>x.guid===bedGuid&&x.name===renamedBed));
  console.log('PASS R05 real ward room bed catalog and versioned edit');

  scenario='r05-care-admission-lookup';
  await admission.goto(base+'/admission/detail/'+fixture.id);
  const carePicker=admission.locator('app-care-location-picker');
  await carePicker.getByRole('button',{name:'انتخاب محل بستری',exact:true}).waitFor();
  const careLookup=careResponse(admission,'CareBedLookup');
  await carePicker.getByRole('button',{name:'انتخاب محل بستری',exact:true}).click();
  const careLookupResponse=await careLookup;assert.equal(careLookupResponse.status(),200);
  const selectedBed=(await careLookupResponse.json()).data.find(x=>x.bedGuid===bedGuid);
  assert.ok(selectedBed);
  assert.ok((await carePicker.locator('app-input-string').first().locator('input').inputValue()).length>0);
  scenario='r07-care-dependent-ward';
  const wardFiltered=careResponse(admission,'CareBedLookup','POST',b=>b?.wardGuid===selectedBed.wardGuid);
  await carePicker.getByTestId('care-ward').getByRole('combobox').click();
  await admission.getByRole('option',{name:selectedBed.ward,exact:true}).click();
  const wardFilteredResponse=await wardFiltered;assert.equal(wardFilteredResponse.status(),200);
  assert.ok((await wardFilteredResponse.json()).rooms.some(x=>x.guid===selectedBed.roomGuid));
  scenario='r07-care-dependent-room';
  const roomFiltered=careResponse(admission,'CareBedLookup','POST',b=>b?.wardGuid===selectedBed.wardGuid&&b?.roomGuid===selectedBed.roomGuid);
  await carePicker.getByTestId('care-room').getByRole('combobox').click();
  await admission.getByRole('option',{name:selectedBed.roomName,exact:true}).click();
  const roomFilteredResponse=await roomFiltered;assert.equal(roomFilteredResponse.status(),200);
  assert.ok((await roomFilteredResponse.json()).data.every(x=>x.roomGuid===selectedBed.roomGuid));
  await carePicker.getByTestId('care-bed').getByRole('combobox').click();
  await admission.getByRole('option').filter({hasText:renamedBed}).click();
  await carePicker.getByRole('button',{name:'تأیید انتخاب',exact:true}).click();
  assert.equal(await admission.getByTestId('detail-ward').locator('input').inputValue(),ward.name);
  assert.equal(await admission.getByTestId('detail-bedNumber').locator('input').inputValue(),renamedBed);
  scenario='r05-care-admission-save';
  const careSaved=admission.waitForResponse(r=>new URL(r.url()).pathname==='/Identity/PatientAdmission'&&r.request().method()==='PUT');
  const careReloaded=admission.waitForResponse(r=>new URL(r.url()).pathname==='/Identity/PatientAdmission/'+fixture.id&&r.request().method()==='GET');
  await admission.getByRole('button',{name:'ذخیره تغییرات'}).click();
  const careSaveResponse=await careSaved;assert.equal(careSaveResponse.status(),204);
  assert.equal(careSaveResponse.request().postDataJSON().bedGuid,bedGuid);
  const savedLocation=await (await careReloaded).json();
  assert.equal(savedLocation.bedGuid,bedGuid);assert.equal(savedLocation.roomName,roomName);assert.equal(savedLocation.bedNumber,renamedBed);
  assert.equal(savedLocation.physicianUserGuid,chosen.userGuid);
  scenario='r05-care-location-history';
  const locationHistory=admission.locator('app-admission-location-history');
  const historyRequested=admission.waitForResponse(r=>new URL(r.url()).pathname==='/Identity/PatientAdmission/'+fixture.id+'/LocationHistory'&&r.request().method()==='GET');
  await locationHistory.getByRole('button',{name:'دریافت تاریخچه',exact:true}).click();
  const historyResponse=await historyRequested;assert.equal(historyResponse.status(),200);
  const history=(await historyResponse.json()).data;
  assert.ok(history.some(x=>x.action==='Initial'));
  assert.ok(history.some(x=>x.action==='Changed'&&x.bedGuid===bedGuid&&x.previousBedNumber===linked.bedNumber&&x.roomName===roomName));
  await locationHistory.locator('app-base tr').filter({hasText:renamedBed}).waitFor();
  await fits(admission);await shot(admission,'admission-location-history-mobile');
  console.log('PASS R05 persisted bed linkage and location history');
  scenario='r07-auto-case-open';
  const autoAdmission=await open('hemo.admission',1440);
  await autoAdmission.goto(base+'/admission/new');await scoped(autoAdmission);
  scenario='r07-unknown-clears-previous-patient';
  const previousName=autoAdmission.getByTestId('admission-firstName').locator('input');
  await previousName.fill('Synthetic previous patient');
  await autoAdmission.getByTestId('admission-identificationNumber').locator('input').fill('1234567890');
  await autoAdmission.getByRole('button',{name:'ثبت بیمار مجهول‌الهویه'}).click();
  await autoAdmission.getByTestId('admission-identificationNumber').waitFor({state:'hidden'});
  assert.equal(await previousName.inputValue(),'');
  console.log('PASS unknown identity clears previous patient data');
  scenario='r07-catalog-mode';
  await autoAdmission.getByTestId('catalog-admission-mode').waitFor();
  for(const name of ['hisNumber','ward','bedNumber','physician','insurance'])
    assert.equal(await autoAdmission.getByTestId('admission-'+name).locator('input').isDisabled(),true);
  const autoPhysician=autoAdmission.locator('app-physician-picker');
  const [autoPhysicianResponse]=await Promise.all([
    careResponse(autoAdmission,'PhysicianLookup'),
    autoPhysician.getByRole('button',{name:'انتخاب از فهرست پزشکان'}).click()
  ]);
  assert.equal(autoPhysicianResponse.status(),200);
  assert.ok((await autoPhysicianResponse.json()).data.some(x=>x.userGuid===chosen.userGuid));
  await autoPhysician.locator('app-dropdown').getByRole('combobox').click();
  await autoAdmission.getByRole('option').filter({hasText:'DEMO-R05-DOCTOR'}).click();
  await autoPhysician.getByRole('button',{name:'انتخاب پزشک',exact:true}).click();
  assert.equal(await autoAdmission.getByTestId('admission-physician').locator('input').inputValue(),chosen.name);
  const autoCare=autoAdmission.locator('app-care-location-picker');
  const [autoCareResponse]=await Promise.all([
    careResponse(autoAdmission,'CareBedLookup'),
    autoCare.getByRole('button',{name:'انتخاب محل بستری',exact:true}).click()
  ]);
  assert.equal(autoCareResponse.status(),200);
  assert.ok((await autoCareResponse.json()).data.some(x=>x.bedGuid===bedGuid&&x.wardCode==='DEMO01'));
  await autoCare.getByTestId('care-bed').getByRole('combobox').click();
  await autoAdmission.getByRole('option').filter({hasText:renamedBed}).click();
  await autoCare.getByRole('button',{name:'تأیید انتخاب',exact:true}).click();
  scenario='r07-auto-case-readonly';
  await autoAdmission.getByTestId('automatic-case-number').waitFor();
  const autoNumberField=autoAdmission.getByTestId('admission-hisNumber').locator('input');
  assert.equal(await autoNumberField.inputValue(),'');
  assert.equal(await autoNumberField.isDisabled(),true);
  const autoType=autoAdmission.getByTestId('admission-type-picker');
  const [autoTypeResponse]=await Promise.all([
    careResponse(autoAdmission,'AdmissionTypeLookup'),
    autoType.getByRole('button',{name:'انتخاب نوع پذیرش',exact:true}).click()
  ]);
  assert.equal(autoTypeResponse.status(),200);
  await autoType.locator('app-dropdown').getByRole('combobox').click();
  await autoAdmission.getByRole('option',{name:'بستری',exact:true}).click();
  await autoType.getByRole('button',{name:'تأیید انتخاب',exact:true}).click();
  scenario='r07-auto-case-submit';
  const [autoCreated]=await Promise.all([
    autoAdmission.waitForResponse(r=>new URL(r.url()).pathname==='/Identity/PatientAdmission'&&r.request().method()==='POST'),
    autoAdmission.getByRole('button',{name:'ثبت نهایی پرونده و پذیرش'}).click()
  ]);
  assert.equal(autoCreated.status(),201);
  assert.equal(autoCreated.request().postDataJSON().hisNumber,'');
  assert.equal(autoCreated.request().postDataJSON().bedGuid,bedGuid);
  assert.equal(autoCreated.request().postDataJSON().useCatalog,true);
  assert.equal(autoCreated.request().postDataJSON().physicianUserGuid,chosen.userGuid);
  assert.ok(autoCreated.request().postDataJSON().admissionTypeGuid);
  const autoCaseId=await autoCreated.json();
  await autoAdmission.waitForURL('**/admission/detail/'+autoCaseId+'?created=1');
  scenario='r07-auto-case-persisted';
  const autoIdentifier=autoAdmission.locator('.admission-identifier');
  await autoIdentifier.waitFor({state:'visible'});
  assert.match((await autoIdentifier.textContent()).trim(),/^[1-9][0-9]*-DEMO01-1[0-9]{3}-[0-9]{6}$/);
  assert.ok((await autoIdentifier.textContent()).trim().startsWith(facilityRow.code+'-'));
  await shot(autoAdmission,'generated-clinical-case-number');
  console.log('PASS server-generated clinical case number in admission and detail');
  console.log('PASS catalog admission with required references and read-only snapshots');
  scenario='r05-care-viewer-history';
  await viewer.goto(base+'/admission/detail/'+fixture.id);
  const viewerHistory=viewer.locator('app-admission-location-history');
  const viewerRead=viewer.waitForResponse(r=>new URL(r.url()).pathname==='/Identity/PatientAdmission/'+fixture.id+'/LocationHistory'&&r.request().method()==='GET');
  await viewerHistory.getByRole('button',{name:'دریافت تاریخچه',exact:true}).click();
  assert.equal((await viewerRead).status(),200);
  await viewerHistory.locator('app-base tr').filter({hasText:renamedBed}).waitFor();
  assert.equal(await viewer.locator('app-care-location-picker').count(),0);
  scenario='r05-care-viewer-denied-management';
  await viewer.goto(base+'/hemo/master-data/care-locations');
  await viewer.waitForURL('**/auth/forbidden');
  assert.equal(await viewer.locator('app-base').count(),0);
  console.log('PASS R05 viewer history allowed but care management denied');

  scenario='r05-reference-manager-page';
  const refListed=careResponse(master,'ReferenceCatalogList','POST',b=>b?.kind==='Insurance');
  await master.goto(base+'/hemo/master-data/references');await scoped(master);
  const refListResponse=await refListed;assert.equal(refListResponse.status(),200);
  const insuranceSeed=(await refListResponse.json()).data.find(x=>x.name==='بیمه آموزشی R05');assert.ok(insuranceSeed?.active);
  await master.locator('app-base tr').filter({hasText:insuranceSeed.name}).waitFor();
  await fits(master);await shot(master,'reference-management-desktop');
  await master.setViewportSize({width:390,height:900});await fits(master);await shot(master,'reference-management-mobile');
  await master.setViewportSize({width:1440,height:960});
  scenario='r05-reference-create-insurance';
  const insuranceName='Synthetic browser insurance';
  await master.getByRole('button',{name:'ثبت بیمه',exact:true}).click();
  await master.getByTestId('reference-name').locator('input').fill(insuranceName);
  master.once('dialog',dialog=>dialog.accept());
  const refCreated=careResponse(master,'ReferenceCatalogCreate'),refRefreshed=careResponse(master,'ReferenceCatalogList','POST',b=>b?.kind==='Insurance');
  await master.getByRole('button',{name:'ذخیره',exact:true}).click();
  const refCreateResponse=await refCreated;assert.equal(refCreateResponse.status(),200);
  assert.deepEqual(refCreateResponse.request().postDataJSON(),{kind:'Insurance',name:insuranceName});
  const insuranceGuid=await refCreateResponse.json();
  const insuranceRow=(await (await refRefreshed).json()).data.find(x=>x.guid===insuranceGuid);assert.ok(insuranceRow?.version);
  scenario='r05-reference-versioned-edit';
  const insuranceRenamed='Synthetic browser insurance updated';
  await master.locator('app-base tr').filter({hasText:insuranceName}).getByRole('button',{name:'ویرایش',exact:true}).click();
  await master.getByTestId('reference-name').locator('input').fill(insuranceRenamed);
  master.once('dialog',dialog=>dialog.accept());
  const refEdited=careResponse(master,'ReferenceCatalogEdit'),refReloaded=careResponse(master,'ReferenceCatalogList','POST',b=>b?.kind==='Insurance');
  await master.getByRole('button',{name:'ذخیره',exact:true}).click();
  const refEditResponse=await refEdited;assert.equal(refEditResponse.status(),204);
  assert.deepEqual(refEditResponse.request().postDataJSON(),{kind:'Insurance',guid:insuranceGuid,name:insuranceRenamed,active:true,version:insuranceRow.version});
  assert.ok((await (await refReloaded).json()).data.some(x=>x.guid===insuranceGuid&&x.name===insuranceRenamed));
  scenario='r05-reference-supply-list';
  const supplyListed=careResponse(master,'ReferenceCatalogList','POST',b=>b?.kind==='SupplySource');
  await master.getByTestId('reference-kind').getByRole('combobox').click();
  await master.getByRole('option',{name:'منبع تأمین',exact:true}).click();
  const supplyListResponse=await supplyListed;assert.equal(supplyListResponse.status(),200);
  const supply=(await supplyListResponse.json()).data.find(x=>x.name==='منبع تأمین آموزشی R05');assert.ok(supply?.active);
  await master.locator('app-base tr').filter({hasText:supply.name}).waitFor();
  console.log('PASS R05 reference catalog create edit and supply list');
  async function pickReference(page,picker,button,endpoint,match,option,filter=()=>true){
    await picker.getByRole('button',{name:button,exact:true}).waitFor();
    const requested=careResponse(page,endpoint,'POST',filter);
    await picker.getByRole('button',{name:button,exact:true}).click();
    const response=await requested;assert.equal(response.status(),200);
    const rows=(await response.json()).data;
    const selected=rows.find(match);assert.ok(selected);
    await picker.locator('app-dropdown').getByRole('combobox').click();
    await page.getByRole('option').filter({hasText:option}).click();
    await picker.getByRole('button',{name:'تأیید انتخاب',exact:true}).click();
    return {selected,rows};
  }
  scenario='r05-reference-admission-insurance';
  await admission.goto(base+'/admission/detail/'+fixture.id);
  await pickReference(admission,admission.locator('app-reference-picker'),'انتخاب بیمه','InsuranceLookup',x=>x.guid===insuranceGuid,insuranceRenamed);
  assert.equal(await admission.getByTestId('detail-insurance').locator('input').inputValue(),insuranceRenamed);
  const insuranceSaved=admission.waitForResponse(r=>new URL(r.url()).pathname==='/Identity/PatientAdmission'&&r.request().method()==='PUT');
  const insuranceReloaded=admission.waitForResponse(r=>new URL(r.url()).pathname==='/Identity/PatientAdmission/'+fixture.id&&r.request().method()==='GET');
  await admission.getByRole('button',{name:'ذخیره تغییرات'}).click();
  const insuranceSaveResponse=await insuranceSaved;assert.equal(insuranceSaveResponse.status(),204);assert.equal(insuranceSaveResponse.request().postDataJSON().insuranceGuid,insuranceGuid);
  const insured=await (await insuranceReloaded).json();assert.equal(insured.insuranceGuid,insuranceGuid);assert.equal(insured.insurance,insuranceRenamed);
  assert.equal(insured.physicianUserGuid,chosen.userGuid);assert.equal(insured.bedGuid,bedGuid);
  console.log('PASS R05 persisted insurance and previous references');
  scenario='r05-reference-viewer-denied';
  await viewer.goto(base+'/hemo/master-data/references');await viewer.waitForURL('**/auth/forbidden');
  assert.equal(await viewer.locator('app-base').count(),0);
  scenario='r05-reference-bank-receive';
  const bank=await open('hemo.bloodbank',1440);
  await bank.goto(base+'/hemo/bank/receive');await scoped(bank);
  const supplyPicker=bank.locator('app-reference-picker').nth(0);
  await pickReference(bank,supplyPicker,'انتخاب منبع تأمین','SupplySourceLookup',x=>x.guid===supply.guid,supply.name);
  const equipmentPicker=bank.locator('app-reference-picker').nth(1);
  const equipment=await pickReference(bank,equipmentPicker,'انتخاب تجهیز','BankEquipmentLookup',x=>x.code==='DEMO-ST07-FRIDGE','DEMO-ST07-FRIDGE',b=>b?.purpose==='Receive');
  assert.ok(equipment.rows.every(x=>x.operational));
  await bank.getByTestId('receive-unit-code').locator('input').fill('FIX-BROWSER-R05-REF');
  async function chooseOption(page,testId,label){
    await page.getByTestId(testId).getByRole('combobox').click();await page.getByRole('option',{name:label,exact:true}).click();
  }
  await chooseOption(bank,'receive-product','گلبول قرمز متراکم');
  await chooseOption(bank,'receive-group','O+');
  // Real company Jalali picker, choose a date in the next month in the isolated synthetic fixture.
  await bank.getByTestId('receive-expiry-date').locator('input').click();
  await bank.locator('mat-calendar .mat-calendar-next-button').click();
  await bank.locator('mat-calendar .mat-calendar-body-cell:not([disabled])').first().click();
  await bank.locator('input[name="expiryTime"]').fill('12:00');
  const received=bank.waitForResponse(r=>new URL(r.url()).pathname==='/Identity/BloodBank/Receive'&&r.request().method()==='POST');
  await bank.getByRole('button',{name:'ثبت دریافت',exact:true}).click();
  const receivedResponse=await received;assert.equal(receivedResponse.status(),201);
  const receivedBody=receivedResponse.request().postDataJSON();
  assert.equal(receivedBody.supplySourceGuid,supply.guid);assert.equal(receivedBody.equipmentGuid,equipment.selected.guid);
  const newUnit=await receivedResponse.json();
  await bank.waitForURL('**/hemo/bank/unit/'+newUnit);
  console.log('PASS R05 bank receive with real supply and equipment references');
  scenario='r05-reference-bank-temperature';
  await bank.goto(base+'/hemo/bank/temperature');
  const temperaturePicker=bank.locator('app-reference-picker');
  const tempEquipment=await pickReference(bank,temperaturePicker,'انتخاب تجهیز','BankEquipmentLookup',x=>x.guid===equipment.selected.guid,'DEMO-ST07-FRIDGE',b=>b?.purpose==='Temperature');
  assert.ok(tempEquipment.rows.some(x=>!x.operational));
  await bank.locator('input[name="temp"]').fill('9');
  await chooseOption(bank,'temperature-assessment','نگرانی / انحراف');
  await bank.locator('textarea[name="notes"]').fill('Synthetic browser concern');
  bank.once('dialog',dialog=>dialog.accept());
  const temperatureSaved=bank.waitForResponse(r=>new URL(r.url()).pathname==='/Identity/BloodBank/Temperature'&&r.request().method()==='POST');
  await bank.getByRole('button',{name:'ثبت دما',exact:true}).click();
  const tempSaveResponse=await temperatureSaved;assert.equal(tempSaveResponse.status(),200);
  assert.equal(tempSaveResponse.request().postDataJSON().equipmentGuid,equipment.selected.guid);
  const affectedUnit=bank.waitForResponse(r=>new URL(r.url()).pathname==='/Identity/BloodBank/Unit/'+newUnit&&r.request().method()==='GET');
  await bank.goto(base+'/hemo/bank/unit/'+newUnit);
  const affectedResponse=await affectedUnit;assert.equal(affectedResponse.status(),200);
  const affected=(await affectedResponse.json()).unit;
  assert.equal(affected.status,'Quarantined');assert.equal(affected.equipmentGuid,equipment.selected.guid);assert.equal(affected.supplySourceGuid,supply.guid);
  console.log('PASS R05 temperature concern preserves quarantine interlock');

  scenario='r06-admin-template-roles';
  const [roleResponse,navigation]=await Promise.all([
    master.waitForResponse(r=>new URL(r.url()).pathname.toLowerCase()==='/identity/role/bindpaging'&&r.request().method()==='POST'),
    master.goto(base+'/Identity/UserManagement/Role')
  ]);
  assert.equal(navigation?.status(),200);
  await visible(master,'app-tree-base');
  assert.equal(roleResponse.status(),200);
  const roleRows=(await roleResponse.json()).data;
  assert.ok(roleRows.some(x=>x.data.name.includes('پذیرش')));
  await master.locator('app-tree-base').getByText('HEMO | کارشناس پذیرش',{exact:true}).waitFor();
  await shot(master,'admin-template-roles');
  scenario='r06-viewer-denied-template-roles';
  await viewer.goto(base+'/Identity/UserManagement/Role');await viewer.waitForURL('**/auth/forbidden');
  assert.equal(await viewer.locator('app-tree-base').count(),0);
  console.log('PASS R06 existing template roles page and viewer denied');

  scenario='r06-admin-template-users';
  const [userResponse,userNavigation]=await Promise.all([
    master.waitForResponse(r=>new URL(r.url()).pathname.toLowerCase()==='/identity/user/bindpaging'&&r.request().method()==='POST'),
    master.goto(base+'/Identity/UserManagement/User')
  ]);
  assert.equal(userNavigation?.status(),200);assert.equal(userResponse.status(),200);
  await visible(master,'app-base');
  await shot(master,'admin-template-users');
  scenario='r06-admin-template-create-user';
  await master.getByRole('button',{name:'ثبت جدید',exact:true}).click();
  await master.waitForURL('**/Identity/UserManagement/User/CreateUser');
  await master.getByPlaceholder('نام کاربری',{exact:true}).fill('r06.browser.user');
  await master.getByPlaceholder('رمز عبور',{exact:true}).fill('Synthetic!R06-Only');
  await master.getByPlaceholder('کد ملی',{exact:true}).fill('0000000000');
  await master.getByPlaceholder('نام',{exact:true}).fill('Synthetic');
  await master.getByPlaceholder('نام خانوادگی',{exact:true}).fill('Browser staff');
  await master.getByPlaceholder('موبایل',{exact:true}).fill('09120000000');
  const [userCreated]=await Promise.all([
    master.waitForResponse(r=>new URL(r.url()).pathname.toLowerCase()==='/identity/user'&&r.request().method()==='POST'),
    master.getByRole('button',{name:'ذخیره',exact:true}).click()
  ]);
  assert.equal(userCreated.status(),201);
  await master.waitForURL('**/Identity/UserManagement/User');
  scenario='r06-viewer-denied-template-users';
  await viewer.goto(base+'/Identity/UserManagement/User');await viewer.waitForURL('**/auth/forbidden');
  assert.equal(await viewer.locator('app-base').count(),0);
  console.log('PASS R06 existing template user list create and viewer denied');

  for (const [page,apiName,selector] of [
    ['SystemSetting/Menu','Menu','app-tree-base'],
    ['SystemSetting/Api','Api','app-base'],
    ['SystemSetting/MenuApi','MenuApi','app-base'],
    ['SystemSetting/SubSystem','SubSystem','app-base'],
    ['Organization/OrgLocation','OrgLocation','app-tree-base'],
    ['Organization/OrgLocationType','OrgLocationType','app-base']
  ]) {
    scenario='r06-settings-'+apiName.toLowerCase();
    const [list,navigation]=await Promise.all([
      master.waitForResponse(r=>new URL(r.url()).pathname.toLowerCase()===('/identity/'+apiName+'/bindpaging').toLowerCase()&&r.request().method()==='POST'),
      master.goto(base+'/Identity/'+page)
    ]);
    assert.equal(navigation?.status(),200);assert.equal(list.status(),200);
    await visible(master,selector);
    await master.getByRole('note').waitFor();
    assert.equal(await master.getByRole('button',{name:'ثبت جدید',exact:true}).count(),0);
    assert.equal(await master.getByRole('button',{name:'ثبت سرشاخه جدید',exact:true}).count(),0);
    assert.equal(await master.getByRole('button',{name:'بروز رسانی لیست',exact:true}).count(),0);
    assert.equal(await master.locator(selector+' .pi-trash').count(),0);
    await shot(master,'admin-'+apiName.toLowerCase());
  }
  scenario='r06-viewer-denied-system-settings';
  await viewer.goto(base+'/Identity/SystemSetting/Api');await viewer.waitForURL('**/auth/forbidden');
  assert.equal(await viewer.locator('app-base').count(),0);
  console.log('PASS R06 shared settings pages and scoped organization view');
  
  scenario='r07-history-alert-layout';
  await admission.goto(base+'/admission/history?guid='+fixture.id);
  const historyAlerts=admission.getByTestId('history-alert-grid');
  await historyAlerts.waitFor({state:'visible'});
  assert.equal(await historyAlerts.locator(':scope > div').count(),4);
  await admission.getByTestId('history-alert-notes').waitFor();
  await fits(admission);await shot(admission,'admission-history-alerts-mobile');
  scenario='r08-history-local-grid';
  const reviewGrid=admission.getByRole('region',{name:'تاریخچه بررسی‌های پرونده',exact:true});
  await reviewGrid.waitFor({state:'visible'});
  scenario='r08-history-local-grid-columns';
  assert.equal(await reviewGrid.locator('thead th').count(),4);
  scenario='r08-history-local-grid-rows';
  assert.equal(await reviewGrid.locator('p-paginator').count(),0);
  assert.ok(await reviewGrid.locator('tbody tr').count()>0);
  scenario='r08-local-grid-screen-style';
  assert.equal(await reviewGrid.evaluate(e=>getComputedStyle(e).borderTopStyle),'solid');
  assert.equal(await reviewGrid.locator('thead th').first().evaluate(e=>getComputedStyle(e).fontWeight),'700');
  await fits(admission);
  const r08PrintRowCount=await reviewGrid.locator('tbody tr').count();
  scenario='r08-history-local-grid-print-width';
  await admission.emulateMedia({media:'print'});
  try {
    assert.equal(await reviewGrid.locator('table').evaluate(e=>getComputedStyle(e).minWidth),'0px');
    scenario='r08-history-local-grid-print-overflow';
    assert.equal(await reviewGrid.evaluate(e=>getComputedStyle(e).overflowX),'visible');
    assert.equal(await reviewGrid.locator('.p-datatable-table-container').evaluate(e=>getComputedStyle(e).overflowX),'visible');
    scenario='r08-history-print-row-preservation';
    assert.equal(await reviewGrid.locator('tbody tr').count(),r08PrintRowCount);
    assert.equal(await reviewGrid.locator('thead').evaluate(e=>getComputedStyle(e).display),'table-header-group');
    assert.equal(await reviewGrid.locator('tbody tr').first().evaluate(e=>getComputedStyle(e).breakInside),'avoid');
  } finally { await admission.emulateMedia({media:'screen'}); }
  console.log('PASS R08 local history grid and print width');
  console.log('PASS admission history separates four alert states and notes');

  scenario='nurse-request-active-admission';
  const nurse=await open('hemo.nurse',1440);
  await nurse.goto(base+'/hemo/requests/new');
  const formType=nurse.locator('.form-type').filter({hasText:'اشعه‌دیده'});
  await formType.waitFor();
  assert.ok(await formType.isDisabled());
  const patientPicker=nurse.locator('app-admission-picker');
  await patientPicker.locator('input').fill(fixture.his);
  const [patientList]=await Promise.all([
    nurse.waitForResponse(r=>new URL(r.url()).pathname==='/Identity/PatientAdmission/BindPaging'&&r.request().method()==='POST'),
    patientPicker.getByRole('button',{name:'جستجو',exact:true}).click()
  ]);
  assert.equal(patientList.status(),200);
  assert.equal(patientList.request().postDataJSON().status,'Active');
  const selectedRow=patientPicker.locator('tbody tr').filter({hasText:fixture.his});
  await selectedRow.getByRole('button',{name:'انتخاب پرونده',exact:true}).click();
  await selectedRow.getByRole('button',{name:'انتخاب شده',exact:true}).waitFor();
  const nurseAlerts=nurse.getByTestId('request-admission-alerts');
  await nurseAlerts.waitFor();
  assert.equal(await nurseAlerts.locator(':scope > div').count(),4);
  scenario='nurse-request-items';
  await formType.click();
  await nurse.getByRole('button',{name:'مرحله بعد',exact:true}).click();
  await visible(nurse,'.line-item');
  assert.equal(await nurse.locator('.line-item').count(),1);
  assert.ok((await nurse.locator('.line-item').textContent()).includes('گلبول قرمز اشعه‌دیده'));
  scenario='nurse-request-date-picker';
  const samplePicker=nurse.locator('app-date-input').filter({has:nurse.locator('label',{hasText:'تاریخ نمونه‌گیری'})});
  await samplePicker.getByRole('button',{name:'انتخاب تاریخ نمونه‌گیری',exact:true}).click();
  await visible(nurse,'mat-calendar');
  await nurse.locator('mat-calendar .mat-calendar-body-cell:not([disabled])').first().click();
  assert.ok((await samplePicker.locator('input').inputValue()).length>0);
  await shot(nurse,'nurse-request-items-date');
  console.log('PASS nurse active admission selection, requested item and shared calendar');
  scenario='r07-nurse-draft-review';
  await nurse.locator('.line-item input[type="number"]').fill('2');
  const sharedNotes=nurse.locator('app-input-textarea').filter({has:nurse.locator('label',{hasText:'توضیحات تکمیلی'})}).locator('textarea');
  const fixtureNote='Synthetic multiline note\nSecond line';
  await sharedNotes.fill(fixtureNote);
  assert.equal(await sharedNotes.getAttribute('maxlength'),'2000');
  await nurse.getByRole('button',{name:'مرحله بعد',exact:true}).click();
  await nurse.getByRole('heading',{name:'بازبینی و خلاصه اطلاعات ثبت‌شده'}).waitFor();
  await nurse.getByRole('button',{name:'مرحله قبل',exact:true}).click();
  assert.equal(await nurse.locator('.line-item input[type="number"]').inputValue(),'2');
  assert.equal(await sharedNotes.inputValue(),fixtureNote);
  await nurse.getByRole('button',{name:'مرحله بعد',exact:true}).click();
  scenario='r08-nurse-summary-grid';
  const nurseSummaryGrid=nurse.getByRole('region',{name:'خلاصه اقلام درخواست',exact:true});
  await nurseSummaryGrid.locator('tbody tr').filter({hasText:'گلبول قرمز اشعه‌دیده'}).waitFor();
  assert.equal(await nurseSummaryGrid.locator('thead th').count(),4);
  assert.equal(await nurseSummaryGrid.locator('tbody tr').count(),1);
  assert.equal((await nurseSummaryGrid.locator('tbody tr td').nth(1).textContent()).trim(),'2');
  scenario='r07-nurse-draft-save';
  const [draftResponse,draftDetailResponse]=await Promise.all([
    nurse.waitForResponse(r=>new URL(r.url()).pathname==='/Identity/BloodRequest/Nurse'&&r.request().method()==='POST'),
    nurse.waitForResponse(r=>/^\/Identity\/BloodRequest\/[0-9a-f-]{36}$/i.test(new URL(r.url()).pathname)&&r.request().method()==='GET'),
    nurse.getByRole('button',{name:'ذخیره پیش‌نویس',exact:true}).click()
  ]);
  assert.equal(draftResponse.status(),201);
  const draftRequest=draftResponse.request().postDataJSON();
  assert.equal(draftRequest.patientAdmissionGuid,fixture.id);
  assert.equal(draftRequest.items.length,1);
  assert.equal(draftRequest.items[0].productCode,'IrradiatedRBC');
  assert.equal(draftRequest.items[0].quantity,2);
  assert.ok(draftRequest.clinical.formDetails.sampleAt);
  assert.equal(draftRequest.clinical.notes,fixtureNote);
  const draftId=await draftResponse.json();
  await nurse.waitForURL('**/hemo/requests/detail/'+draftId);
  assert.equal(draftDetailResponse.status(),200);
  const persistedDraft=await draftDetailResponse.json();
  assert.equal(persistedDraft.request.guid,draftId);
  assert.equal(persistedDraft.request.status,'Draft');
  assert.equal(persistedDraft.items[0].productCode,'IrradiatedRBC');
  assert.equal(persistedDraft.items[0].quantity,2);
  assert.equal(persistedDraft.clinical.notes,fixtureNote);
  console.log('PASS shared textarea preserves multiline nursing notes across review and persistence');
  await nurse.getByText('گلبول قرمز اشعه‌دیده',{exact:true}).first().waitFor();
  scenario='r08-persisted-request-grid';
  const savedGrid=nurse.getByRole('region',{name:'اقلام درخواست ثبت‌شده',exact:true});
  await savedGrid.locator('tbody tr').filter({hasText:'گلبول قرمز اشعه‌دیده'}).waitFor();
  assert.equal(await savedGrid.locator('thead th').count(),4);
  assert.equal(await savedGrid.locator('tbody tr').count(),1);
  assert.equal(await savedGrid.locator('p-paginator').count(),0);
  await shot(nurse,'nurse-persisted-draft');
  console.log('PASS nursing draft persisted and reloaded with selected product quantity and sample date');

  scenario='company-route-scope';
  await admission.goto(base+'/');
  await visible(admission,'.layout-main');
  assert.equal(await admission.locator('.router-outlet.hemo-page').count(),0);
  console.log('PASS company root not affected by HEMO CSS');
  console.log('R03_UI_PASS');
}catch{
  console.error('R03 UI failed at '+scenario);process.exitCode=1;
}finally{
  for(const context of contexts)await context.close();
  await browser.close();
}
