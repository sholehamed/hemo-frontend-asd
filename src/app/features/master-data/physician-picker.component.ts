import { Component,OnDestroy,inject,input,output,signal,computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputStringComponent } from '../../Shared/Components/input-string/input-string.component';
import { DropdownComponent } from '../../Shared/Components/dropdown/dropdown.component';
import { MasterDataService,PhysicianChoice,PhysicianPage } from '../../core/api/master-data.service';
import { HemoPageScope } from '../../core/hemo/hemo-page-scope';
import { RequestStateComponent } from '../../shared/components/request-state.component';
import { fa,message } from '../../shared/admission-utils';

// No implicit lookup on old clients or on page entry. Caller owns the current capability.
@Component({selector:'app-physician-picker',standalone:true,providers:[MasterDataService],imports:[FormsModule,ButtonModule,InputStringComponent,DropdownComponent,RequestStateComponent],template:`
@if(scope.isCurrent()){
  @if(!opened()){<button pButton type="button" severity="secondary" [outlined]="true" [disabled]="disabled()" (click)="open()">انتخاب از فهرست پزشکان</button>}
  @else{
    <div class="panel flex flex-col gap-2 mt-2">
      @if(mode()==='lookup'){<p class="muted">کاربران دارای نقش و مجوز معتبر پزشک در مرکز جاری؛ شماره نظام پزشکی در صورت ثبت نمایش داده می‌شود.</p>}
      <app-input-string Label="جستجوی نام یا شماره نظام پزشکی" [ReadOnly]="busy()||disabled()" [maxlength]="100" [Data]="search" (DataValueChange)="search=$event??''"/>
      <div class="actions"><button pButton type="button" severity="secondary" [outlined]="true" [disabled]="busy()||disabled()" (click)="load()">جستجو</button><button pButton type="button" [text]="true" (click)="close()">بستن</button></div>
      <app-request-state [loading]="busy()" [error]="error()"/>
      @if(page();as p){
        @if(p.data.length){
          <app-dropdown Label="پزشک" [ControlledOptions]="true" DataIdName="userGuid" OptionName="label" [Options]="options()" [Data]="selected()" [ReadOnly]="disabled()||busy()" (DataValueChange)="select($event)"/>
          <button pButton type="button" severity="success" [disabled]="disabled()||busy()||!selected()" (click)="apply()">انتخاب پزشک</button>
        }@else{<p class="muted">پزشک واجد شرایطی یافت نشد.</p>}
        <div class="actions"><button pButton type="button" [text]="true" [disabled]="busy()||disabled()||!p.hasPreviousPage" (click)="load(p.pageNumber-1,false)">قبلی</button><span>{{fa(p.pageNumber)}} / {{fa(p.totalPages||1)}}</span><button pButton type="button" [text]="true" [disabled]="busy()||disabled()||!p.hasNextPage" (click)="load(p.pageNumber+1,false)">بعدی</button></div>
      }
    </div>
  }
}
`})
export class PhysicianPickerComponent implements OnDestroy{
 readonly mode=input<'candidate'|'lookup'>('lookup');readonly disabled=input(false);readonly picked=output<PhysicianChoice>();
 readonly scope=inject(HemoPageScope);private api=inject(MasterDataService);private seq=0;
 readonly opened=signal(false);readonly busy=signal(false);readonly error=signal<string|null>(null);readonly page=signal<PhysicianPage<PhysicianChoice>|null>(null);readonly selected=signal<string|null>(null);readonly fa=fa;
 readonly options=computed(()=>this.page()?.data.map(x=>({...x,label:x.medicalCouncilNumber?x.name+' — '+x.medicalCouncilNumber:x.name}))??[]);
 search='';private applied='';
 open(){if(!this.scope.isCurrent()||this.disabled()||this.opened())return;this.opened.set(true);void this.load();}
 close(){++this.seq;this.opened.set(false);this.busy.set(false);this.page.set(null);this.selected.set(null);this.error.set(null);this.search=this.applied='';}
 ngOnDestroy(){this.close();}
 async load(pageNumber=1,applyFilters=true){
   if(!this.scope.isCurrent()||this.disabled()||!this.opened()||this.busy())return;
   const seq=++this.seq,current=()=>this.scope.isCurrent()&&seq===this.seq&&this.opened();
   if(applyFilters)this.applied=this.search.trim();
   this.busy.set(true);this.error.set(null);this.page.set(null);this.selected.set(null);
   try{const p=await this.api.choices(this.mode(),{search:this.applied,pageNumber,pageSize:20});if(current())this.page.set(p);}
   catch(e){if(current())this.error.set(message(e));}finally{if(current())this.busy.set(false);}
 }
 select(id:unknown){if(this.scope.isCurrent()&&!this.disabled()&&!this.busy()&&typeof id==='string'&&this.page()?.data.some(x=>x.userGuid===id))this.selected.set(id);else this.selected.set(null);}
 apply(){if(!this.scope.isCurrent()||this.disabled()||this.busy())return;const row=this.page()?.data.find(x=>x.userGuid===this.selected());if(row){this.picked.emit(row);this.close();}}
}
