import { ReferencePickerComponent } from '../master-data/reference-picker.component';
import type { ReferenceOption } from '../../core/api/master-data.service';
import { CareLocationPickerComponent } from '../master-data/care-location-picker.component';
import type { CareChoice } from '../../core/api/master-data.service';
import { AdmissionLocationHistoryComponent } from './admission-location-history.component';
import { PhysicianPickerComponent } from '../master-data/physician-picker.component';
import type { PhysicianChoice } from '../../core/api/master-data.service';
import { HemoRelatedLinksComponent,RelatedLink } from '../../shared/components/hemo-related-links.component';
import { HemoPageScope } from '../../core/hemo/hemo-page-scope';
import { HemoCompanyHttp } from '../../core/api/hemo-company-http';
import { AdmissionPageAccess } from './admission-page-access';
import { Subscription } from 'rxjs';
import { Component,OnInit,OnDestroy,inject,signal,computed } from '@angular/core';
import { ActivatedRoute,RouterLink } from '@angular/router';
import { FormBuilder,FormsModule,ReactiveFormsModule,Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { PanelModule } from 'primeng/panel';
import { TagModule } from 'primeng/tag';
import { MessageModule } from 'primeng/message';
import {InputTextareaComponent} from '../../Shared/Components/input-textarea/input-textarea.component';
import { InputStringComponent } from '../../Shared/Components/input-string/input-string.component';
import { AdmissionView,AdmissionsService } from '../../core/api/admissions.service';
import { RequestStateComponent } from '../../shared/components/request-state.component';
import { PatientIdentityEditComponent } from './patient-identity-edit.component';
import { WristbandComponent } from './wristband.component';
import { label,message } from '../../shared/admission-utils';
import { isoToJalali } from '../../shared/jalali-date';
@Component({standalone:true,providers:[HemoPageScope,HemoCompanyHttp,AdmissionsService,AdmissionPageAccess],imports:[HemoRelatedLinksComponent,RouterLink,FormsModule,ReactiveFormsModule,ButtonModule,PanelModule,TagModule,MessageModule,InputTextareaComponent,InputStringComponent,RequestStateComponent,WristbandComponent,PatientIdentityEditComponent,PhysicianPickerComponent,CareLocationPickerComponent,ReferencePickerComponent,AdmissionLocationHistoryComponent],template:`
@if(scope.isCurrent()){
<div class="company-admission-pilot admission-detail-pilot flex flex-col gap-4">
  <div class="flex flex-wrap items-center justify-between gap-3">
    <div><h1 class="m-0">پرونده پذیرش و مچ‌بند</h1><p class="text-muted-color m-0">پذیرش / جزئیات پرونده</p></div>
    @if(auth.can('list')){<a pButton severity="secondary" [outlined]="true" routerLink="/admission/list"><i class="pi pi-arrow-right"></i><span>بازگشت به فهرست</span></a>}@else{<a pButton severity="secondary" [outlined]="true" routerLink="/">بازگشت به صفحه اصلی</a>}
  </div>
  <app-request-state [loading]="busy()" [error]="error()"/>
  @if(success()){<p-message severity="success">{{success()}}</p-message>}
  @if(patient();as p){
    <p-panel header="مشخصات پرونده پذیرش">
      <div class="flex flex-wrap justify-between items-center gap-3 mb-4">
        <div class="flex items-center gap-3 min-w-0 max-w-full"><i class="pi pi-user text-2xl text-primary shrink-0"></i><div class="min-w-0 break-words"><h2 class="m-0">{{p.firstName}} {{p.lastName}}</h2><span class="text-muted-color">شماره پرونده: </span><span dir="ltr" class="admission-identifier">{{p.hisNumber}}</span></div></div>
        <div class="flex flex-wrap gap-2"><p-tag [value]="label(p.identityStatus)" [severity]="p.identityStatus==='Verified'?'success':p.identityStatus==='Mismatch'?'danger':'warn'"/><p-tag [value]="label(p.status)" severity="info"/></div>
      </div>
      <div class="grid grid-cols-12 gap-4 border-t border-surface pt-4">
        <div class="col-span-12 md:col-span-6 lg:col-span-4 xl:col-span-3"><div class="text-muted-color text-sm mb-1">نوع شناسه</div><div class="font-medium break-words">{{label(p.identificationType)}}</div></div>
        <div class="col-span-12 md:col-span-6 lg:col-span-4 xl:col-span-3"><div class="text-muted-color text-sm mb-1">شناسه هویتی</div><div class="font-medium break-words"><span dir="ltr">{{p.identificationNumber}}</span></div></div>
        <div class="col-span-12 md:col-span-6 lg:col-span-4 xl:col-span-3"><div class="text-muted-color text-sm mb-1">تاریخ تولد</div><div class="font-medium break-words">{{date(p.birthDate)||'نامشخص'}}</div></div>
        <div class="col-span-12 md:col-span-6 lg:col-span-4 xl:col-span-3"><div class="text-muted-color text-sm mb-1">جنسیت</div><div class="font-medium break-words">{{label(p.gender)}}</div></div>
        <div class="col-span-12 md:col-span-6 lg:col-span-4 xl:col-span-3"><div class="text-muted-color text-sm mb-1">تاریخ پذیرش</div><div class="font-medium break-words">{{date(p.admittedAt)}}</div></div>
        <div class="col-span-12 md:col-span-6 lg:col-span-4 xl:col-span-3"><div class="text-muted-color text-sm mb-1">گروه خونی ثبت‌شده</div><div class="font-medium break-words"><span dir="ltr">{{p.bloodGroup||'نامشخص'}}</span></div></div>
        <div class="col-span-12 md:col-span-6 lg:col-span-4 xl:col-span-3"><div class="text-muted-color text-sm mb-1">بخش / تخت</div><div class="font-medium break-words">{{p.ward}} / @if(p.roomName){ {{p.roomName}} / }{{p.bedNumber}}</div></div>
        <div class="col-span-12 md:col-span-6 lg:col-span-4 xl:col-span-3"><div class="text-muted-color text-sm mb-1">پزشک معالج</div><div class="font-medium break-words">{{p.physician}}</div></div>
        <div class="col-span-12 md:col-span-6 lg:col-span-4 xl:col-span-3"><div class="text-muted-color text-sm mb-1">نوع پذیرش</div><div class="font-medium break-words">{{p.admissionTypeName||label(p.admissionType)}}</div></div>
      </div>
      @if(p.allergy||p.alloantibody||p.transfusionHistory==='Reaction'){<p-message severity="warn" class="mt-4">هشدار سابقه: اطلاعات ثبت‌شده را پیش از اقدام بررسی کنید.</p-message>}
      @if(auth.can('list')&&auth.can('detail')&&auth.can('reviews')){
        <div class="flex flex-wrap gap-2 mt-4"><a pButton severity="secondary" [outlined]="true" routerLink="/admission/identity" [queryParams]="{guid:p.guid}"><i class="pi pi-id-card"></i><span>تطبیق هویت</span></a>
        @if(auth.can('history')){<a pButton severity="secondary" [outlined]="true" routerLink="/admission/history" [queryParams]="{guid:p.guid}">بررسی سوابق</a>}
        <a pButton severity="secondary" [outlined]="true" routerLink="/admission/discharge" [queryParams]="{guid:p.guid}">کنترل ترخیص</a></div>
      }
      <app-hemo-related-links [links]="relatedLinks()"/>
    </p-panel>
    <app-wristband [patient]="p"/>
    @if(auth.can('locationHistory')){<app-admission-location-history [guid]="p.guid"/>}
    @if(auth.can('identity')){<app-patient-identity-edit [patient]="p" (saved)="identitySaved()"/>}
    @if(auth.can('update')){
      <p-panel header="ویرایش اطلاعات بستری">
        <form #editUi="ngForm" (ngSubmit)="save()">
          <div class="grid grid-cols-12 gap-4">
            <div class="col-span-12 md:col-span-6 lg:col-span-4 xl:col-span-3"><app-input-string data-testid="detail-ward" Label="بخش" [Required]="true" [maxlength]="null" [Data]="form.controls.ward.value" [Submitted]="form.controls.ward.touched" (DataValueChange)="setText('ward',$event)"/></div>
            <div class="col-span-12 md:col-span-6 lg:col-span-4 xl:col-span-3"><app-input-string data-testid="detail-bedNumber" Label="شماره تخت" [Required]="true" [maxlength]="null" [Data]="form.controls.bedNumber.value" [Submitted]="form.controls.bedNumber.touched" (DataValueChange)="setText('bedNumber',$event)"/></div>
            @if(auth.can('careBedLookup')){<div class="col-span-12"><app-care-location-picker mode="lookup" [disabled]="busy()" (picked)="pickBed($event)"/>@if(bedGuid()){<small class="muted">اتاق: {{roomName()}} — تخت از فهرست مرکز انتخاب شده است.</small>}@else{<small class="muted">ورود دستی محل بستری برای سازگاری با پرونده‌های قبلی مجاز است.</small>}</div>}
            <div class="col-span-12 md:col-span-6 lg:col-span-4 xl:col-span-3"><app-input-string data-testid="detail-physician" Label="پزشک" [Required]="true" [maxlength]="null" [Data]="form.controls.physician.value" [Submitted]="form.controls.physician.touched" (DataValueChange)="setText('physician',$event)"/>@if(auth.can('physicianLookup')){<app-physician-picker [disabled]="busy()" (picked)="pickPhysician($event)"/>@if(physicianUserGuid()){<small class="muted">پزشک مرتبط با کاربر مرکز</small>}@else{<small class="muted">نام تاریخی یا ورود دستی</small>}}</div>
            <div class="col-span-12 md:col-span-6 lg:col-span-4 xl:col-span-3"><app-input-string data-testid="detail-insurance" Label="بیمه" [Required]="false" [maxlength]="null" [Data]="form.controls.insurance.value" [Submitted]="form.controls.insurance.touched" (DataValueChange)="setText('insurance',$event)"/>@if(auth.can('insuranceLookup')){<app-reference-picker mode="Insurance" [disabled]="busy()" (picked)="pickInsurance($event)"/>@if(insuranceGuid()){<small class="muted">بیمه مرتبط با اطلاعات پایه مرکز</small>}}</div>
            <div class="col-span-12 md:col-span-6 flex flex-col gap-2"><app-input-textarea Label="تشخیص" [Required]="false" [Rows]="2" FieldId="edit-diagnosis" [Control]="form.controls.diagnosis"/></div>
            <div class="col-span-12 md:col-span-6 flex flex-col gap-2"><app-input-textarea Label="توضیحات" [Required]="false" [Rows]="2" FieldId="edit-notes" [Control]="form.controls.notes"/></div>
          </div>
          <p class="text-muted-color mt-3">ویرایش اطلاعات بستری، بررسی آمادگی ترخیص را نیازمند بازبینی می‌کند.</p>
          <div class="flex flex-wrap gap-2 justify-end"><button pButton severity="secondary" [outlined]="true" type="button" (click)="load()">دریافت مجدد</button><button pButton severity="success" type="submit" [disabled]="busy()||form.invalid"><i class="pi pi-save"></i><span>ذخیره تغییرات</span></button></div>
        </form>
      </p-panel>
    }
  }
</div>
}@else{<p role="alert">نقش یا نشست تغییر کرده است. <a routerLink="/">بازگشت به صفحه اصلی</a></p>}`})
export class AdmissionDetailComponent implements OnInit,OnDestroy{
 readonly scope=inject(HemoPageScope);readonly auth=inject(AdmissionPageAccess);
 private params?:Subscription;private guid='';private sequence=0;
 private current(guid:string,seq:number){return this.scope.isCurrent()&&guid===this.guid&&seq===this.sequence;}
 private route=inject(ActivatedRoute);private api=inject(AdmissionsService);private fb=inject(FormBuilder);
 readonly patient=signal<AdmissionView|null>(null);readonly busy=signal(false);readonly error=signal<string|null>(null);readonly success=signal<string|null>(null);readonly date=isoToJalali;readonly label=label;
 readonly insuranceGuid=signal<string|null>(null);
 pickInsurance(row:ReferenceOption){const p=this.patient();if(!p||!this.auth.can('update')||!this.auth.can('insuranceLookup')||this.busy())return;this.form.controls.insurance.setValue(row.guid===p.insuranceGuid?p.insurance??'':row.name);this.form.controls.insurance.markAsDirty();this.insuranceGuid.set(row.guid);}
 readonly bedGuid=signal<string|null>(null);readonly roomName=signal<string|null>(null);
 pickBed(choice:CareChoice){const p=this.patient(),bed=choice.bed;if(!p||!bed||!this.auth.can('update')||!this.auth.can('careBedLookup')||this.busy())return;const same=bed.bedGuid===p.bedGuid;this.form.patchValue({ward:same?p.ward:bed.ward,bedNumber:same?p.bedNumber:bed.bedNumber});this.form.controls.ward.markAsDirty();this.form.controls.bedNumber.markAsDirty();this.bedGuid.set(bed.bedGuid);this.roomName.set(same?p.roomName??null:bed.roomName);}
 readonly physicianUserGuid=signal<string|null>(null);
 pickPhysician(row:PhysicianChoice){const p=this.patient();if(!p||!this.auth.can('update')||!this.auth.can('physicianLookup')||this.busy())return;this.form.controls.physician.setValue(row.userGuid===p.physicianUserGuid?p.physician:row.name);this.form.controls.physician.markAsDirty();this.physicianUserGuid.set(row.userGuid);}
 readonly form=this.fb.nonNullable.group({ward:['',Validators.required],bedNumber:['',Validators.required],physician:['',Validators.required],insurance:[''],diagnosis:[''],notes:['']});
 setText(key:'ward'|'bedNumber'|'physician'|'insurance',value:unknown){
   const control=this.form.controls[key];const next=typeof value==='string'?value:'';if(key==='physician'&&next!==control.value)this.physicianUserGuid.set(null);if(key==='insurance'&&next!==control.value)this.insuranceGuid.set(null);if((key==='ward'||key==='bedNumber')&&next!==control.value){this.bedGuid.set(null);this.roomName.set(null);}control.setValue(next);control.markAsDirty();
 }
 ngOnInit(){
   // Angular reuses the component for parameter-only navigation.
   this.params=this.route.paramMap.subscribe(params=>{
     const guid=params.get('guid')??'';
     if(guid===this.guid)return;
     this.guid=guid;this.success.set(null);this.patient.set(null);this.insuranceGuid.set(null);this.physicianUserGuid.set(null);this.bedGuid.set(null);this.roomName.set(null);this.form.reset();
     void this.load();
   });
 }
 ngOnDestroy(){this.params?.unsubscribe();this.scope.invalidate();++this.sequence;this.patient.set(null);this.insuranceGuid.set(null);this.physicianUserGuid.set(null);this.bedGuid.set(null);this.roomName.set(null);this.form.reset();}
 async load(){
   if(!this.scope.isCurrent()||!this.guid)return;
   const guid=this.guid,seq=++this.sequence;
   this.busy.set(true);this.error.set(null);this.patient.set(null);this.insuranceGuid.set(null);this.physicianUserGuid.set(null);this.bedGuid.set(null);this.roomName.set(null);
   try{
     await this.auth.load();
     if(!this.current(guid,seq))return;
     if(!this.auth.can('detail')){this.error.set('مجوز مشاهده پرونده تأیید نشده است.');return;}
     const p=await this.api.get(guid);
     if(!this.current(guid,seq))return;
     if(p.guid.toLowerCase()!==guid.toLowerCase())throw new Error('شناسه پرونده دریافتی مطابقت ندارد.');
     this.patient.set(p);this.insuranceGuid.set(p.insuranceGuid??null);this.physicianUserGuid.set(p.physicianUserGuid??null);this.bedGuid.set(p.bedGuid??null);this.roomName.set(p.roomName??null);
     this.form.patchValue({ward:p.ward,bedNumber:p.bedNumber,physician:p.physician,insurance:p.insurance??'',diagnosis:p.diagnosis??'',notes:p.notes??''});
   }catch(e){if(this.current(guid,seq)){this.error.set(message(e));this.patient.set(null);}}
   finally{if(this.current(guid,seq))this.busy.set(false);}
 }
 async identitySaved(){
   if(!this.scope.isCurrent()||!this.patient()||this.patient()?.guid.toLowerCase()!==this.guid.toLowerCase())return;
   this.success.set('اصلاح هویت ثبت شد. بررسی هویت و سوابق را مجدداً انجام دهید.');await this.load();
 }
 async save(){
   const p=this.patient(),guid=this.guid,seq=this.sequence;
   if(!this.auth.can('update')||!p||p.guid.toLowerCase()!==guid.toLowerCase()||this.busy()||this.form.invalid)return;
   this.busy.set(true);this.error.set(null);this.success.set(null);
   try{
     const v=this.form.getRawValue();
     await this.api.update({...v,...(this.insuranceGuid()?{insuranceGuid:this.insuranceGuid()}:{}),...(this.bedGuid()?{bedGuid:this.bedGuid()}:{}),...(this.physicianUserGuid()?{physicianUserGuid:this.physicianUserGuid()}:{}),guid:p.guid,version:p.version,insurance:v.insurance||null,diagnosis:v.diagnosis||null,notes:v.notes||null});
     if(!this.current(guid,seq))return;
     this.success.set('تغییرات ثبت شد.');await this.load();
   }catch(e){if(this.current(guid,seq))this.error.set(message(e));}
   finally{if(this.current(guid,seq))this.busy.set(false);}
 }

 readonly relatedLinks=computed(()=>{const item=this.patient();return item?this.related(item):[];});
 related(p:AdmissionView):RelatedLink[]{
   const query={admission:p.guid};
   const links:RelatedLink[]=[
     {label:'درخواست‌های خون پرونده',pattern:'/hemo/requests',commands:['/hemo/requests'],query},
     {label:'سوابق تحویل و تزریق',pattern:'/hemo/transfusion/records',commands:['/hemo/transfusion/records'],query}
   ];
   if(p.status==='Active')links.unshift(
     {label:'ثبت درخواست پرستار',pattern:'/hemo/requests/new',commands:['/hemo/requests/new'],query},
     {label:'ثبت درخواست پزشک',pattern:'/hemo/requests/orders',commands:['/hemo/requests/orders'],query});
   return links;
 }
}
