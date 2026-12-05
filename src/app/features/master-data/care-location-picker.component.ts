import {Component,OnDestroy,inject,input,output,signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ButtonModule} from 'primeng/button';
import {InputStringComponent} from '../../Shared/Components/input-string/input-string.component';
import {DropdownComponent} from '../../Shared/Components/dropdown/dropdown.component';
import {MasterDataService,CareChoice,CareParentChoice,PhysicianPage} from '../../core/api/master-data.service';
import {HemoPageScope} from '../../core/hemo/hemo-page-scope';
import {RequestStateComponent} from '../../shared/components/request-state.component';
import {fa,message} from '../../shared/admission-utils';
@Component({selector:'app-care-location-picker',standalone:true,providers:[MasterDataService],imports:[FormsModule,ButtonModule,InputStringComponent,DropdownComponent,RequestStateComponent],template:`
@if(scope.isCurrent()){
 @if(!opened()){<button pButton type="button" severity="secondary" [outlined]="true" [disabled]="disabled()" (click)="open()">{{mode()==='lookup'?'انتخاب محل بستری':mode()==='Ward'?'انتخاب بخش والد':'انتخاب اتاق والد'}}</button>}
 @else{
 <div class="panel flex flex-col gap-2 mt-2">
 @if(mode()==='lookup'&&facilityName()){
 <div class="grid grid-cols-12 gap-3">
 <div class="col-span-12 md:col-span-4"><app-input-string Label="بیمارستان / مرکز جاری" [Data]="facilityName()" [ReadOnly]="true" [Required]="false"/></div>
 <div class="col-span-12 md:col-span-4"><app-dropdown data-testid="care-ward" Label="بخش بستری" [ControlledOptions]="true" DataIdName="guid" OptionName="name" [Options]="wards()" [Data]="wardGuid()" [ReadOnly]="busy()||disabled()" (DataValueChange)="chooseWard($event)"/></div>
 <div class="col-span-12 md:col-span-4"><app-dropdown data-testid="care-room" Label="اتاق" [ControlledOptions]="true" DataIdName="guid" OptionName="name" [Options]="rooms()" [Data]="roomGuid()" [ReadOnly]="busy()||disabled()||!wardGuid()" (DataValueChange)="chooseRoom($event)"/></div>
 </div>
 }
 <app-input-string Label="جستجوی محل بستری" [maxlength]="100" [ReadOnly]="busy()||disabled()" [Data]="search" (DataValueChange)="search=$event??''"/>
 <div class="actions"><button pButton type="button" [outlined]="true" severity="secondary" [disabled]="busy()||disabled()" (click)="load()">جستجو</button><button pButton type="button" [text]="true" (click)="close()">بستن</button></div>
 <app-request-state [loading]="busy()" [error]="error()"/>
 @if(page();as p){
 @if(p.data.length){<app-dropdown data-testid="care-bed" [Label]="mode()==='lookup'?'تخت':'محل بستری'" [ControlledOptions]="true" DataIdName="guid" OptionName="label" [Options]="options()" [Data]="selected()" [ReadOnly]="busy()||disabled()" (DataValueChange)="select($event)"/>
 <button pButton type="button" severity="success" [disabled]="busy()||disabled()||!selected()" (click)="apply()">تأیید انتخاب</button>}
 @else{<p class="muted">در این صفحه محل فعال قابل انتخاب وجود ندارد.</p>}
 <div class="actions"><button pButton type="button" [text]="true" [disabled]="busy()||disabled()||!p.hasPreviousPage" (click)="load(p.pageNumber-1,false)">قبلی</button><span>{{fa(p.pageNumber)}} / {{fa(p.totalPages||1)}}</span><button pButton type="button" [text]="true" [disabled]="busy()||disabled()||!p.hasNextPage" (click)="load(p.pageNumber+1,false)">بعدی</button></div>
 }
 </div>
 }
}
`})
export class CareLocationPickerComponent implements OnDestroy{
 readonly mode=input<'lookup'|'Ward'|'Room'>('lookup');readonly disabled=input(false);readonly picked=output<CareChoice>();
 readonly scope=inject(HemoPageScope);private api=inject(MasterDataService);private seq=0;
 readonly opened=signal(false);readonly busy=signal(false);readonly error=signal<string|null>(null);
 readonly page=signal<PhysicianPage<CareChoice>|null>(null);readonly options=signal<CareChoice[]>([]);readonly selected=signal<string|null>(null);readonly fa=fa;
 readonly facilityName=signal<string|null>(null);readonly wards=signal<CareParentChoice[]>([]);readonly rooms=signal<CareParentChoice[]>([]);readonly wardGuid=signal<string|null>(null);readonly roomGuid=signal<string|null>(null);
 search='';private applied='';
 open(){if(!this.scope.isCurrent()||this.disabled()||this.opened())return;this.opened.set(true);void this.load();}
 close(){++this.seq;this.opened.set(false);this.busy.set(false);this.page.set(null);this.options.set([]);this.selected.set(null);this.error.set(null);this.search=this.applied='';this.facilityName.set(null);this.wards.set([]);this.rooms.set([]);this.wardGuid.set(null);this.roomGuid.set(null);}
 ngOnDestroy(){this.close();}
 async load(pageNumber=1,applyFilters=true){
  if(!this.scope.isCurrent()||this.disabled()||!this.opened()||this.busy())return;
  const mode=this.mode(),seq=++this.seq,current=()=>this.scope.isCurrent()&&seq===this.seq&&this.opened()&&mode===this.mode();
  if(applyFilters)this.applied=this.search.trim();
  this.busy.set(true);this.error.set(null);this.page.set(null);this.options.set([]);this.selected.set(null);
  try{
   const filter={search:this.applied,pageNumber,pageSize:20};
   let result:PhysicianPage<CareChoice>;
   if(mode==='lookup'){
     const p=await this.api.careLookup({...filter,includeHierarchy:true,...(this.wardGuid()?{wardGuid:this.wardGuid()!}:{}),...(this.roomGuid()?{roomGuid:this.roomGuid()!}:{})});
     if(current()){this.facilityName.set(p.facilityName??null);this.wards.set(p.wards??[]);this.rooms.set(p.rooms??[]);}
     result={...p,data:p.data.map(b=>({guid:b.bedGuid,label:b.ward+' / '+b.roomName+' / '+b.bedNumber,bed:b}))};
   }
   else{const p=await this.api.careList({...filter,kind:mode,active:true});result={...p,data:p.data.filter(x=>x.selectable).map(x=>({guid:x.guid,label:x.parentName?x.parentName+' / '+x.name:x.name}))};}
   if(current()){this.page.set(result);this.options.set(result.data);}
  }catch(e){if(current())this.error.set(message(e));}finally{if(current())this.busy.set(false);}
 }
 chooseWard(id:unknown){
  if(!this.scope.isCurrent()||this.disabled()||this.busy()||!this.opened())return;
  const next=typeof id==='string'&&this.wards().some(x=>x.guid===id)?id:null;
  if(next===this.wardGuid())return;
  this.wardGuid.set(next);this.roomGuid.set(null);this.rooms.set([]);this.selected.set(null);void this.load(1,false);
 }
 chooseRoom(id:unknown){
  if(!this.scope.isCurrent()||this.disabled()||this.busy()||!this.opened()||!this.wardGuid())return;
  const next=typeof id==='string'&&this.rooms().some(x=>x.guid===id)?id:null;
  if(next===this.roomGuid())return;
  this.roomGuid.set(next);this.selected.set(null);void this.load(1,false);
 }
 select(id:unknown){this.selected.set(this.scope.isCurrent()&&!this.disabled()&&!this.busy()&&typeof id==='string'&&this.options().some(x=>x.guid===id)?id:null);}
 apply(){if(!this.scope.isCurrent()||this.disabled()||this.busy())return;const row=this.options().find(x=>x.guid===this.selected());if(row){this.picked.emit(row);this.close();}}
}
