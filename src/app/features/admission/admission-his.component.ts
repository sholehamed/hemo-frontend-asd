import { BaseComponent } from '../../Shared/base/base.component';
import { Component,OnInit,OnDestroy,inject,signal } from '@angular/core';
import { HemoPageScope } from '../../core/hemo/hemo-page-scope';
import { HemoCompanyHttp } from '../../core/api/hemo-company-http';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { AdmissionView,AdmissionsService } from '../../core/api/admissions.service';
import { RequestStateComponent } from '../../shared/components/request-state.component';
import { message,fa } from '../../shared/admission-utils';
@Component({standalone:true,providers:[HemoPageScope,HemoCompanyHttp,AdmissionsService],imports:[BaseComponent,RouterLink,ButtonModule,RequestStateComponent],template:`
@if(scope.isCurrent()){
<section class="heading"><p class="eyebrow">پذیرش / ارتباط با سامانه‌ها</p><h1>مرکز همگام‌سازی سرویس‌ها (Integration Engine)</h1><p class="muted">پایش آمادگی اتصال سرویس‌های بیرونی و پرونده‌های موجود</p></section>
<div class="notice warn"><strong>اتصال سرویس بیرونی تعریف نشده است</strong>قرارداد و آدرس سرویس HIS، ثبت احوال و IBTO در این مرحله در اختیار پروژه قرار نگرفته است. تا زمان تعریف اتصال، هیچ پیام موفقیت ساختگی یا ارسال واقعی نمایش داده نمی‌شود.</div>
<div class="metric-grid">@for(x of ['HIS / پذیرش','ثبت احوال / هویت','IBTO / سوابق خون'];track x){<div class="metric warn"><strong style="font-size:18px">{{x}}</strong><span class="status-pill Pending">پیکربندی نشده</span></div>}</div>
<section class="panel"><div class="patient-title"><h2>پرونده‌های اخیر ثبت‌شده در HEMO</h2><button pButton severity="secondary" [outlined]="true" (click)="load()" [disabled]="busy()">به‌روزرسانی فهرست</button></div><p class="muted">این جدول صف ارسال HIS نیست؛ فقط پرونده‌های داخلی قابل بازیابی را نمایش می‌دهد.</p>
<app-request-state [loading]="busy()" [error]="error()"/><app-base [LocalRows]="rows()" [LocalColumnCount]="4" LocalMinWidth="32rem" LocalLabel="پرونده‌های اخیر HEMO" LocalEmptyMessage="پرونده‌ای موجود نیست."><ng-template #Header><tr><th>شناسه پرونده</th><th>بیمار</th><th>بخش</th><th>وضعیت اتصال بیرونی</th></tr></ng-template><ng-template #Body let-p><tr><td>{{p.hisNumber}}</td><td>{{p.firstName}} {{p.lastName}}</td><td>{{p.ward}}</td><td><span class="status-pill Pending">ارسال ارزیابی نشده</span></td></tr></ng-template></app-base>
<div class="actions"><button pButton disabled>اجرای همگام‌سازی</button><button pButton severity="secondary" [outlined]="true" disabled>تست اتصال HIS</button><button pButton severity="secondary" [outlined]="true" disabled>ارسال مجدد</button></div></section>
<section class="panel"><h2>کنسول پیام‌های تبادل</h2><p class="muted">هنوز Connector پیکربندی نشده و لاگ تبادل واقعی وجود ندارد.</p></section>
} @else {<p role="alert">نقش یا نشست تغییر کرده است. <a routerLink="/">بازگشت به صفحه اصلی</a></p>}
`})
export class AdmissionHisComponent implements OnInit,OnDestroy{
 readonly scope=inject(HemoPageScope);private sequence=0;
 private api=inject(AdmissionsService);readonly rows=signal<AdmissionView[]>([]);readonly busy=signal(false);readonly error=signal<string|null>(null);readonly fa=fa;
 ngOnInit(){void this.load();}
 ngOnDestroy(){this.scope.invalidate();++this.sequence;this.rows.set([]);}
 async load(){if(!this.scope.isCurrent())return;const seq=++this.sequence;this.busy.set(true);this.error.set(null);try{const result=await this.api.list({pageNumber:1,pageSize:20});if(this.scope.isCurrent()&&seq===this.sequence)this.rows.set(result.data);}catch(e){if(this.scope.isCurrent()&&seq===this.sequence){this.rows.set([]);this.error.set(message(e));}}finally{if(this.scope.isCurrent()&&seq===this.sequence)this.busy.set(false);}}
}
