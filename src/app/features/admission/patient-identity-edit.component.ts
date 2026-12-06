import { DateInputComponent } from '../../Shared/Components/date-input/date-input.component';
import { HemoPickerDatePipe,pickerToJalali } from '../../shared/hemo-picker-date';
import { Component,OnDestroy,inject,input,output,signal,effect } from '@angular/core';
import { HemoPageScope } from '../../core/hemo/hemo-page-scope';
import { AdmissionPageAccess } from './admission-page-access';
import { FormBuilder,FormsModule,Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import {InputTextareaComponent} from '../../Shared/Components/input-textarea/input-textarea.component';
import { InputStringComponent } from '../../Shared/Components/input-string/input-string.component';
import { DropdownComponent } from '../../Shared/Components/dropdown/dropdown.component';
import { AdmissionView,AdmissionsService } from '../../core/api/admissions.service';
import { RequestStateComponent } from '../../shared/components/request-state.component';
import { isoToJalali,jalaliToIso,normalizeDigits } from '../../shared/jalali-date';
import { isNationalId,message } from '../../shared/admission-utils';
@Component({selector:'app-patient-identity-edit',standalone:true,imports:[DateInputComponent,HemoPickerDatePipe,FormsModule,ButtonModule,InputTextareaComponent,InputStringComponent,DropdownComponent,RequestStateComponent],template:`
<section class="panel"><div class="patient-title"><h2>اصلاح مشخصات هویتی بیمار</h2><button pButton severity="secondary" [outlined]="true" type="button" (click)="open.set(!open())">{{open()?'بستن':patient().identificationType==='Unknown'?'تعیین هویت بیمار':'ویرایش مشخصات'}}</button></div>
@if(open()){
<div class="notice warn">پس از اصلاح مشخصات، تطبیق هویت و بررسی سوابق قبلی باید مجدداً انجام شوند. تغییر شناسه قطعی و ادغام پرونده تکراری خودکار نیست.</div>
<form (ngSubmit)="save()"><div class="form-grid">
<div><app-dropdown Label="نوع شناسه" [ControlledOptions]="true" DataIdName="value" OptionName="label" [Options]="identificationOptions" [ReadOnly]="busy()||form.controls.identificationType.disabled" [Data]="form.controls.identificationType.value" (DataValueChange)="setField('identificationType',$event)"/></div>
<div><app-input-string Label="شناسه" Direction="ltr" [Required]="false" [maxlength]="64" [ReadOnly]="busy()||form.controls.identificationNumber.disabled" [Data]="form.controls.identificationNumber.value" (DataValueChange)="setField('identificationNumber',$event)"/></div>
<div><app-input-string Label="نام" Direction="rtl" [Required]="true" [maxlength]="100" [ReadOnly]="busy()||form.controls.firstName.disabled" [Data]="form.controls.firstName.value" (DataValueChange)="setField('firstName',$event)"/></div><div><app-input-string Label="نام خانوادگی" Direction="rtl" [Required]="true" [maxlength]="100" [ReadOnly]="busy()||form.controls.lastName.disabled" [Data]="form.controls.lastName.value" (DataValueChange)="setField('lastName',$event)"/></div><div><app-input-string Label="نام پدر" Direction="rtl" [Required]="false" [maxlength]="100" [ReadOnly]="busy()||form.controls.fatherName.disabled" [Data]="form.controls.fatherName.value" (DataValueChange)="setField('fatherName',$event)"/></div><div><app-date-input Label="تاریخ تولد" [Standalone]="true" [ReadOnly]="busy()" [Data]="form.controls.birthDate.value | hemoPickerDate" (DataValueChange)="setField('birthDate',pickerToJalali($event))"/></div>
<div><app-dropdown Label="جنسیت" [ControlledOptions]="true" DataIdName="value" OptionName="label" [Options]="genderOptions" [ReadOnly]="busy()" [Data]="form.controls.gender.value" (DataValueChange)="setField('gender',$event)"/></div><div><app-input-string Label="تلفن همراه" Direction="ltr" [maxlength]="32" [ReadOnly]="busy()" [Data]="form.controls.mobile.value" (DataValueChange)="setField('mobile',$event)"/></div>
<app-input-textarea Label="دلیل مستند اصلاح *" class="wide" [Required]="false" [Rows]="3" [maxlength]="2000" FieldName="reason" [Disabled]="busy()" [Data]="form.controls.reason.value" (DataValueChange)="setField('reason',$event)"/></div>
<app-request-state [loading]="busy()" [error]="error()"/><div class="actions"><button pButton severity="success" [disabled]="busy()||form.invalid">ثبت اصلاح هویت</button><button pButton severity="secondary" [outlined]="true" type="button" (click)="open.set(false)">انصراف</button></div></form>
}
</section>`})
export class PatientIdentityEditComponent implements OnDestroy{
 readonly pickerToJalali=pickerToJalali;
 readonly identificationOptions=[{value:'Unknown',label:'مجهول‌الهویه'},{value:'NationalId',label:'کد ملی'},{value:'Passport',label:'گذرنامه'}];
 readonly genderOptions=[{value:'Unknown',label:'نامشخص'},{value:'Female',label:'زن'},{value:'Male',label:'مرد'}];
 setField(key:'identificationType'|'identificationNumber'|'firstName'|'lastName'|'fatherName'|'birthDate'|'gender'|'mobile'|'reason',value:unknown){
   const control=this.form.controls[key];if(this.busy()||control.disabled)return;
   const next=typeof value==='string'?value:'';
   if(key==='identificationType'&&!this.identificationOptions.some(x=>x.value===next))return;
   if(key==='gender'&&!this.genderOptions.some(x=>x.value===next))return;
   control.setValue(next);control.markAsDirty();
 }
 private readonly scope=inject(HemoPageScope,{optional:true});private readonly access=inject(AdmissionPageAccess,{optional:true});private destroyed=false;
 private current(guid:string){return !this.destroyed&&(!this.scope||this.scope.isCurrent())&&(!this.access||this.access.can('identity'))&&this.patient().guid===guid;}
 ngOnDestroy(){this.destroyed=true;this.form.reset();}
 readonly patient=input.required<AdmissionView>();readonly saved=output<void>();readonly open=signal(false);readonly busy=signal(false);readonly error=signal<string|null>(null);
 private api=inject(AdmissionsService);private fb=inject(FormBuilder);
 readonly form=this.fb.nonNullable.group({identificationType:['Unknown'],identificationNumber:[''],firstName:['',Validators.required],lastName:['',Validators.required],fatherName:[''],birthDate:[''],gender:['Unknown'],mobile:[''],reason:['',[Validators.required,Validators.maxLength(2000)]]});
 constructor(){effect(()=>{const p=this.patient();this.form.patchValue({identificationType:p.identificationType,identificationNumber:p.identificationNumber,firstName:p.firstName,lastName:p.lastName,fatherName:p.fatherName??'',birthDate:isoToJalali(p.birthDate),gender:p.gender,mobile:p.mobile??'',reason:''});if(p.identificationType!=='Unknown'){this.form.controls.identificationType.disable();this.form.controls.identificationNumber.disable();}else{this.form.controls.identificationType.enable();this.form.controls.identificationNumber.enable();}});}
 async save(){if(!this.current(this.patient().guid)||this.busy()||this.form.invalid)return;this.error.set(null);const p=this.patient(),v=this.form.getRawValue(),birth=v.birthDate?jalaliToIso(v.birthDate):null,id=normalizeDigits(v.identificationNumber).trim();
   if((v.identificationType!=='Unknown'&&(!birth||!id))||(v.birthDate&&!birth)||(v.identificationType==='NationalId'&&!isNationalId(id))){this.error.set('شناسه و تاریخ تولد را بررسی کنید.');return;}
   if(!window.confirm('اصلاح مشخصات باعث نیاز به بررسی مجدد هویت و سوابق می‌شود. ثبت شود؟'))return;
   if(!this.current(p.guid))return;
   this.busy.set(true);try{await this.api.updateIdentity({...v,guid:p.guid,version:p.version,identificationNumber:id,birthDate:birth,mobile:normalizeDigits(v.mobile)||null,fatherName:v.fatherName||null});if(!this.current(p.guid))return;this.open.set(false);this.saved.emit();}
   catch(e){if(this.current(p.guid))this.error.set(message(e));}finally{if(this.current(p.guid))this.busy.set(false);}
 }
}
