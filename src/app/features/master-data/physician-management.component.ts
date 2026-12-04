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
import {MasterDataService,PhysicianCapabilities,PhysicianPage,PhysicianChoice,PhysicianProfile} from '../../core/api/master-data.service';
import {PhysicianPickerComponent} from './physician-picker.component';
import {fa,message} from '../../shared/admission-utils';
@Component({standalone:true,providers:[HemoPageScope,HemoCompanyHttp,MasterDataService],imports:[FormsModule,ButtonModule,PanelModule,BaseComponent,InputStringComponent,DropdownComponent,CheckboxComponent,RequestStateComponent,PhysicianPickerComponent],templateUrl:'./physician-management.component.html'})
export class PhysicianManagementComponent implements OnInit,OnDestroy{
 readonly scope=inject(HemoPageScope);private api=inject(MasterDataService);private seq=0;
 readonly caps=signal<PhysicianCapabilities|null>(null);readonly page=signal<PhysicianPage<PhysicianProfile>|null>(null);
 readonly busy=signal(false);readonly saving=signal(false);readonly error=signal<string|null>(null);readonly success=signal<string|null>(null);
 readonly editing=signal<'create'|PhysicianProfile|null>(null);readonly candidate=signal<PhysicianChoice|null>(null);
 readonly activeOptions=[{value:'',label:'همه'},{value:'true',label:'فعال'},{value:'false',label:'غیرفعال'}];readonly fa=fa;
 readonly tableConfig:TableConfig[]=Array.from({length:6},()=>({Name:'',PersianName:'',FilterTypeBy:'',FilterType:0,ShowInRow:true,field:null}));
 search='';activeFilter='';private filters:{search?:string;active?:boolean}={};
 form={medicalCouncilNumber:'',specialty:'',active:true};
 can(key:keyof PhysicianCapabilities){return this.scope.isCurrent()&&this.caps()?.[key]===true;}
 canCreate(){return this.can('physicianList')&&this.can('physicianCreate')&&this.can('physicianCandidates');}
 canEdit(){return this.can('physicianList')&&this.can('physicianEdit');}
 async ngOnInit(){
   if(!this.scope.isCurrent())return;this.busy.set(true);
   try{const c=await this.api.capabilities();if(!this.scope.isCurrent())return;this.caps.set(c);}
   catch(e){if(this.scope.isCurrent())this.error.set(message(e));}
   finally{if(this.scope.isCurrent())this.busy.set(false);}
   if(this.can('physicianList'))await this.load();
 }
 ngOnDestroy(){this.scope.invalidate();++this.seq;this.caps.set(null);this.page.set(null);this.editing.set(null);this.candidate.set(null);this.form={medicalCouncilNumber:'',specialty:'',active:true};}
 async load(pageNumber=1,applyFilters=true){
   if(!this.can('physicianList')||this.busy()||this.saving()||this.editing())return;
   if(applyFilters)this.filters={search:this.search.trim(),...(this.activeFilter==='true'||this.activeFilter==='false'?{active:this.activeFilter==='true'}:{})};
   const seq=++this.seq,current=()=>this.scope.isCurrent()&&seq===this.seq;
   this.busy.set(true);this.error.set(null);this.page.set(null);
   try{const p=await this.api.list({...this.filters,pageNumber,pageSize:20});if(current())this.page.set(p);}
   catch(e){if(current())this.error.set(message(e));}finally{if(current())this.busy.set(false);}
 }
 openCreate(){if(!this.canCreate()||this.busy()||this.saving())return;this.editing.set('create');this.candidate.set(null);this.form={medicalCouncilNumber:'',specialty:'',active:true};this.error.set(null);this.success.set(null);}
 choose(row:PhysicianChoice){if(this.canCreate()&&this.editing()==='create'&&!this.saving())this.candidate.set(row);}
 openEdit(row:PhysicianProfile){if(!this.canEdit()||this.busy()||this.saving()||!this.page()?.data.some(x=>x.guid===row.guid&&x.version===row.version))return;this.editing.set(row);this.candidate.set(null);this.form={medicalCouncilNumber:row.medicalCouncilNumber,specialty:row.specialty??'',active:row.active};this.error.set(null);this.success.set(null);}
 cancel(){if(this.saving())return;this.editing.set(null);this.candidate.set(null);this.form={medicalCouncilNumber:'',specialty:'',active:true};}
 async save(){
   const edit=this.editing(),candidate=this.candidate();
   if(!edit||this.busy()||this.saving()||(edit==='create'?(!this.canCreate()||!candidate):!this.canEdit()))return;
   const medicalCouncilNumber=this.form.medicalCouncilNumber.trim(),specialty=this.form.specialty.trim()||null,active=this.form.active;
   if(!medicalCouncilNumber||medicalCouncilNumber.length>64||(specialty?.length??0)>200){this.error.set('شماره نظام پزشکی و طول فیلدها را بررسی کنید.');return;}
   if(!window.confirm(edit==='create'?'پروفایل پزشک برای همین حساب کاربری ثبت شود؟':'مشخصات پزشک و وضعیت فعال ذخیره شود؟'))return;
   if(!this.scope.isCurrent())return;const seq=this.seq,current=()=>this.scope.isCurrent()&&seq===this.seq;
   this.saving.set(true);this.error.set(null);
   try{
     if(edit==='create')await this.api.create({userGuid:candidate!.userGuid,medicalCouncilNumber,specialty});
     else await this.api.edit({guid:edit.guid,medicalCouncilNumber,specialty,active,version:edit.version});
     if(!current())return;this.saving.set(false);this.cancel();this.success.set('پروفایل پزشک ذخیره شد.');await this.load(1,false);
   }catch(e){if(current())this.error.set(message(e));}finally{if(current())this.saving.set(false);}
 }
}
