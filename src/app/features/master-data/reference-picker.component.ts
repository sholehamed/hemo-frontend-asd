import {Component,OnDestroy,inject,input,output,signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ButtonModule} from 'primeng/button';
import {InputStringComponent} from '../../Shared/Components/input-string/input-string.component';
import {DropdownComponent} from '../../Shared/Components/dropdown/dropdown.component';
import {MasterDataService,ReferenceOption,ReferencePickerMode,PhysicianPage} from '../../core/api/master-data.service';
import {HemoPageScope} from '../../core/hemo/hemo-page-scope';
import {RequestStateComponent} from '../../shared/components/request-state.component';
import {fa,message} from '../../shared/admission-utils';
@Component({selector:'app-reference-picker',standalone:true,providers:[MasterDataService],imports:[FormsModule,ButtonModule,InputStringComponent,DropdownComponent,RequestStateComponent],template:`
@if(scope.isCurrent()){
 @if(!opened()){<button pButton type="button" severity="secondary" [outlined]="true" [disabled]="disabled()" (click)="open()">{{mode()==='Insurance'?'انتخاب بیمه':mode()==='SupplySource'?'انتخاب منبع تأمین':mode()==='AdmissionType'?'انتخاب نوع پذیرش':'انتخاب تجهیز'}}</button>}
 @else{
 <div class="panel flex flex-col gap-2 mt-2">
 <app-input-string Label="جستجوی اطلاعات پایه" [maxlength]="100" [ReadOnly]="busy()||disabled()" [Data]="search" (DataValueChange)="search=$event??''"/>
 <div class="actions"><button pButton type="button" [outlined]="true" severity="secondary" [disabled]="busy()||disabled()" (click)="load()">جستجو</button><button pButton type="button" [text]="true" (click)="close()">بستن</button></div>
 <app-request-state [loading]="busy()" [error]="error()"/>
 @if(page();as p){
 @if(p.data.length){<app-dropdown Label="انتخاب مرجع" [ControlledOptions]="true" DataIdName="guid" OptionName="label" [Options]="options()" [Data]="selected()" [ReadOnly]="busy()||disabled()" (DataValueChange)="select($event)"/>
 <button pButton type="button" severity="success" [disabled]="busy()||disabled()||!selected()" (click)="apply()">تأیید انتخاب</button>}
 @else{<p class="muted">در این صفحه مرجع قابل انتخاب وجود ندارد.</p>}
 <div class="actions"><button pButton type="button" [text]="true" [disabled]="busy()||disabled()||!p.hasPreviousPage" (click)="load(p.pageNumber-1,false)">قبلی</button><span>{{fa(p.pageNumber)}} / {{fa(p.totalPages||1)}}</span><button pButton type="button" [text]="true" [disabled]="busy()||disabled()||!p.hasNextPage" (click)="load(p.pageNumber+1,false)">بعدی</button></div>
 }
 </div>
 }
}
`})
export class ReferencePickerComponent implements OnDestroy{
 readonly mode=input<ReferencePickerMode>('Insurance');readonly disabled=input(false);readonly picked=output<ReferenceOption>();
 readonly scope=inject(HemoPageScope);private api=inject(MasterDataService);private seq=0;
 readonly opened=signal(false);readonly busy=signal(false);readonly error=signal<string|null>(null);
 readonly page=signal<PhysicianPage<ReferenceOption>|null>(null);readonly options=signal<ReferenceOption[]>([]);readonly selected=signal<string|null>(null);readonly fa=fa;
 search='';private applied='';
 open(){if(!this.scope.isCurrent()||this.disabled()||this.opened())return;this.opened.set(true);void this.load();}
 close(){++this.seq;this.opened.set(false);this.busy.set(false);this.page.set(null);this.options.set([]);this.selected.set(null);this.error.set(null);this.search=this.applied='';}
 ngOnDestroy(){this.close();}
 async load(pageNumber=1,applyFilters=true){
  if(!this.scope.isCurrent()||this.disabled()||!this.opened()||this.busy())return;
  const mode=this.mode(),seq=++this.seq,current=()=>this.scope.isCurrent()&&seq===this.seq&&this.opened()&&mode===this.mode();
  if(applyFilters)this.applied=this.search.trim();
  this.busy.set(true);this.error.set(null);this.page.set(null);this.options.set([]);this.selected.set(null);
  try{
   const filter={search:this.applied,pageNumber,pageSize:20};
   let result:PhysicianPage<ReferenceOption>;
   if(mode==='Insurance'||mode==='SupplySource'||mode==='AdmissionType'){const p=await this.api.referenceLookup(mode,filter);result={...p,data:p.data.map(x=>({...x,label:x.name}))};}
   else{const p=await this.api.equipmentLookup(mode==='ReceiveEquipment'?'Receive':'Temperature',filter);result={...p,data:p.data.map(x=>({guid:x.guid,name:x.name,label:x.code+' / '+x.name+' / '+(x.operational?'عملیاتی':'غیرعملیاتی'),equipment:x}))};}
   if(current()){this.page.set(result);this.options.set(result.data);}
  }catch(e){if(current())this.error.set(message(e));}finally{if(current())this.busy.set(false);}
 }
 select(id:unknown){this.selected.set(this.scope.isCurrent()&&!this.disabled()&&!this.busy()&&typeof id==='string'&&this.options().some(x=>x.guid===id)?id:null);}
 apply(){if(!this.scope.isCurrent()||this.disabled()||this.busy())return;const row=this.options().find(x=>x.guid===this.selected());if(row){this.picked.emit(row);this.close();}}
}
