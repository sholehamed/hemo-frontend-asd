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
import {MasterDataService,PhysicianCapabilities,PhysicianPage,ReferenceKind,ReferenceRow} from '../../core/api/master-data.service';
import {fa,message} from '../../shared/admission-utils';
@Component({standalone:true,providers:[HemoPageScope,HemoCompanyHttp,MasterDataService],imports:[FormsModule,ButtonModule,PanelModule,BaseComponent,InputStringComponent,DropdownComponent,CheckboxComponent,RequestStateComponent] ,templateUrl:'./reference-management.component.html'})
export class ReferenceManagementComponent implements OnInit,OnDestroy{
 readonly scope=inject(HemoPageScope);private api=inject(MasterDataService);private seq=0;
 readonly caps=signal<PhysicianCapabilities|null>(null);readonly page=signal<PhysicianPage<ReferenceRow>|null>(null);
 readonly kind=signal<ReferenceKind>('Insurance');readonly busy=signal(false);readonly saving=signal(false);
 readonly error=signal<string|null>(null);readonly success=signal<string|null>(null);
 readonly editing=signal<'create'|ReferenceRow|null>(null);
 readonly kinds=[{value:'Insurance',label:'بیمه'},{value:'SupplySource',label:'منبع تأمین'},{value:'AdmissionType',label:'نوع پذیرش'},{value:'AdmissionAlert',label:'هشدارها و الزامات فرآورده'}];
 readonly categories=[{value:'Inpatient',label:'بستری'},{value:'Emergency',label:'اورژانس'},{value:'Outpatient',label:'سرپایی'}];
 readonly alertCategories=[{value:'Allergy',label:'سابقه آلرژی'},{value:'Alloantibody',label:'سابقه آنتی‌بادی نامنظم'},{value:'Leukoreduced',label:'نیاز به کم‌لوکوسیت'},{value:'Irradiated',label:'نیاز به فرآورده اشعه‌دیده'}];
 categoryOptions(){return this.kind()==='AdmissionAlert'?this.alertCategories:this.categories;}
 readonly activeOptions=[{value:'',label:'همه'},{value:'true',label:'فعال'},{value:'false',label:'غیرفعال'}];readonly fa=fa;
 readonly tableConfig:TableConfig[]=Array.from({length:3},()=>({Name:'',PersianName:'',FilterTypeBy:'',FilterType:0,ShowInRow:true,field:null}));
 search='';activeFilter='';private filters:{search?:string;active?:boolean}={};
 form={name:'',active:true,category:'Inpatient'};
 can(key:keyof PhysicianCapabilities){return this.scope.isCurrent()&&this.caps()?.[key]===true;}
 title(){return this.kinds.find(x=>x.value===this.kind())!.label;}
 categoryLabel(value:string|null|undefined){return this.categoryOptions().find(x=>x.value===value)?.label??'—';}
 async ngOnInit(){
  if(!this.scope.isCurrent())return;this.busy.set(true);
  try{const c=await this.api.capabilities();if(this.scope.isCurrent())this.caps.set(c);}
  catch(e){if(this.scope.isCurrent())this.error.set(message(e));}finally{if(this.scope.isCurrent())this.busy.set(false);}
  if(this.can('referenceCatalogList'))await this.load();
 }
 ngOnDestroy(){this.scope.invalidate();++this.seq;this.caps.set(null);this.page.set(null);this.editing.set(null);}
 setKind(v:unknown){if(!this.can('referenceCatalogList')||this.busy()||this.saving()||this.editing()||(v!=='Insurance'&&v!=='SupplySource'&&v!=='AdmissionType'&&v!=='AdmissionAlert')||v===this.kind())return;this.kind.set(v);this.search='';this.activeFilter='';this.success.set(null);void this.load();}
 async load(pageNumber=1,applyFilters=true){
  if(!this.can('referenceCatalogList')||this.busy()||this.saving()||this.editing())return;
  if(applyFilters)this.filters={search:this.search.trim(),...(this.activeFilter==='true'||this.activeFilter==='false'?{active:this.activeFilter==='true'}:{})};
  const seq=++this.seq,current=()=>this.scope.isCurrent()&&seq===this.seq;
  this.busy.set(true);this.error.set(null);this.page.set(null);
  try{const p=await this.api.referenceList({kind:this.kind(),...this.filters,pageNumber,pageSize:20});if(current())this.page.set(p);}
  catch(e){if(current())this.error.set(message(e));}finally{if(current())this.busy.set(false);}
 }
 openCreate(){if(!this.can('referenceCatalogList')||!this.can('referenceCatalogCreate')||this.busy()||this.saving()||this.editing())return;this.editing.set('create');this.form={name:'',active:true,category:this.kind()==='AdmissionAlert'?'Allergy':'Inpatient'};this.error.set(null);this.success.set(null);}

 openEdit(row:ReferenceRow){if(!this.can('referenceCatalogEdit')||this.busy()||this.saving()||this.editing()||!this.page()?.data.some(x=>x.guid===row.guid&&x.version===row.version))return;this.editing.set(row);this.form={name:row.name,active:row.active,category:row.category??'Inpatient'};this.error.set(null);this.success.set(null);}
 cancel(){if(this.saving())return;this.editing.set(null);this.form={name:'',active:true,category:'Inpatient'};}
 async save(){
  const edit=this.editing(),kind=this.kind(),name=this.form.name.trim(),active=kind==='AdmissionAlert'?true:this.form.active;
  if(!edit||this.busy()||this.saving()||!this.can('referenceCatalogList')||(edit==='create'?!this.can('referenceCatalogCreate'):!this.can('referenceCatalogEdit')))return;
  if(!name||name.length>(kind==='SupplySource'?200:100)){this.error.set('عنوان معتبر وارد کنید.');return;}
  if(!window.confirm(edit==='create'?'اطلاعات پایه ثبت شود؟':'تغییرات اطلاعات پایه ذخیره شود؟'))return;
  if(!this.scope.isCurrent())return;const seq=this.seq,current=()=>this.scope.isCurrent()&&seq===this.seq;
  this.saving.set(true);this.error.set(null);
  try{if(edit==='create')await this.api.referenceCreate({kind,name,...(kind==='AdmissionType'||kind==='AdmissionAlert'?{category:this.form.category}:{})});
   else await this.api.referenceEdit({kind,guid:edit.guid,name,active,version:edit.version});
   if(!current())return;this.saving.set(false);this.cancel();this.success.set('اطلاعات پایه ذخیره شد.');await this.load(1,false);
  }catch(e){if(current())this.error.set(message(e));}finally{if(current())this.saving.set(false);}
 }
}
