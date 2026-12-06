import { BaseComponent } from '../../Shared/base/base.component';
import { Component,OnDestroy,inject,input,output,signal } from '@angular/core';
import { HemoPageScope } from '../../core/hemo/hemo-page-scope';
import { AdmissionPageAccess } from './admission-page-access';
import { FormsModule } from '@angular/forms';
import {ButtonModule} from 'primeng/button';
import {InputStringComponent} from '../../Shared/Components/input-string/input-string.component';
import { AdmissionsService,AdmissionView } from '../../core/api/admissions.service';
import { RequestStateComponent } from '../../shared/components/request-state.component';
import { message,label } from '../../shared/admission-utils';
import { normalizeDigits } from '../../shared/jalali-date';
@Component({selector:'app-admission-picker',standalone:true,imports:[BaseComponent,FormsModule,ButtonModule,InputStringComponent,RequestStateComponent],template:`
<section class="panel no-print"><h2>انتخاب پرونده بیمار</h2><form (ngSubmit)="find()" class="actions"><div style="flex:1;min-width:0"><app-input-string Label="نام، شناسه، شماره پرونده یا بارکد" [maxlength]="null" [ReadOnly]="busy()||disabled()" [Data]="search" (DataValueChange)="search=$event??''"/></div><button pButton [disabled]="busy()||disabled()">جستجو</button><button pButton severity="secondary" [outlined]="true" type="button" [disabled]="disabled()||busy()" (click)="search='';find()">{{activeOnly()?'پذیرش‌های فعال اخیر':'پذیرش‌های اخیر'}}</button></form><app-request-state [loading]="busy()" [error]="error()"/>
@if(rows().length){<app-base [LocalRows]="rows()" [LocalColumnCount]="4" LocalMinWidth="30rem" LocalLabel="انتخاب پرونده بیمار" LocalEmptyMessage="پرونده‌ای یافت نشد."><ng-template #Header><tr><th>بیمار / پرونده</th><th>بخش</th><th>وضعیت</th><th>عملیات</th></tr></ng-template><ng-template #Body let-p><tr><td>{{p.firstName}} {{p.lastName}}<br><small class="mono">{{p.hisNumber}}</small></td><td>{{p.ward}}</td><td><span class="status-pill" [class]="p.identityStatus">{{label(p.identityStatus)}}</span></td><td><button pButton [text]="true" [disabled]="disabled()" (click)="choose(p.guid)">{{activeOnly()?(selectedGuid()===p.guid?'انتخاب شده':'انتخاب پرونده'):'بررسی پرونده'}}</button></td></tr></ng-template></app-base>@if(more()){<p class="muted">حداکثر ۲۰ نتیجه نمایش داده شده؛ جستجو را دقیق‌تر کنید.</p>}}@else if(searched()&&!busy()){<p class="muted">پرونده‌ای یافت نشد.</p>}
</section>`})
export class AdmissionPickerComponent implements OnDestroy{
 readonly disabled=input(false);readonly activeOnly=input(false);readonly selectedGuid=input<string|null>(null);private readonly scope=inject(HemoPageScope,{optional:true});private readonly access=inject(AdmissionPageAccess,{optional:true});private destroyed=false;
 private current(){return !this.destroyed&&(!this.scope||this.scope.isCurrent())&&(!this.access||this.access.can('list'));}
 choose(guid:string){if(this.current()&&!this.disabled())this.selected.emit(guid);}
 ngOnDestroy(){this.destroyed=true;++this.seq;this.rows.set([]);this.search='';}

 private api=inject(AdmissionsService);readonly selected=output<string>();readonly busy=signal(false);readonly error=signal<string|null>(null);readonly rows=signal<AdmissionView[]>([]);readonly searched=signal(false);readonly more=signal(false);readonly label=label;search='';private seq=0;
 async find(){if(!this.current()||this.disabled())return;const n=++this.seq;this.busy.set(true);this.error.set(null);try{const result=await this.api.list({search:normalizeDigits(this.search).trim(),pageNumber:1,pageSize:20,...(this.activeOnly()?{status:'Active'}:{})});if(this.current()&&n===this.seq){this.rows.set(result.data);this.more.set(result.hasNextPage);this.searched.set(true);}}catch(e){if(this.current()&&n===this.seq){this.rows.set([]);this.error.set(message(e));}}finally{if(this.current()&&n===this.seq)this.busy.set(false);}}
}
