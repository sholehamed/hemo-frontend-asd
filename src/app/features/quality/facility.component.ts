import { BaseComponent } from '../../Shared/base/base.component';
import {Component,OnInit,OnDestroy,inject,signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ButtonModule} from 'primeng/button';
import {PanelModule} from 'primeng/panel';
import {InputTextModule} from 'primeng/inputtext';
import {InputTextareaComponent} from '../../Shared/Components/input-textarea/input-textarea.component';
import {InputStringComponent} from '../../Shared/Components/input-string/input-string.component';

import {HemoPageScope} from '../../core/hemo/hemo-page-scope';
import {HemoCompanyHttp} from '../../core/api/hemo-company-http';
import {QualityPageAccess} from './quality-page-access';
import {QualityService} from '../../core/api/quality.service';
import {RequestStateComponent} from '../../shared/components/request-state.component';
import {message} from '../../shared/admission-utils';
import {Facility} from './quality-model';
import {bankDateTime} from '../blood-bank/bank-time';
@Component({standalone:true,providers:[HemoPageScope,HemoCompanyHttp,QualityService,QualityPageAccess],imports:[BaseComponent,FormsModule,ButtonModule,PanelModule,InputTextModule,InputTextareaComponent,InputStringComponent,RequestStateComponent],template:`
@if(scope.isCurrent()){
<section class="heading"><p class="eyebrow">HEMO / تنظیمات</p><h1>اطلاعات پایه مرکز و مراجع گزارش</h1></section>
@if(auth.loading()){<app-request-state [loading]="true" [error]="null"/>}@else if(!auth.qualityCan('facility')){<section class="panel"><h2>مجوز مشاهده اطلاعات مرکز ندارید.</h2></section>}@else{
<div class="notice info">این صفحه فقط اطلاعات پایه مرکز HEMO را نگه می‌دارد. تنظیمات امنیتی، آستانه بالینی، HIS، SMS، بکاپ و کلیدهای سرویس بدون قرارداد و مجوز سازمانی تغییر نمی‌کنند.</div><app-request-state [loading]="busy()||saving()" [error]="error()"/>@if(success()){<div class="notice success">{{success()}}</div>}
@if(loaded()){<p-panel header="مشخصات مرکز"><form class="form-grid" (ngSubmit)="save()"><div><app-input-string Label="نام مرکز" [Required]="true" [maxlength]="200" [ReadOnly]="busy()||saving()||!auth.qualityCan('facilitySave')" [Data]="form.facilityName" (DataValueChange)="form.facilityName=$event??''"/></div><div><app-input-string Label="کد اعتباربخشی" [Required]="false" [maxlength]="100" [ReadOnly]="busy()||saving()||!auth.qualityCan('facilitySave')" [Data]="form.accreditationCode" (DataValueChange)="form.accreditationCode=$event??null"/></div><div><app-input-string Label="رئیس مرکز / کمیته" [Required]="false" [maxlength]="200" [ReadOnly]="busy()||saving()||!auth.qualityCan('facilitySave')" [Data]="form.chair" (DataValueChange)="form.chair=$event??null"/></div><div><app-input-string Label="دبیر کمیته" [Required]="false" [maxlength]="200" [ReadOnly]="busy()||saving()||!auth.qualityCan('facilitySave')" [Data]="form.secretary" (DataValueChange)="form.secretary=$event??null"/></div><div><app-input-string Label="مسئول هموویژیلانس" [Required]="false" [maxlength]="200" [ReadOnly]="busy()||saving()||!auth.qualityCan('facilitySave')" [Data]="form.officer" (DataValueChange)="form.officer=$event??null"/></div><div><app-input-string Label="مرکز انتقال خون پشتیبان" [Required]="false" [maxlength]="200" [ReadOnly]="busy()||saving()||!auth.qualityCan('facilitySave')" [Data]="form.bloodCenter" (DataValueChange)="form.bloodCenter=$event??null"/></div><div><app-input-string Label="کد پایگاه" [Required]="false" [maxlength]="100" [ReadOnly]="busy()||saving()||!auth.qualityCan('facilitySave')" [Data]="form.bloodCenterCode" (DataValueChange)="form.bloodCenterCode=$event??null"/></div><app-input-textarea Label="پانویس گزارش‌های داخلی" class="wide" [Required]="false" [Rows]="2" [maxlength]="1000" FieldName="footer" [Disabled]="busy()||saving()||!auth.qualityCan('facilitySave')" [Data]="form.reportFooter" (DataValueChange)="form.reportFooter=$event"/>@if(auth.qualityCan('facilitySave')){<app-input-textarea Label="شرح تغییر" class="wide" [Required]="true" [Rows]="2" [maxlength]="4000" FieldName="notes" [Disabled]="busy()||saving()" [Data]="notes" (DataValueChange)="notes=$event"/><button pButton severity="success" [disabled]="busy()||saving()">ذخیره اطلاعات پایه</button>}<button pButton severity="secondary" [outlined]="true" type="button" [disabled]="busy()" (click)="load()">دریافت مجدد</button></form></p-panel><section class="panel"><h2>تاریخچه تغییرات (۱۰۰ مورد اخیر)</h2><app-base [LocalRows]="form.history??[]" [LocalColumnCount]="4" LocalMinWidth="42rem" LocalLabel="تاریخچه تغییرات اطلاعات مرکز" LocalEmptyMessage="تغییری ثبت نشده است."><ng-template #Header><tr><th>زمان</th><th>شناسه کاربر</th><th>دلیل</th><th>قبل / بعد</th></tr></ng-template><ng-template #Body let-e><tr><td>{{date(e.occurredAt)}}</td><td>{{e.actorUserGuid}}</td><td class="base-history-text">{{e.notes}}</td><td class="base-history-text"><details><summary>جزئیات تغییر</summary><p>قبل</p><pre style="white-space:pre-wrap;overflow-wrap:anywhere">{{e.previousJson||'—'}}</pre><p>بعد</p><pre style="white-space:pre-wrap;overflow-wrap:anywhere">{{e.currentJson}}</pre></details></td></tr></ng-template></app-base></section>}}
} @else {<p role="alert">نقش یا نشست تغییر کرده است.</p>}
`})
export class FacilityComponent implements OnInit,OnDestroy{
 readonly scope=inject(HemoPageScope);readonly auth=inject(QualityPageAccess);private api=inject(QualityService);readonly loaded=signal(false);readonly busy=signal(false);readonly saving=signal(false);readonly error=signal<string|null>(null);readonly success=signal<string|null>(null);
 readonly date=bankDateTime;
 form:Facility={facilityName:'',accreditationCode:null,chair:null,secretary:null,officer:null,bloodCenter:null,bloodCenterCode:null,reportFooter:null,version:null};notes='';
 private clear(){this.loaded.set(false);this.form={facilityName:'',accreditationCode:null,chair:null,secretary:null,officer:null,bloodCenter:null,bloodCenterCode:null,reportFooter:null,version:null};this.notes='';}
 async ngOnInit(){await this.auth.load();if(this.auth.qualityCan('facility'))await this.load();}
 ngOnDestroy(){this.scope.invalidate();this.clear();this.success.set(null);}
 async load(){if(!this.auth.qualityCan('facility')||this.busy()||this.saving())return;this.busy.set(true);this.error.set(null);this.clear();try{const data=await this.api.facility();if(this.scope.isCurrent()){this.form=data;this.loaded.set(true);}}catch(e){if(this.scope.isCurrent())this.error.set(message(e));}finally{if(this.scope.isCurrent())this.busy.set(false);}}
 async save(){if(!this.loaded()||!this.auth.qualityCan('facility')||!this.auth.qualityCan('facilitySave')||this.busy()||this.saving())return;this.error.set(null);this.success.set(null);
   if(!this.form.facilityName.trim()||!this.notes.trim()){this.error.set('نام مرکز و شرح تغییر لازم است.');return;}if(!window.confirm('اطلاعات پایه مرکز ذخیره شود؟'))return;
   this.saving.set(true);try{const {history,...input}=this.form;await this.api.saveFacility({...input,notes:this.notes});if(!this.scope.isCurrent())return;this.saving.set(false);await this.load();if(this.scope.isCurrent())this.success.set('اطلاعات پایه ثبت شد.');}
   catch(e){if(this.scope.isCurrent())this.error.set(message(e));}finally{if(this.scope.isCurrent())this.saving.set(false);}
 }
}
