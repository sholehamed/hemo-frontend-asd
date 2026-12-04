import {Component,OnDestroy,inject,input,signal} from '@angular/core';
import {ButtonModule} from 'primeng/button';
import {PanelModule} from 'primeng/panel';
import {BaseComponent,TableConfig} from '../../Shared/base/base.component';
import {HemoPageScope} from '../../core/hemo/hemo-page-scope';
import {AdmissionsService,AdmissionLocationPage} from '../../core/api/admissions.service';
import {AdmissionPageAccess} from './admission-page-access';
import {RequestStateComponent} from '../../shared/components/request-state.component';
import {fa,message} from '../../shared/admission-utils';
@Component({selector:'app-admission-location-history',standalone:true,imports:[ButtonModule,PanelModule,BaseComponent,RequestStateComponent],template:`
@if(scope.isCurrent()&&access.can('locationHistory')){
<p-panel header="تاریخچه محل بستری">
<p class="muted">فقط ثبت‌های انجام شده پس از فعال شدن تاریخچه؛ این سوابق تأیید انتقال فیزیکی بیمار نیستند.</p>
<button pButton type="button" severity="secondary" [outlined]="true" [disabled]="busy()" (click)="load()">دریافت تاریخچه</button>
<app-request-state [loading]="busy()" [error]="error()"/>
@if(page();as p){
@if(!p.data.length){<p class="muted">تاریخچه ثبت شده‌ای وجود ندارد.</p>}
@else{<div class="table-wrap"><app-base Name="تاریخچه محل بستری" [ExternalPaging]="true" [ExternalPage]="p" [ExternalPageSize]="20" [ExternalLoading]="busy()" [TableConfig]="tableConfig" (ExternalPageChange)="load($event)"><ng-template #Header><tr><th>ردیف</th><th>زمان</th><th>عملیات</th><th>محل قبلی</th><th>محل جدید</th><th>شناسه ثبت‌کننده</th></tr></ng-template><ng-template #Body let-r let-rowIndex="rowIndex"><tr><td>{{fa(rowIndex+1)}}</td><td>{{date(r.occurredAt)}}</td><td>{{r.action==='Initial'?'ثبت اولیه':'تغییر محل'}}</td><td>{{location(r.previousWard,r.previousRoomName,r.previousBedNumber)}}</td><td>{{location(r.ward,r.roomName,r.bedNumber)}}</td><td class="mono" dir="ltr">{{r.actorUserGuid}}</td></tr></ng-template></app-base></div>}
}
</p-panel>}
`})
export class AdmissionLocationHistoryComponent implements OnDestroy{
 readonly guid=input.required<string>();readonly scope=inject(HemoPageScope);readonly access=inject(AdmissionPageAccess);private api=inject(AdmissionsService);private seq=0;
 readonly busy=signal(false);readonly error=signal<string|null>(null);readonly page=signal<AdmissionLocationPage|null>(null);readonly fa=fa;
 readonly tableConfig:TableConfig[]=Array.from({length:5},()=>({Name:'',PersianName:'',FilterTypeBy:'',FilterType:0,ShowInRow:true,field:null}));
 date(value:string){const d=new Date(/[zZ]|[+-]\d\d:\d\d$/.test(value)?value:value+'Z');return Number.isNaN(d.getTime())?'—':new Intl.DateTimeFormat('fa-IR',{dateStyle:'short',timeStyle:'short'}).format(d);}
 location(...parts:(string|null|undefined)[]){return parts.filter(Boolean).join(' / ')||'—';}
 async load(pageNumber=1){
  if(!this.scope.isCurrent()||!this.access.can('locationHistory')||this.busy())return;
  const seq=++this.seq,guid=this.guid(),current=()=>this.scope.isCurrent()&&this.access.can('locationHistory')&&seq===this.seq&&guid===this.guid();
  this.busy.set(true);this.error.set(null);this.page.set(null);
  try{const page=await this.api.locationHistory(guid,pageNumber);if(current())this.page.set(page);}
  catch(e){if(current())this.error.set(message(e));}finally{if(current())this.busy.set(false);}
 }
 ngOnDestroy(){++this.seq;this.page.set(null);}
}
