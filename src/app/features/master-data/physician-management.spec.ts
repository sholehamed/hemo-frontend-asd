import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {provideHttpClientTesting} from '@angular/common/http/testing';
import {provideNoopAnimations} from '@angular/platform-browser/animations';
import {MessageService} from 'primeng/api';
import {HemoPageScope} from '../../core/hemo/hemo-page-scope';
import {HemoRoleLifecycle} from '../../core/hemo/hemo-role-lifecycle';
import {MasterDataService,PhysicianChoice,PhysicianProfile,PhysicianPage} from '../../core/api/master-data.service';
import {PhysicianManagementComponent} from './physician-management.component';
import {PhysicianPickerComponent} from './physician-picker.component';

describe('R05 physician management and lookup',()=>{
 let current:boolean;let api:jasmine.SpyObj<MasterDataService>;
 const row:PhysicianProfile={guid:'profile-a',userGuid:'user-a',name:'Fixture Physician',medicalCouncilNumber:'DEMO-1',specialty:null,active:true,selectable:true,version:'AQIDBAUGBwg='};
 const caps={physicianList:true,physicianCandidates:true,physicianLookup:true,physicianCreate:true,physicianEdit:true};
 function page<T>(data:T[],pageNumber=1,totalPages=1):PhysicianPage<T>{return {data,pageNumber,totalCount:data.length,totalPages,hasPreviousPage:pageNumber>1,hasNextPage:pageNumber<totalPages};}
 beforeEach(()=>{
   current=true;api=jasmine.createSpyObj<MasterDataService>('MasterDataService',['capabilities','list','choices','create','edit']);
   TestBed.configureTestingModule({providers:[MessageService,provideNoopAnimations(),provideHttpClient(),provideHttpClientTesting(),HemoPageScope,{provide:HemoRoleLifecycle,useValue:{capture:()=>({}),isCurrent:()=>current}}]});
   TestBed.overrideComponent(PhysicianManagementComponent,{set:{providers:[HemoPageScope,{provide:MasterDataService,useValue:api}]}});
   TestBed.overrideComponent(PhysicianPickerComponent,{set:{providers:[{provide:MasterDataService,useValue:api}]}});
   api.capabilities.and.resolveTo(caps);api.list.and.resolveTo(page([row]));api.choices.and.resolveTo(page<PhysicianChoice>([row]));api.create.and.resolveTo('new-profile');api.edit.and.resolveTo();
 });
 it('fails closed without list permission',async()=>{
   api.capabilities.and.resolveTo({...caps,physicianList:false});
   const f=TestBed.createComponent(PhysicianManagementComponent);const c=f.componentInstance;
   await c.ngOnInit();c.openCreate();await c.save();expect(api.list).not.toHaveBeenCalled();expect(api.create).not.toHaveBeenCalled();f.destroy();
 });
 it('renders the company table and edits an existing profile using the current version',async()=>{
   const f=TestBed.createComponent(PhysicianManagementComponent);const c=f.componentInstance;
   spyOn(window,'confirm').and.returnValue(true);
   // Angular registers lifecycle hooks on the component prototype, not on instance spies.
   f.detectChanges();await f.whenStable();f.detectChanges();
   expect(api.capabilities).toHaveBeenCalledTimes(1);
   expect(api.list).toHaveBeenCalledTimes(1);
   expect(c.page()?.data).toEqual([row]);
   expect(f.nativeElement.querySelector('app-base')).not.toBeNull();
   c.openEdit(row);f.detectChanges();expect(f.nativeElement.querySelector('app-checkbox')).not.toBeNull();
   c.form.active=false;await c.save();
   expect(api.edit).toHaveBeenCalledOnceWith({guid:row.guid,medicalCouncilNumber:'DEMO-1',specialty:null,active:false,version:row.version});
   expect(c.editing()).toBeNull();expect(api.list.calls.count()).toBe(2);f.destroy();
 });
 it('requires an existing candidate and submits a profile without creating a user',async()=>{
   const f=TestBed.createComponent(PhysicianManagementComponent);const c=f.componentInstance;
   spyOn(window,'confirm').and.returnValue(true);
   await c.ngOnInit();c.openCreate();c.form.medicalCouncilNumber='DEMO-2';await c.save();expect(api.create).not.toHaveBeenCalled();
   c.choose({userGuid:'user-b',name:'Fixture Candidate'});await c.save();
   expect(api.create).toHaveBeenCalledOnceWith({userGuid:'user-b',medicalCouncilNumber:'DEMO-2',specialty:null});f.destroy();
 });
 it('preserves applied search during paging and discards late results after closing',async()=>{
   const f=TestBed.createComponent(PhysicianPickerComponent);const c=f.componentInstance;
   const load=spyOn(c,'load').and.callThrough();c.open();await load.calls.mostRecent().returnValue;
   c.search='Fixture';await c.load();c.search='unsaved';await c.load(2,false);
   expect(api.choices.calls.mostRecent().args).toEqual(['lookup',{search:'Fixture',pageNumber:2,pageSize:20}]);
   let resolve!:(p:PhysicianPage<PhysicianChoice>)=>void;api.choices.and.returnValue(new Promise(r=>resolve=r));
   const pending=c.load();c.close();resolve(page([row]));await pending;
   expect(c.page()).toBeNull();expect(c.selected()).toBeNull();f.destroy();
 });
 it('allows selecting an eligible physician user without a supplementary profile',async()=>{
   const user:PhysicianChoice={userGuid:'user-without-profile',name:'Fixture Physician User',medicalCouncilNumber:null,specialty:null};
   api.choices.and.resolveTo(page([user]));
   const f=TestBed.createComponent(PhysicianPickerComponent);const c=f.componentInstance;
   const emit=spyOn(c.picked,'emit'),load=spyOn(c,'load').and.callThrough();c.open();await load.calls.mostRecent().returnValue;
   expect(c.options()[0].label).toBe(user.name);
   c.select(user.userGuid);c.apply();expect(emit).toHaveBeenCalledOnceWith(user);f.destroy();
 });
 it('does not emit the selected user after role change',async()=>{
   const f=TestBed.createComponent(PhysicianPickerComponent);const c=f.componentInstance;
   const emit=spyOn(c.picked,'emit');const load=spyOn(c,'load').and.callThrough();c.open();await load.calls.mostRecent().returnValue;
   c.select(row.userGuid);current=false;c.apply();expect(emit).not.toHaveBeenCalled();f.destroy();
 });
});
