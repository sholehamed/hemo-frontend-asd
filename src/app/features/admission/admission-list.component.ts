import { HemoPageScope } from '../../core/hemo/hemo-page-scope';
import { HemoCompanyHttp } from '../../core/api/hemo-company-http';
import type { AdmissionCapabilities } from '../../core/auth/auth.service';
import { firstValueFrom } from 'rxjs';
import { Component,OnInit,OnDestroy,inject,signal,computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute,RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { PanelModule } from 'primeng/panel';
import { SelectModule } from 'primeng/select';
import { InputStringComponent } from '../../Shared/Components/input-string/input-string.component';
import { AdmissionFilters,AdmissionPage,AdmissionsService,AdmissionView } from '../../core/api/admissions.service';
import { RequestStateComponent } from '../../shared/components/request-state.component';
import { AdmissionTableComponent } from './admission-table.component';
import { BLOOD_GROUPS,downloadCsv,fa,label,message } from '../../shared/admission-utils';
import { isoToJalali,normalizeDigits } from '../../shared/jalali-date';
@Component({standalone:true,providers:[HemoPageScope,HemoCompanyHttp,AdmissionsService],imports:[FormsModule,RouterLink,ButtonModule,PanelModule,SelectModule,InputStringComponent,RequestStateComponent,AdmissionTableComponent],template:`
@if(scope.isCurrent()){
<div class="company-admission-pilot flex flex-col gap-4">
  <div class="flex flex-wrap items-center justify-between gap-3">
    <div><h1 class="m-0">فهرست بیماران بستری و رهگیری ایمنی خون</h1><p class="text-muted-color m-0">پذیرش / پرونده‌ها — مرکز جاری</p></div>
    <div class="flex flex-wrap gap-2">
      @if(can('stats')){<a pButton severity="secondary" [outlined]="true" routerLink="/admission/stats"><i class="pi pi-chart-bar"></i><span>گزارش آماری</span></a>}
      @if(can('create')&&can('find')&&can('detail')){<a pButton severity="success" routerLink="/admission/new"><i class="pi pi-plus"></i><span>پذیرش بیمار</span></a>}
    </div>
  </div>
  <p-panel header="جستجو و فیلتر بیماران">
    <form (ngSubmit)="load(1)">
      <div class="grid grid-cols-12 gap-4">
        <div class="col-span-12 md:col-span-6 lg:col-span-4"><app-input-string data-testid="admission-search" Label="جستجو بر اساس مشخصات" Placeholder="نام، کد ملی، شماره پرونده یا بارکد" [maxlength]="null" [Data]="search" (DataValueChange)="search=$event||''"/></div>
        <div class="col-span-12 md:col-span-6 lg:col-span-2 flex flex-col gap-2"><label for="filter-ward">بخش بستری</label><p-select inputId="filter-ward" name="ward" [options]="wardOptions()" optionLabel="label" optionValue="value" [(ngModel)]="ward" class="w-full"/></div>
        <div class="col-span-12 md:col-span-6 lg:col-span-2 flex flex-col gap-2"><label for="filter-identity">وضعیت هویت</label><p-select inputId="filter-identity" name="identity" [options]="identityOptions" optionLabel="label" optionValue="value" [(ngModel)]="identity" class="w-full"/></div>
        <div class="col-span-12 md:col-span-6 lg:col-span-2 flex flex-col gap-2"><label for="filter-blood">گروه خونی</label><p-select inputId="filter-blood" name="blood" [options]="bloodOptions" optionLabel="label" optionValue="value" [(ngModel)]="blood" class="w-full"/></div>
        <div class="col-span-12 md:col-span-6 lg:col-span-2 flex flex-col gap-2"><label for="filter-status">وضعیت بستری</label><p-select inputId="filter-status" name="status" [options]="statusOptions" optionLabel="label" optionValue="value" [(ngModel)]="status" class="w-full"/></div>
      </div>
      <div class="flex flex-wrap justify-end gap-2 mt-4"><button pButton severity="secondary" [outlined]="true" type="button" (click)="reset()"><i class="pi pi-refresh"></i><span>بازنشانی</span></button><button pButton type="submit" [disabled]="busy()"><i class="pi pi-search"></i><span>جستجو</span></button></div>
    </form>
  </p-panel>
  <p-panel header="پرونده‌های پذیرش">
    <div class="flex flex-wrap items-center justify-between gap-2 mb-3"><span class="text-muted-color">{{fa(page()?.totalCount??0)}} پرونده</span><button pButton severity="secondary" [outlined]="true" [disabled]="exporting()||!page()?.totalCount" (click)="exportRows()"><i class="pi pi-file-excel"></i><span>خروجی CSV سازگار با اکسل</span></button></div>
    <app-request-state [loading]="busy()||exporting()" [error]="error()"/>
    @if(!busy()&&page()){
      <app-admission-table [rows]="page()?.data??[]" [showActions]="can('detail')" [showIdentityAction]="can('list')&&can('detail')&&can('reviews')"/>
      <div class="flex flex-wrap items-center justify-center gap-3 mt-3"><button pButton severity="secondary" [outlined]="true" [disabled]="!page()?.hasPreviousPage" (click)="load((page()?.pageNumber??1)-1)">قبلی</button><span>صفحه {{fa(page()?.pageNumber??1)}} از {{fa(page()?.totalPages??0)}}</span><button pButton severity="secondary" [outlined]="true" [disabled]="!page()?.hasNextPage" (click)="load((page()?.pageNumber??1)+1)">بعدی</button></div>
    }
  </p-panel>
</div>
}@else{<p role="alert">نقش یا نشست تغییر کرده است. <a routerLink="/">بازگشت به صفحه اصلی</a></p>}`})
export class AdmissionListComponent implements OnInit,OnDestroy{
 readonly scope=inject(HemoPageScope);
 private transport=inject(HemoCompanyHttp);
 private caps=signal<AdmissionCapabilities|null>(null);
 can(key:keyof AdmissionCapabilities){return this.scope.isCurrent()&&this.caps()?.[key]===true;}
 private route=inject(ActivatedRoute);private api=inject(AdmissionsService);readonly page=signal<AdmissionPage|null>(null);readonly wards=signal<string[]>([]);readonly busy=signal(false);readonly exporting=signal(false);readonly error=signal<string|null>(null);
 readonly groups=BLOOD_GROUPS;readonly fa=fa;search='';ward='';identity='';blood='';status='';
 readonly wardOptions=computed(()=>[{value:'',label:'همه بخش‌ها'},...this.wards().map(value=>({value,label:value}))]);
 readonly identityOptions=[{value:'',label:'همه وضعیت‌ها'},{value:'Pending',label:'در انتظار تطبیق'},{value:'Verified',label:'تأیید شده'},{value:'Mismatch',label:'عدم انطباق'}];
 readonly bloodOptions=[{value:'',label:'همه گروه‌ها'},...BLOOD_GROUPS.map(value=>({value,label:value}))];
 readonly statusOptions=[{value:'',label:'همه'},{value:'Active',label:'بستری فعال'},{value:'ReadyForDischarge',label:'آماده بررسی ترخیص'}];
 private applied:AdmissionFilters={};private sequence=0;
 ngOnInit(){if(!this.scope.isCurrent())return;const q=this.route.snapshot.queryParamMap;const status=q.get('status')??'',identity=q.get('identity')??'';this.status=['Active','ReadyForDischarge'].includes(status)?status:'';this.identity=['Pending','Verified','Mismatch'].includes(identity)?identity:'';void this.load(1);void this.loadWards();}
 ngOnDestroy(){this.scope.invalidate();++this.sequence;this.page.set(null);this.wards.set([]);}
 private async loadWards(){try{const caps=await firstValueFrom(this.transport.get<AdmissionCapabilities>('/Identity/PatientAdmission/Capabilities'));if(!this.scope.isCurrent())return;this.caps.set(caps??null);if(!this.can('stats'))return;const x=await this.api.stats();if(this.scope.isCurrent())this.wards.set(x.wards.map(w=>w.name));}catch{/* optional filter; no data or grant fallback */}}
 private filters():AdmissionFilters{return {search:normalizeDigits(this.search).trim(),ward:this.ward,identityStatus:this.identity,bloodGroup:this.blood,status:this.status};}
 async load(pageNumber:number){
  if(!this.scope.isCurrent())return;
  if(pageNumber===1)this.applied=this.filters();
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
