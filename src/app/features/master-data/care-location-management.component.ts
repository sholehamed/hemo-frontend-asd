import {Component,OnInit,OnDestroy,inject,signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ButtonModule} from 'primeng/button';
import {PanelModule} from 'primeng/panel';
import {BaseComponent,TableConfig} from '../../Shared/base/base.component';
import {InputStringComponent} from '../../Shared/Components/input-string/input-string.component';
import {DropdownComponent} from '../../Shared/Components/dropdown/dropdown.component';
import {CheckboxComponent} from '../../Shared/Components/checkbox/checkbox.component';
import {RequestStateComponent} from '../../shared/components/request-state.component';
import {HemoPageScope} from '../../core/hemo/hemo-page-scope';
import {HemoCompanyHttp} from '../../core/api/hemo-company-http';
import {MasterDataService,PhysicianCapabilities,PhysicianPage,CareListKind,CareChoice,CareLocationRow} from '../../core/api/master-data.service';
import {CareLocationPickerComponent} from './care-location-picker.component';
import {fa,message} from '../../shared/admission-utils';
@Component({standalone:true,providers:[HemoPageScope,HemoCompanyHttp,MasterDataService],imports:[FormsModule,ButtonModule,PanelModule,BaseComponent,InputStringComponent,DropdownComponent,CheckboxComponent,RequestStateComponent,CareLocationPickerComponent],templateUrl:'./care-location-management.component.html'})
export class CareLocationManagementComponent implements OnInit,OnDestroy{
 readonly scope=inject(HemoPageScope);private api=inject(MasterDataService);private seq=0;
 readonly caps=signal<PhysicianCapabilities|null>(null);readonly page=signal<PhysicianPage<CareLocationRow>|null>(null);
 readonly kind=signal<CareListKind>('Ward');readonly busy=signal(false);readonly saving=signal(false);
 readonly error=signal<string|null>(null);readonly success=signal<string|null>(null);
 readonly editing=signal<'create'|CareLocationRow|null>(null);readonly parent=signal<CareChoice|null>(null);
 readonly kinds=[{value:'Ward',label:'بخش'},{value:'Room',label:'اتاق'},{value:'Bed',label:'تخت'},{value:'Facility',label:'بیمارستان / مرکز'}];
 readonly activeOptions=[{value:'',label:'همه'},{value:'true',label:'فعال'},{value:'false',label:'غیرفعال'}];readonly fa=fa;
 readonly tableConfig:TableConfig[]=Array.from({length:5},()=>({Name:'',PersianName:'',FilterTypeBy:'',FilterType:0,ShowInRow:true,field:null}));
 search='';activeFilter='';private filters:{search?:string;active?:boolean}={};
 form={name:'',active:true,code:''};
 can(key:keyof PhysicianCapabilities){return this.scope.isCurrent()&&this.caps()?.[key]===true;}
 title(){return this.kinds.find(x=>x.value===this.kind())!.label;}
 async ngOnInit(){
  if(!this.scope.isCurrent())return;this.busy.set(true);
  try{const c=await this.api.capabilities();if(this.scope.isCurrent())this.caps.set(c);}
  catch(e){if(this.scope.isCurrent())this.error.set(message(e));}finally{if(this.scope.isCurrent())this.busy.set(false);}
  if(this.can('careLocationList'))await this.load();
 }
 ngOnDestroy(){this.scope.invalidate();++this.seq;this.caps.set(null);this.page.set(null);this.editing.set(null);this.parent.set(null);}
 setKind(v:unknown){if(!this.can('careLocationList')||this.busy()||this.saving()||this.editing()||(v!=='Ward'&&v!=='Room'&&v!=='Bed'&&v!=='Facility')||v===this.kind())return;this.kind.set(v);this.search='';this.activeFilter='';this.success.set(null);void this.load();}
 async load(pageNumber=1,applyFilters=true){
  if(!this.can('careLocationList')||this.busy()||this.saving()||this.editing())return;
  if(applyFilters)this.filters={search:this.search.trim(),...(this.activeFilter==='true'||this.activeFilter==='false'?{active:this.activeFilter==='true'}:{})};
  const seq=++this.seq,current=()=>this.scope.isCurrent()&&seq===this.seq;
  this.busy.set(true);this.error.set(null);this.page.set(null);
  try{const p=await this.api.careList({kind:this.kind(),...this.filters,pageNumber,pageSize:20});if(current())this.page.set(p);}
  catch(e){if(current())this.error.set(message(e));}finally{if(current())this.busy.set(false);}
 }
 openCreate(){if(this.kind()==='Facility'||!this.can('careLocationList')||!this.can('careLocationCreate')||this.busy()||this.saving()||this.editing())return;this.editing.set('create');this.parent.set(null);this.form={name:'',active:true,code:''};this.error.set(null);this.success.set(null);}
 choose(row:CareChoice){if(this.can('careLocationCreate')&&this.editing()==='create'&&!this.saving()&&this.kind()!=='Ward')this.parent.set(row);}
 openEdit(row:CareLocationRow){if(this.kind()==='Facility'||!this.can('careLocationEdit')||this.busy()||this.saving()||this.editing()||!this.page()?.data.some(x=>x.guid===row.guid&&x.version===row.version))return;this.editing.set(row);this.parent.set(null);this.form={name:row.name,active:row.active,code:row.code??''};this.error.set(null);this.success.set(null);}
 cancel(){if(this.saving())return;this.editing.set(null);this.parent.set(null);this.form={name:'',active:true,code:''};}
 async save(){
  const edit=this.editing(),kind=this.kind(),parent=this.parent(),name=this.form.name.trim(),active=this.form.active,code=this.form.code.trim().toUpperCase();
  if(kind==='Facility'||!edit||this.busy()||this.saving()||!this.can('careLocationList')||(edit==='create'?(!this.can('careLocationCreate')||(kind!=='Ward'&&!parent)):!this.can('careLocationEdit')))return;
  if(!name||name.length>(kind==='Ward'?100:64)){this.error.set('نام یا شماره معتبر وارد کنید.');return;}
  if(kind==='Ward'&&code&&!/^[A-Z0-9]{1,16}$/.test(code)){this.error.set('کد بخش باید ۱ تا ۱۶ حرف لاتین یا رقم باشد.');return;}
  if(!window.confirm(edit==='create'?'محل بستری ثبت شود؟':'تغییرات محل بستری ذخیره شود؟'))return;
  if(!this.scope.isCurrent())return;const seq=this.seq,current=()=>this.scope.isCurrent()&&seq===this.seq;
  this.saving.set(true);this.error.set(null);
  try{if(edit==='create')await this.api.careCreate({kind,name,...(parent?{parentGuid:parent.guid}:{}),...(kind==='Ward'&&code?{code}:{})});
   else await this.api.careEdit({kind,guid:edit.guid,name,active,version:edit.version,...(kind==='Ward'&&code?{code}:{})});
   if(!current())return;this.saving.set(false);this.cancel();this.success.set('اطلاعات محل بستری ذخیره شد.');await this.load(1,false);
  }catch(e){if(current())this.error.set(message(e));}finally{if(current())this.saving.set(false);}
 }
}
