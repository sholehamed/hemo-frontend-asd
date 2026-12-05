import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {provideHttpClientTesting} from '@angular/common/http/testing';
import {provideNoopAnimations} from '@angular/platform-browser/animations';
import {MessageService} from 'primeng/api';
import {HemoPageScope} from '../../core/hemo/hemo-page-scope';
import {HemoRoleLifecycle} from '../../core/hemo/hemo-role-lifecycle';
import {MasterDataService,ReferenceRow,ReferenceChoice,PhysicianPage} from '../../core/api/master-data.service';
import {ReferenceManagementComponent} from './reference-management.component';
import {ReferencePickerComponent} from './reference-picker.component';
describe('R05 reference catalog management and lookup',()=>{
 let current:boolean;let api:jasmine.SpyObj<MasterDataService>;
 const insurance:ReferenceRow={guid:'ins-a',name:'Fixture insurance',active:true,version:'AQIDBAUGBwg='};
 const caps={physicianList:false,physicianCandidates:false,physicianLookup:false,physicianCreate:false,physicianEdit:false,referenceCatalogList:true,referenceCatalogCreate:true,referenceCatalogEdit:true};
 function page<T>(data:T[],pageNumber=1,totalPages=1):PhysicianPage<T>{return {data,pageNumber,totalCount:data.length,totalPages,hasPreviousPage:pageNumber>1,hasNextPage:pageNumber<totalPages};}
 beforeEach(()=>{
   current=true;api=jasmine.createSpyObj<MasterDataService>('MasterDataService',['capabilities','referenceList','referenceLookup','equipmentLookup','referenceCreate','referenceEdit']);
   TestBed.configureTestingModule({providers:[MessageService,provideNoopAnimations(),provideHttpClient(),provideHttpClientTesting(),HemoPageScope,{provide:HemoRoleLifecycle,useValue:{capture:()=>({}),isCurrent:()=>current}}]});
   TestBed.overrideComponent(ReferenceManagementComponent,{set:{providers:[HemoPageScope,{provide:MasterDataService,useValue:api}]}});
   TestBed.overrideComponent(ReferencePickerComponent,{set:{providers:[{provide:MasterDataService,useValue:api}]}});
   api.capabilities.and.resolveTo(caps);api.referenceList.and.resolveTo(page([insurance]));api.referenceLookup.and.resolveTo(page([insurance]));api.referenceCreate.and.resolveTo('new-reference');api.referenceEdit.and.resolveTo();api.equipmentLookup.and.resolveTo(page([]));
 });
 it('denies list and write without grants',async()=>{
   api.capabilities.and.resolveTo({...caps,referenceCatalogList:false});
   const f=TestBed.createComponent(ReferenceManagementComponent);const c=f.componentInstance;
   await c.ngOnInit();c.openCreate();await c.save();expect(api.referenceList).not.toHaveBeenCalled();expect(api.referenceCreate).not.toHaveBeenCalled();f.destroy();
 });
 it('renders the shared table and uses the loaded version',async()=>{
   const f=TestBed.createComponent(ReferenceManagementComponent);const c=f.componentInstance;spyOn(window,'confirm').and.returnValue(true);
   f.detectChanges();await f.whenStable();f.detectChanges();expect(f.nativeElement.querySelector('app-base')).not.toBeNull();
   c.openEdit(insurance);f.detectChanges();expect(f.nativeElement.querySelector('app-checkbox')).not.toBeNull();c.form.active=false;await c.save();
   expect(api.referenceEdit).toHaveBeenCalledOnceWith({kind:'Insurance',guid:insurance.guid,name:insurance.name,active:false,version:insurance.version});f.destroy();
 });
 it('creates a new admission type in a stable category using the existing management page',async()=>{
   const f=TestBed.createComponent(ReferenceManagementComponent);const c=f.componentInstance;spyOn(window,'confirm').and.returnValue(true);
   await c.ngOnInit();c.setKind('AdmissionType');await f.whenStable();
   c.openCreate();c.form.name='Fixture admission type';c.form.category='Emergency';await c.save();
   expect(api.referenceCreate).toHaveBeenCalledOnceWith({kind:'AdmissionType',name:'Fixture admission type',category:'Emergency'});f.destroy();
 });
 it('registers metadata for a protected clinical alert code',async()=>{
   const f=TestBed.createComponent(ReferenceManagementComponent);const c=f.componentInstance;spyOn(window,'confirm').and.returnValue(true);
   await c.ngOnInit();c.setKind('AdmissionAlert');await f.whenStable();
   c.openCreate();c.form.name='Fixture alert note';c.form.category='Allergy';await c.save();
   expect(api.referenceCreate).toHaveBeenCalledOnceWith({kind:'AdmissionAlert',name:'Fixture alert note',category:'Allergy'});f.destroy();
 });
 it('uses the operation-specific equipment lookup',async()=>{
   const f=TestBed.createComponent(ReferencePickerComponent);const c=f.componentInstance;f.componentRef.setInput('mode','TemperatureEquipment');
   const load=spyOn(c,'load').and.callThrough();c.open();await load.calls.mostRecent().returnValue;
   expect(api.equipmentLookup).toHaveBeenCalledOnceWith('Temperature',{search:'',pageNumber:1,pageSize:20});
   expect(api.referenceLookup).not.toHaveBeenCalled();f.destroy();
 });
 it('keeps applied filters and rejects late responses after closing',async()=>{
   const f=TestBed.createComponent(ReferencePickerComponent);const c=f.componentInstance;
   const load=spyOn(c,'load').and.callThrough();c.open();await load.calls.mostRecent().returnValue;
   c.search='Fixture';await c.load();c.search='draft';await c.load(2,false);
   expect(api.referenceLookup.calls.mostRecent().args).toEqual(['Insurance',{search:'Fixture',pageNumber:2,pageSize:20}]);
   let resolve!:(p:PhysicianPage<ReferenceChoice>)=>void;api.referenceLookup.and.returnValue(new Promise(r=>resolve=r));
   const pending=c.load();c.close();resolve(page([insurance]));await pending;expect(c.page()).toBeNull();f.destroy();
 });
 it('does not emit selection after role change',async()=>{
   const f=TestBed.createComponent(ReferencePickerComponent);const c=f.componentInstance;
   const emit=spyOn(c.picked,'emit'),load=spyOn(c,'load').and.callThrough();c.open();await load.calls.mostRecent().returnValue;
   c.select(insurance.guid);current=false;c.apply();expect(emit).not.toHaveBeenCalled();f.destroy();
 });
});
