import { ReferencePickerComponent } from '../master-data/reference-picker.component';
import { MasterDataService, type AdmissionAlertDefinition, type ReferenceOption } from '../../core/api/master-data.service';
import { CareLocationPickerComponent } from '../master-data/care-location-picker.component';
import type { CareChoice } from '../../core/api/master-data.service';
import { PhysicianPickerComponent } from '../master-data/physician-picker.component';
import type { PhysicianChoice } from '../../core/api/master-data.service';
import { DateInputComponent } from '../../Shared/Components/date-input/date-input.component';
import { HemoPickerDatePipe,pickerToJalali } from '../../shared/hemo-picker-date';
import { HemoPageScope } from '../../core/hemo/hemo-page-scope';
import { HemoCompanyHttp } from '../../core/api/hemo-company-http';
import { AdmissionPageAccess } from './admission-page-access';
import { Component,OnInit,OnDestroy,inject,input,signal } from '@angular/core';
import { FormBuilder,FormsModule,ReactiveFormsModule,Validators } from '@angular/forms';
import { Router,RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { PanelModule } from 'primeng/panel';
import { DropdownComponent } from '../../Shared/Components/dropdown/dropdown.component';
import {InputTextareaComponent} from '../../Shared/Components/input-textarea/input-textarea.component';
import { MessageModule } from 'primeng/message';
import { InputStringComponent } from '../../Shared/Components/input-string/input-string.component';
import { CheckboxComponent } from '../../Shared/Components/checkbox/checkbox.component';
import { AdmissionsService,CreateAdmission } from '../../core/api/admissions.service';
import { RequestStateComponent } from '../../shared/components/request-state.component';
import { isoToJalali,jalaliToIso,normalizeDigits } from '../../shared/jalali-date';
import { BLOOD_GROUPS,isNationalId,message } from '../../shared/admission-utils';
@Component({selector:'app-admission-create',standalone:true,providers:[HemoPageScope,HemoCompanyHttp,AdmissionsService,AdmissionPageAccess,MasterDataService],imports:[DateInputComponent,HemoPickerDatePipe,FormsModule,ReactiveFormsModule,RouterLink,ButtonModule,PanelModule,DropdownComponent,InputTextareaComponent,MessageModule,InputStringComponent,CheckboxComponent,RequestStateComponent,PhysicianPickerComponent,CareLocationPickerComponent,ReferencePickerComponent],templateUrl:'./admission-create.component.html'})
export class AdmissionCreateComponent implements OnInit,OnDestroy{
 readonly pickerToJalali=pickerToJalali;
 readonly scope=inject(HemoPageScope);readonly auth=inject(AdmissionPageAccess);
 private master=inject(MasterDataService);
 readonly alertDefinitions=signal<AdmissionAlertDefinition[]>([]);
 readonly alertMetadataUnavailable=signal(false);
 ngOnInit(){void this.loadAdmissionMetadata();}
 async loadAdmissionMetadata(){
   await this.auth.load();
   if(!this.scope.isCurrent()||!this.canCreate()||!this.auth.can('admissionAlertLookup'))return;
   try{const rows=await this.master.admissionAlertDefinitions();if(this.scope.isCurrent())this.alertDefinitions.set(rows);}
   catch{if(this.scope.isCurrent())this.alertMetadataUnavailable.set(true);}
 }
 alertNote(code:string){return this.alertDefinitions().find(x=>x.code===code)?.name??null;}
 ngOnDestroy(){this.scope.invalidate();this.alertDefinitions.set([]);this.admissionTypeGuid.set(null);this.admissionTypeName.set(null);this.insuranceGuid.set(null);this.physicianUserGuid.set(null);this.bedGuid.set(null);this.roomName.set(null);this.wardCode.set(null);this.form.reset();}
 canCreate(){return this.auth.can('create')&&this.auth.can('find')&&this.auth.can('detail');}
 readonly compact=input(false);
 private fb=inject(FormBuilder);private api=inject(AdmissionsService);private router=inject(Router);
 readonly bloodGroups=BLOOD_GROUPS;readonly busy=signal(false);readonly lookupBusy=signal(false);readonly error=signal<string|null>(null);readonly notice=signal<string|null>(null);
 readonly manualMode=signal(false);
 catalogAvailable(){return this.auth.can('careBedLookup')&&this.auth.can('physicianLookup')&&this.auth.can('admissionTypeLookup')&&this.auth.can('insuranceLookup');}
 catalogMode(){return this.catalogAvailable()&&!this.manualMode();}
 toggleManualMode(){
   if(!this.catalogAvailable()||this.busy()||this.lookupBusy())return;
   if(!this.manualMode()){this.manualMode.set(true);}
   else{
     this.manualMode.set(false);
     if(!this.bedGuid()){this.form.patchValue({ward:'',bedNumber:''});this.setWardCode(null);}
     if(!this.physicianUserGuid())this.form.controls.physician.setValue('');
     if(!this.insuranceGuid())this.form.controls.insurance.setValue('');
     this.form.controls.hisNumber.setValue('');
   }
   this.error.set(null);
 }
 clearInsurance(){if(this.busy()||this.lookupBusy())return;this.insuranceGuid.set(null);this.form.controls.insurance.setValue('');}
 readonly admissionTypeGuid=signal<string|null>(null);readonly admissionTypeName=signal<string|null>(null);
 pickAdmissionType(row:ReferenceOption){if(!this.canCreate()||!this.auth.can('admissionTypeLookup')||this.busy()||this.lookupBusy())return;this.admissionTypeGuid.set(row.guid);this.admissionTypeName.set(row.name);}
 readonly insuranceGuid=signal<string|null>(null);
 pickInsurance(row:ReferenceOption){if(!this.canCreate()||!this.auth.can('insuranceLookup')||this.busy()||this.lookupBusy())return;this.form.controls.insurance.setValue(row.name);this.form.controls.insurance.markAsDirty();this.insuranceGuid.set(row.guid);}
 readonly bedGuid=signal<string|null>(null);readonly roomName=signal<string|null>(null);readonly wardCode=signal<string|null>(null);
 automaticCaseNumber(){return !!this.bedGuid()&&!!this.wardCode();}
 private setWardCode(code:string|null){this.wardCode.set(code);const control=this.form.controls.hisNumber;if(code){control.setValue('');control.clearValidators();}else{control.setValidators([Validators.required,Validators.maxLength(64)]);}control.updateValueAndValidity();}
 pickBed(choice:CareChoice){const bed=choice.bed;if(!bed||!this.canCreate()||!this.auth.can('careBedLookup')||this.busy()||this.lookupBusy())return;this.form.patchValue({ward:bed.ward,bedNumber:bed.bedNumber});this.form.controls.ward.markAsDirty();this.form.controls.bedNumber.markAsDirty();this.bedGuid.set(bed.bedGuid);this.roomName.set(bed.roomName);this.setWardCode(bed.wardCode??null);}
 private identityRevision=0;
 readonly preview=signal(false);readonly physicianUserGuid=signal<string|null>(null);
 pickPhysician(row:PhysicianChoice){if(!this.canCreate()||!this.auth.can('physicianLookup')||this.busy()||this.lookupBusy())return;this.form.controls.physician.setValue(row.name);this.form.controls.physician.markAsDirty();this.physicianUserGuid.set(row.userGuid);}
 readonly form=this.fb.nonNullable.group({
   identificationType:['NationalId'],identificationNumber:[''],firstName:['',Validators.maxLength(100)],lastName:['',Validators.maxLength(100)],fatherName:['',Validators.maxLength(100)],birthDate:[''],gender:['Unknown'],mobile:['',Validators.maxLength(32)],
   hisNumber:['',[Validators.required,Validators.maxLength(64)]],ward:['',[Validators.required,Validators.maxLength(100)]],bedNumber:['',[Validators.required,Validators.maxLength(64)]],physician:['',[Validators.required,Validators.maxLength(100)]],admissionType:['Inpatient'],diagnosis:['',Validators.maxLength(500)],insurance:['',Validators.maxLength(100)],bloodGroup:[''],transfusionHistory:['Unknown'],allergy:[false],leukoreduced:[false],irradiated:[false],alloantibody:[false],notes:['',Validators.maxLength(2000)]
 });
 readonly identificationOptions=[{value:'NationalId',label:'کد ملی'},{value:'Passport',label:'گذرنامه / شناسه اتباع'},{value:'Unknown',label:'مجهول‌الهویه'}];
 readonly genderOptions=[{value:'Unknown',label:'نامشخص'},{value:'Female',label:'زن'},{value:'Male',label:'مرد'}];
 readonly admissionOptions=[{value:'Inpatient',label:'بستری'},{value:'Emergency',label:'اورژانس'},{value:'Outpatient',label:'سرپایی'}];
 readonly historyOptions=[{value:'Unknown',label:'نامشخص / بررسی نشده'},{value:'None',label:'بدون سابقه'},{value:'Previous',label:'تزریق قبلی بدون عارضه'},{value:'Reaction',label:'سابقه واکنش نامطلوب'}];
 readonly bloodOptions=[{value:'',label:'ثبت نشده / نامشخص'},...BLOOD_GROUPS.map(value=>({value,label:value}))];
 // Shared company controls emit values rather than implementing ControlValueAccessor.
 // Keep the original nonNullable reactive model as the sole submission/validation source.
 setText(key:'identificationNumber'|'firstName'|'lastName'|'fatherName'|'birthDate'|'mobile'|'hisNumber'|'ward'|'bedNumber'|'physician'|'insurance',value:unknown){
   const control=this.form.controls[key];const next=typeof value==='string'?value:'';if(this.busy()||(this.catalogMode()&&['hisNumber','ward','bedNumber','physician','insurance'].includes(key)))return;if(key==='identificationNumber'&&normalizeDigits(next).trim()!==normalizeDigits(control.value).trim()){++this.identityRevision;this.notice.set(null);this.error.set(null);if(control.value.trim())this.clearPatientFields();}if(key==='physician'&&next!==control.value)this.physicianUserGuid.set(null);if(key==='insurance'&&next!==control.value)this.insuranceGuid.set(null);if((key==='ward'||key==='bedNumber')&&next!==control.value){this.bedGuid.set(null);this.roomName.set(null);this.setWardCode(null);}if(key==='hisNumber'&&this.automaticCaseNumber())return;control.setValue(next);control.markAsDirty();
 }
 setFlag(key:'allergy'|'leukoreduced'|'irradiated'|'alloantibody',value:unknown){
   const control=this.form.controls[key];control.setValue(value===true);control.markAsDirty();
 }
 setChoice(key:'identificationType'|'gender'|'admissionType'|'bloodGroup'|'transfusionHistory',value:unknown){
   if(this.busy()||typeof value!=='string')return;
   const control=this.form.controls[key];if(control.value===value)return;
   control.setValue(value);control.markAsDirty();
   if(key==='identificationType')this.identityChanged();
 }
 private clearPatientFields(){
   this.form.patchValue({firstName:'',lastName:'',fatherName:'',birthDate:'',gender:'Unknown',mobile:'',diagnosis:'',insurance:'',bloodGroup:'',transfusionHistory:'Unknown',allergy:false,leukoreduced:false,irradiated:false,alloantibody:false,notes:''});
   this.insuranceGuid.set(null);this.preview.set(false);
 }
 identityChanged(){++this.identityRevision;this.notice.set(null);this.error.set(null);this.form.controls.identificationNumber.setValue('');this.clearPatientFields();}
 unknown(){if(this.busy()||this.form.controls.identificationType.value==='Unknown')return;this.form.controls.identificationType.setValue('Unknown');this.identityChanged();}
 async lookup(){
   if(!this.canCreate()||this.lookupBusy()||this.busy())return;
   const type=this.form.controls.identificationType.value;const id=normalizeDigits(this.form.controls.identificationNumber.value).trim();
   if(type==='Unknown')return;
   if(!id||(type==='NationalId'&&!isNationalId(id))){this.error.set('شناسه هویتی معتبر وارد کنید.');return;}
   this.error.set(null);this.notice.set(null);this.lookupBusy.set(true);const revision=this.identityRevision;
   try{const p=await this.api.find(type,id);if(!this.scope.isCurrent()||revision!==this.identityRevision||this.form.controls.identificationType.value!==type||normalizeDigits(this.form.controls.identificationNumber.value).trim()!==id)return;
     if(p){this.form.patchValue({firstName:p.firstName,lastName:p.lastName,fatherName:p.fatherName??'',birthDate:isoToJalali(p.birthDate),gender:p.gender,mobile:p.mobile??''});this.notice.set('پرونده هویتی در مرکز جاری یافت شد؛ پذیرش جدید برای همین بیمار ثبت می‌شود.');}
     else this.notice.set('پرونده‌ای با این شناسه در مرکز جاری یافت نشد. در صورت اطمینان از هویت، بیمار جدید ثبت کنید.');
   }catch(e){if(this.scope.isCurrent()&&revision===this.identityRevision)this.error.set(message(e));}finally{if(this.scope.isCurrent())this.lookupBusy.set(false);}
 }
 async submit(){
  if(!this.canCreate()||this.busy()||this.lookupBusy())return;
  this.error.set(null);this.notice.set(null);this.form.markAllAsTouched();
  if(this.catalogMode()&&(!this.bedGuid()||!this.wardCode()||!this.physicianUserGuid()||!this.admissionTypeGuid()||(!this.insuranceGuid()&&this.form.controls.insurance.value.trim()))){
    this.error.set('تختِ بخش دارای کد، پزشک و نوع پذیرش را از اطلاعات پایه انتخاب کنید. بیمه اختیاری است و در صورت ثبت باید از فهرست انتخاب شود.');return;
  }
  if(this.form.invalid){this.error.set('فیلدهای الزامی و محدودیت طول را بررسی کنید.');return;}
  if(this.auth.can('admissionTypeLookup')&&!this.admissionTypeGuid()){this.error.set('نوع پذیرش را از اطلاعات پایه انتخاب کنید.');return;}
  const v=this.form.getRawValue();const id=normalizeDigits(v.identificationNumber).trim();const birth=v.birthDate?jalaliToIso(v.birthDate):null;
  if(v.identificationType!=='Unknown'&&(!v.firstName.trim()||!v.lastName.trim()||!birth||!id)){this.error.set('نام، نام خانوادگی، تاریخ تولد و شناسه هویتی الزامی است.');return;}
  if(v.identificationType==='NationalId'&&!isNationalId(id)){this.error.set('کد ملی نامعتبر است.');return;}
  if(v.birthDate&&!birth){this.error.set('تاریخ تولد معتبر نیست.');return;}
  const req:CreateAdmission={...v,...(this.catalogMode()?{useCatalog:true}:{}),...(this.admissionTypeGuid()?{admissionTypeGuid:this.admissionTypeGuid()}:{}),...(this.insuranceGuid()?{insuranceGuid:this.insuranceGuid()}:{}),...(this.bedGuid()?{bedGuid:this.bedGuid()}:{}),...(this.physicianUserGuid()?{physicianUserGuid:this.physicianUserGuid()}:{}),identificationNumber:v.identificationType==='Unknown'?'':id,birthDate:birth,firstName:v.firstName.trim(),lastName:v.lastName.trim(),hisNumber:this.automaticCaseNumber()?'':normalizeDigits(v.hisNumber).trim(),fatherName:v.fatherName.trim()||null,mobile:normalizeDigits(v.mobile).trim()||null,diagnosis:v.diagnosis.trim()||null,insurance:v.insurance.trim()||null,bloodGroup:v.bloodGroup||null,notes:v.notes.trim()||null};
  this.busy.set(true);
  try{const guid=await this.api.create(req);if(!this.scope.isCurrent())return;await this.router.navigate(['/admission/detail',guid],{queryParams:{created:1}});}
  catch(e){if(this.scope.isCurrent())this.error.set(message(e));}finally{if(this.scope.isCurrent())this.busy.set(false);}
 }
}
