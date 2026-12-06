import { HemoPageScope } from '../../core/hemo/hemo-page-scope';
import { HemoCompanyHttp } from '../../core/api/hemo-company-http';
import type { AdmissionCapabilities } from '../../core/auth/auth.service';
import { firstValueFrom } from 'rxjs';
import { Component,OnInit,OnDestroy,inject,signal,computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute,RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { PanelModule } from 'primeng/panel';
import { DropdownComponent } from '../../Shared/Components/dropdown/dropdown.component';
import { BaseComponent,TableConfig } from '../../Shared/base/base.component';
import { TagModule } from 'primeng/tag';
import { InputStringComponent } from '../../Shared/Components/input-string/input-string.component';
import { AdmissionFilters,AdmissionPage,AdmissionsService,AdmissionView } from '../../core/api/admissions.service';
import { RequestStateComponent } from '../../shared/components/request-state.component';
import { BLOOD_GROUPS,downloadCsv,fa,label,message } from '../../shared/admission-utils';
import { isoToJalali,normalizeDigits } from '../../shared/jalali-date';
@Component({standalone:true,providers:[HemoPageScope,HemoCompanyHttp,AdmissionsService],imports:[FormsModule,RouterLink,ButtonModule,PanelModule,DropdownComponent,InputStringComponent,RequestStateComponent,BaseComponent,TagModule],template:`
@if(scope.isCurrent()){
<div class="company-admission-pilot flex flex-col gap-4">
  <div class="flex flex-wrap items-center justify-between gap-3">
    <div><h1 class="m-0">فهرست بیماران بستری و رهگیری ایمنی خون</h1><p class="text-muted-color m-0">پذیرش / پرونده‌ها — مرکز جاری</p><p class="text-muted-color text-sm m-0">همه پذیرش‌های منطبق با فیلترها، از جدیدترین به قدیمی‌ترین؛ ۲۰ پرونده در هر صفحه. وضعیت هویت نتیجه آخرین تطبیق ثبت‌شده است.</p></div>
    <div class="flex flex-wrap gap-2">
      @if(can('stats')){<a pButton severity="secondary" [outlined]="true" routerLink="/admission/stats"><i class="pi pi-chart-bar"></i><span>گزارش آماری</span></a>}
      @if(can('create')&&can('find')&&can('detail')){<a pButton severity="success" routerLink="/admission/new"><i class="pi pi-plus"></i><span>پذیرش بیمار</span></a>}
    </div>
  </div>
  <p-panel header="جستجو و فیلتر بیماران">
    <form (ngSubmit)="load(1)">
      <div class="grid grid-cols-12 gap-4">
        <div class="col-span-12 md:col-span-6 lg:col-span-4"><app-input-string data-testid="admission-search" Label="جستجو بر اساس مشخصات" Placeholder="نام، کد ملی، شماره پرونده یا بارکد" [maxlength]="null" [Data]="search" (DataValueChange)="search=$event||''"/></div>
        <div class="col-span-12 md:col-span-6 lg:col-span-2 flex flex-col gap-2"><app-dropdown data-testid="filter-ward" Label="بخش بستری" [ControlledOptions]="true" [Options]="wardOptions()" DataIdName="value" OptionName="label" [Data]="ward" (DataValueChange)="ward=$event??''"/></div>
        <div class="col-span-12 md:col-span-6 lg:col-span-2 flex flex-col gap-2"><app-dropdown data-testid="filter-identity" Label="وضعیت هویت" [ControlledOptions]="true" [Options]="identityOptions" DataIdName="value" OptionName="label" [Data]="identity" (DataValueChange)="identity=$event??''"/></div>
        <div class="col-span-12 md:col-span-6 lg:col-span-2 flex flex-col gap-2"><app-dropdown data-testid="filter-blood" Label="گروه خونی" [ControlledOptions]="true" [Options]="bloodOptions" DataIdName="value" OptionName="label" [Data]="blood" (DataValueChange)="blood=$event??''"/></div>
        <div class="col-span-12 md:col-span-6 lg:col-span-2 flex flex-col gap-2"><app-dropdown data-testid="filter-status" Label="وضعیت بستری" [ControlledOptions]="true" [Options]="statusOptions" DataIdName="value" OptionName="label" [Data]="status" (DataValueChange)="status=$event??''"/></div>
      </div>
      <div class="flex flex-wrap justify-end gap-2 mt-4"><button pButton severity="secondary" [outlined]="true" type="button" (click)="reset()"><i class="pi pi-refresh"></i><span>بازنشانی</span></button><button pButton type="submit" data-testid="admission-search-submit" aria-label="جستجو" [disabled]="busy()"><i class="pi pi-search" aria-hidden="true"></i><span>جستجو</span></button></div>
    </form>
  </p-panel>
  <app-request-state [loading]="busy()||exporting()" [error]="error()"/>
  @if(!busy()&&page()){
  <div class="table-wrap">
    <app-base Name="پرونده‌های پذیرش" [ExternalPaging]="true" [ExternalPage]="page()" [ExternalLoading]="busy()" [ExternalPageSize]="20" [TableConfig]="tableConfig()" (ExternalPageChange)="load($event,false)">
      <ng-template #Actions><div class="flex flex-wrap items-center justify-between gap-2 w-full"><span class="text-muted-color">{{fa(page()?.totalCount??0)}} پرونده</span><button pButton type="button" data-testid="admission-export-csv" severity="secondary" [outlined]="true" [disabled]="exporting()||!page()?.totalCount" (click)="exportRows()"><i class="pi pi-file-excel"></i><span>خروجی CSV سازگار با اکسل</span></button></div></ng-template>
      <ng-template #Header><tr><th>ردیف</th><th>نام بیمار / شماره پرونده</th><th>شناسه هویتی</th><th>بخش و تخت</th><th>گروه خونی</th><th>وضعیت هویت</th><th>پذیرش</th>@if(can('detail')){<th>عملیات</th>}</tr></ng-template>
      <ng-template #Body let-a let-rowIndex="rowIndex">
        @if(!busy()&&scope.isCurrent()){
        <tr data-testid="admission-result-row"><td>{{fa(rowIndex+1)}}</td>
          <td><strong>{{a.firstName}} {{a.lastName}}</strong><br><span dir="ltr" class="text-muted-color">{{a.hisNumber}}</span></td>
          <td><span dir="ltr">{{a.identificationNumber}}</span>@if(a.identificationType==='Unknown'){<br><small>شناسه موقت</small>}</td><td>{{a.ward}} / {{a.bedNumber}}</td><td><strong dir="ltr">{{a.bloodGroup||'—'}}</strong></td>
          <td><p-tag [value]="label(a.identityStatus)" [severity]="a.identityStatus==='Verified'?'success':a.identityStatus==='Mismatch'?'danger':'warn'"/>@if(a.allergy||a.alloantibody||a.transfusionHistory==='Reaction'){<br><p-tag value="هشدار سابقه" severity="danger"/>}</td>
          <td>{{date(a.admittedAt)}}<br><small>{{label(a.status)}}</small></td>
          @if(can('detail')){<td><div class="flex flex-wrap gap-1"><a pButton severity="info" [text]="true" [routerLink]="['/admission/detail',a.guid]"><i class="pi pi-eye"></i><span>جزئیات / مچ‌بند</span></a>@if(can('list')&&can('reviews')){<a pButton severity="secondary" [text]="true" routerLink="/admission/identity" [queryParams]="{guid:a.guid}">تطبیق</a>}</div></td>}
        </tr>}
      </ng-template>
    </app-base>
  </div>}
</div>
}@else{<p role="alert">نقش یا نشست تغییر کرده است. <a routerLink="/">بازگشت به صفحه اصلی</a></p>}`})
export class AdmissionListComponent implements OnInit,OnDestroy{
 readonly scope=inject(HemoPageScope);
 private transport=inject(HemoCompanyHttp);
 private caps=signal<AdmissionCapabilities|null>(null);
 can(key:keyof AdmissionCapabilities){return this.scope.isCurrent()&&this.caps()?.[key]===true;}
 private route=inject(ActivatedRoute);private api=inject(AdmissionsService);readonly page=signal<AdmissionPage|null>(null);readonly wards=signal<string[]>([]);readonly busy=signal(false);readonly exporting=signal(false);readonly error=signal<string|null>(null);
 readonly groups=BLOOD_GROUPS;readonly fa=fa;readonly label=label;readonly date=isoToJalali;search='';ward='';identity='';blood='';status='';
 readonly wardOptions=computed(()=>[{value:'',label:'همه بخش‌ها'},...this.wards().map(value=>({value,label:value}))]);
 readonly identityOptions=[{value:'',label:'همه وضعیت‌ها'},{value:'Pending',label:'در انتظار تطبیق'},{value:'Verified',label:'تأیید شده'},{value:'Mismatch',label:'عدم انطباق'}];
 readonly bloodOptions=[{value:'',label:'همه گروه‌ها'},...BLOOD_GROUPS.map(value=>({value,label:value}))];
 readonly statusOptions=[{value:'',label:'همه'},{value:'Active',label:'بستری فعال'},{value:'ReadyForDischarge',label:'آماده بررسی ترخیص'}];
 readonly tableConfig=computed<TableConfig[]>(()=>[
   ...[['firstName','نام بیمار / شماره پرونده'],['identificationNumber','شناسه هویتی'],['ward','بخش و تخت'],['bloodGroup','گروه خونی'],['identityStatus','وضعیت هویت'],['admittedAt','پذیرش'],...(this.can('detail')?[['','عملیات']]:[])].map(([Name,PersianName])=>({Name,PersianName,FilterTypeBy:'',FilterType:0,ShowInRow:true,field:null}))
 ]);
 private applied:AdmissionFilters={};private sequence=0;
 ngOnInit(){if(!this.scope.isCurrent())return;const q=this.route.snapshot.queryParamMap;const status=q.get('status')??'',identity=q.get('identity')??'';this.status=['Active','ReadyForDischarge'].includes(status)?status:'';this.identity=['Pending','Verified','Mismatch'].includes(identity)?identity:'';void this.load(1);void this.loadWards();}
 ngOnDestroy(){this.scope.invalidate();++this.sequence;this.page.set(null);this.wards.set([]);}
 private async loadWards(){try{const caps=await firstValueFrom(this.transport.get<AdmissionCapabilities>('/Identity/PatientAdmission/Capabilities'));if(!this.scope.isCurrent())return;this.caps.set(caps??null);if(!this.can('stats'))return;const x=await this.api.stats();if(this.scope.isCurrent())this.wards.set(x.wards.map(w=>w.name));}catch{/* optional filter; no data or grant fallback */}}
 private filters():AdmissionFilters{return {search:normalizeDigits(this.search).trim(),ward:this.ward,identityStatus:this.identity,bloodGroup:this.blood,status:this.status};}
 async load(pageNumber:number,applyFilters=true){
  if(!this.scope.isCurrent())return;
  if(pageNumber===1&&applyFilters)this.applied=this.filters();
  const seq=++this.sequence;this.busy.set(true);this.error.set(null);
  try{const page=await this.api.list({...this.applied,pageNumber,pageSize:20});if(this.scope.isCurrent()&&seq===this.sequence)this.page.set(page);}
  catch(e){if(this.scope.isCurrent()&&seq===this.sequence){this.error.set(message(e));this.page.set(null);}}finally{if(this.scope.isCurrent()&&seq===this.sequence)this.busy.set(false);}
 }
 reset(){this.search=this.ward=this.identity=this.blood=this.status='';void this.load(1);}
 async exportRows(){
  if(!this.scope.isCurrent()||this.exporting())return;this.exporting.set(true);this.error.set(null);
  const rows:AdmissionView[]=[];const filters={...this.applied,pageSize:100};let p=1;
  try{while(true){if(!this.scope.isCurrent())return;const x=await this.api.list({...filters,pageNumber:p});if(!this.scope.isCurrent())return;if(x.totalCount>10000)throw new Error('برای خروجی بیش از ۱۰٬۰۰۰ رکورد، فیلتر محدودتری انتخاب کنید.');rows.push(...x.data);if(!x.hasNextPage||p>=100)break;p++;}
   if(!this.scope.isCurrent())return;
   downloadCsv('hemo-admission.csv',[['نام','نام خانوادگی','شناسه','شماره پرونده','بخش','تخت','گروه خونی','وضعیت هویت','تاریخ پذیرش'],...rows.map(x=>[x.firstName,x.lastName,x.identificationNumber,x.hisNumber,x.ward,x.bedNumber,x.bloodGroup,label(x.identityStatus),isoToJalali(x.admittedAt)])]);
  }catch(e){if(this.scope.isCurrent())this.error.set(message(e));}finally{if(this.scope.isCurrent())this.exporting.set(false);}
 }
}
