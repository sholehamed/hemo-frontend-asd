import {Component,OnInit,OnDestroy,inject,signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {ButtonModule} from 'primeng/button';
import {PanelModule} from 'primeng/panel';
import {InputStringComponent} from '../../Shared/Components/input-string/input-string.component';
import {DropdownComponent} from '../../Shared/Components/dropdown/dropdown.component';
import {BaseComponent,TableConfig} from '../../Shared/base/base.component';
import {HemoPageScope} from '../../core/hemo/hemo-page-scope';
import {HemoCompanyHttp} from '../../core/api/hemo-company-http';
import {QualityPageAccess} from './quality-page-access';
import {QualityService} from '../../core/api/quality.service';
import {RequestStateComponent} from '../../shared/components/request-state.component';
import {BankPage} from '../blood-bank/bank-model';
import {bankDateTime} from '../blood-bank/bank-time';
import {fa,message,downloadCsv} from '../../shared/admission-utils';
import {Incident,URGENCIES,QUALITY_STATUS,statusColor} from './quality-model';
@Component({standalone:true,providers:[HemoPageScope,HemoCompanyHttp,QualityService,QualityPageAccess],imports:[FormsModule,RouterLink,ButtonModule,PanelModule,InputStringComponent,DropdownComponent,BaseComponent,RequestStateComponent],template:`
@if(scope.isCurrent()){
<section class="heading"><p class="eyebrow">HEMO / تجهیزات</p><h1>حوادث و خرابی تجهیزات</h1></section>
@if(auth.loading()){<app-request-state [loading]="true" [error]="null"/>}@else if(!auth.qualityCan('incidents')){<section class="panel"><h2>مجوز مشاهده حوادث ندارید.</h2></section>}@else{
<div class="actions no-print">@if(auth.qualityCan('equipmentList')){<a pButton severity="success" routerLink="/hemo/quality/equipment">انتخاب تجهیز</a>}</div><p-panel header="فیلتر حوادث" class="no-print"><form class="form-grid" (ngSubmit)="load()"><div><app-input-string Label="جستجوی کد یا نام" [maxlength]="null" [ReadOnly]="busy()" [Data]="search" (DataValueChange)="search=$event??''"/></div><div><app-dropdown Label="وضعیت" [ReadOnly]="busy()" [ControlledOptions]="true" DataIdName="value" OptionName="label" [Options]="statusChoices" [Data]="filter" (DataValueChange)="filter=$event??''"/></div><button pButton severity="success" [disabled]="busy()">جستجو</button></form></p-panel>
<app-request-state [loading]="busy()" [error]="error()"/>@if(page();as p){<section class="panel print-target"><div class="patient-title"><h2>{{fa(p.totalCount)}} حادثه</h2><button pButton severity="secondary" [outlined]="true" class="no-print" (click)="export()">CSV صفحه جاری</button></div><div class="table-wrap"><app-base Name="فهرست حوادث" [ExternalPaging]="true" [ExternalPage]="p" [ExternalPageSize]="20" [ExternalLoading]="busy()" [TableConfig]="tableConfig" (ExternalPageChange)="load($event,false)"><ng-template #Header><tr><th>ردیف</th><th>شماره پیگیری</th><th>تجهیز</th><th>شرح</th><th>فوریت ثبت‌شده</th><th>زمان</th><th>وضعیت</th><th class="no-print">عملیات</th></tr></ng-template><ng-template #Body let-i let-rowIndex="rowIndex"><tr><td>{{fa(rowIndex+1)}}</td><td class="mono">{{i.incidentNumber}}</td><td>{{i.equipmentName}} / {{i.code}}</td><td>{{i.description}}</td><td>{{urgencies[i.urgency]}}</td><td>{{date(i.reportedAt)}}</td><td><span class="status-pill" [class]="color(i.status)">{{statuses[i.status]}}</span></td><td class="no-print">@if(auth.qualityCan('equipmentDetail')){<a pButton [text]="true" [routerLink]="['/hemo/quality/equipment',i.equipmentGuid]">جزئیات تجهیز</a>}</td></tr></ng-template></app-base></div>@if(!p.data.length){<p class="muted">حادثه‌ای یافت نشد.</p>}</section>}}
} @else {<p role="alert">نقش یا نشست تغییر کرده است.</p>}
`})
export class EquipmentIncidentsComponent implements OnInit,OnDestroy{
 readonly scope=inject(HemoPageScope);readonly auth=inject(QualityPageAccess);private api=inject(QualityService);readonly page=signal<BankPage<Incident>|null>(null);readonly busy=signal(false);readonly error=signal<string|null>(null);readonly fa=fa;readonly date=bankDateTime;readonly statuses=QUALITY_STATUS;readonly urgencies=URGENCIES;readonly color=statusColor;
 readonly statusChoices=[{value:'',label:'همه'},{value:'Open',label:'باز'},{value:'Resolved',label:'رفع نقص ثبت‌شده'}];
 readonly tableConfig:TableConfig[]=Array.from({length:7},()=>({Name:'',PersianName:'',FilterTypeBy:'',FilterType:0,ShowInRow:true,field:null}));
 search='';filter='Open';private applied={search:'',status:'Open'};
 async ngOnInit(){await this.auth.load();if(this.scope.isCurrent())await this.load();}
 ngOnDestroy(){this.scope.invalidate();this.page.set(null);}
 async load(pageNumber=1,applyFilters=true){if(this.busy()||!this.auth.qualityCan('incidents'))return;this.busy.set(true);this.error.set(null);this.page.set(null);try{if(pageNumber===1&&applyFilters)this.applied={search:this.search,status:this.filter};const p=await this.api.incidents({...this.applied,pageNumber,pageSize:20});if(this.scope.isCurrent())this.page.set(p);}catch(e){if(this.scope.isCurrent())this.error.set(message(e));}finally{if(this.scope.isCurrent())this.busy.set(false);}}
 export(){const p=this.page();if(p&&this.auth.qualityCan('incidents')&&!this.busy())downloadCsv('hemo-equipment-incidents.csv',[['حادثه','تجهیز','شرح','فوریت','وضعیت'],...p.data.map(x=>[x.incidentNumber,x.code,x.description,x.urgency,x.status])]);}
}
