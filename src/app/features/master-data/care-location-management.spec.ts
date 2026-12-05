import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {provideHttpClientTesting} from '@angular/common/http/testing';
import {provideNoopAnimations} from '@angular/platform-browser/animations';
import {MessageService} from 'primeng/api';
import {HemoPageScope} from '../../core/hemo/hemo-page-scope';
import {HemoRoleLifecycle} from '../../core/hemo/hemo-role-lifecycle';
import {MasterDataService,CareLocationRow,CareBedChoice,PhysicianPage} from '../../core/api/master-data.service';
import {CareLocationManagementComponent} from './care-location-management.component';
import {CareLocationPickerComponent} from './care-location-picker.component';

describe('R05 care catalog management and lookup',()=>{
 let current:boolean;let api:jasmine.SpyObj<MasterDataService>;
 const ward:CareLocationRow={guid:'ward-a',name:'Ward A',parentGuid:null,parentName:null,active:true,selectable:true,version:'AQIDBAUGBwg='};
 const bed:CareBedChoice={bedGuid:'bed-a',bedNumber:'01',roomGuid:'room-a',roomName:'Room A',wardGuid:ward.guid,ward:ward.name};
 const caps={physicianList:false,physicianCandidates:false,physicianLookup:false,physicianCreate:false,physicianEdit:false,careLocationList:true,careLocationCreate:true,careLocationEdit:true,careBedLookup:true};
 function page<T>(data:T[],pageNumber=1,totalPages=1):PhysicianPage<T>{return {data,pageNumber,totalCount:data.length,totalPages,hasPreviousPage:pageNumber>1,hasNextPage:pageNumber<totalPages};}
 beforeEach(()=>{
   current=true;api=jasmine.createSpyObj<MasterDataService>('MasterDataService',['capabilities','careList','careLookup','careCreate','careEdit']);
   TestBed.configureTestingModule({providers:[MessageService,provideNoopAnimations(),provideHttpClient(),provideHttpClientTesting(),HemoPageScope,{provide:HemoRoleLifecycle,useValue:{capture:()=>({}),isCurrent:()=>current}}]});
   TestBed.overrideComponent(CareLocationManagementComponent,{set:{providers:[HemoPageScope,{provide:MasterDataService,useValue:api}]}});
   TestBed.overrideComponent(CareLocationPickerComponent,{set:{providers:[{provide:MasterDataService,useValue:api}]}});
   api.capabilities.and.resolveTo(caps);api.careList.and.resolveTo(page([ward]));api.careLookup.and.resolveTo(page([bed]));api.careCreate.and.resolveTo('new-room');api.careEdit.and.resolveTo();
 });
 it('fails closed without management grants',async()=>{
   api.capabilities.and.resolveTo({...caps,careLocationList:false});
   const f=TestBed.createComponent(CareLocationManagementComponent);const c=f.componentInstance;
   await c.ngOnInit();c.openCreate();await c.save();expect(api.careList).not.toHaveBeenCalled();expect(api.careCreate).not.toHaveBeenCalled();f.destroy();
 });
 it('renders the shared table and preserves the version on deactivation',async()=>{
   const f=TestBed.createComponent(CareLocationManagementComponent);const c=f.componentInstance;
   spyOn(window,'confirm').and.returnValue(true);
   f.detectChanges();await f.whenStable();f.detectChanges();
   expect(f.nativeElement.querySelector('app-base')).not.toBeNull();
   c.openEdit(ward);f.detectChanges();expect(f.nativeElement.querySelector('app-checkbox')).not.toBeNull();
   c.form.active=false;await c.save();
   expect(api.careEdit).toHaveBeenCalledOnceWith({kind:'Ward',guid:ward.guid,name:ward.name,active:false,version:ward.version});f.destroy();
 });
 it('registers a normalized ward code and keeps the hospital list read-only',async()=>{
   const f=TestBed.createComponent(CareLocationManagementComponent);const c=f.componentInstance;
   spyOn(window,'confirm').and.returnValue(true);await c.ngOnInit();
   c.openCreate();c.form.name='Ward code';c.form.code='r07a';await c.save();
   expect(api.careCreate).toHaveBeenCalledOnceWith({kind:'Ward',name:'Ward code',code:'R07A'});
   const load=spyOn(c,'load').and.callThrough();c.setKind('Facility');await load.calls.mostRecent().returnValue;
   c.openCreate();c.openEdit(ward);expect(c.editing()).toBeNull();expect(api.careEdit).not.toHaveBeenCalled();f.destroy();
 });
 it('requires an explicitly selected parent for a room',async()=>{
   const f=TestBed.createComponent(CareLocationManagementComponent);const c=f.componentInstance;
   spyOn(window,'confirm').and.returnValue(true);await c.ngOnInit();
   const load=spyOn(c,'load').and.callThrough();c.setKind('Room');await load.calls.mostRecent().returnValue;
   c.openCreate();c.form.name='Room';await c.save();expect(api.careCreate).not.toHaveBeenCalled();
   c.choose({guid:ward.guid,label:ward.name});await c.save();
   expect(api.careCreate).toHaveBeenCalledOnceWith({kind:'Room',name:'Room',parentGuid:ward.guid});f.destroy();
 });
 it('keeps the applied search across pages and rejects late responses',async()=>{
   const f=TestBed.createComponent(CareLocationPickerComponent);const c=f.componentInstance;
   const load=spyOn(c,'load').and.callThrough();c.open();await load.calls.mostRecent().returnValue;
   c.search='Ward A';await c.load();c.search='unsaved';await c.load(2,false);
   expect(api.careLookup.calls.mostRecent().args).toEqual([{search:'Ward A',pageNumber:2,pageSize:20,includeHierarchy:true}]);
   let resolve!:(p:PhysicianPage<CareBedChoice>)=>void;api.careLookup.and.returnValue(new Promise(r=>resolve=r));
   const pending=c.load();c.close();resolve(page([bed]));await pending;
   expect(c.page()).toBeNull();expect(c.selected()).toBeNull();f.destroy();
 });
 it('filters beds by the selected ward and room and clears the old selection on parent change',async()=>{
   api.careLookup.and.resolveTo({...page([bed]),facilityName:'Fixture hospital',wards:[{guid:ward.guid,name:ward.name}],rooms:[{guid:bed.roomGuid,name:bed.roomName}]});
   const f=TestBed.createComponent(CareLocationPickerComponent);const c=f.componentInstance;
   const load=spyOn(c,'load').and.callThrough();c.open();await load.calls.mostRecent().returnValue;
   c.select(bed.bedGuid);c.chooseWard(ward.guid);await load.calls.mostRecent().returnValue;
   expect(c.selected()).toBeNull();expect(c.roomGuid()).toBeNull();
   expect(api.careLookup.calls.mostRecent().args[0]).toEqual(jasmine.objectContaining({wardGuid:ward.guid,includeHierarchy:true}));
   c.chooseRoom(bed.roomGuid);await load.calls.mostRecent().returnValue;
   expect(api.careLookup.calls.mostRecent().args[0]).toEqual(jasmine.objectContaining({wardGuid:ward.guid,roomGuid:bed.roomGuid}));
   c.chooseWard(null);await load.calls.mostRecent().returnValue;expect(c.roomGuid()).toBeNull();f.destroy();
 });
 it('does not emit a bed after a role change',async()=>{
   const f=TestBed.createComponent(CareLocationPickerComponent);const c=f.componentInstance;
   const emit=spyOn(c.picked,'emit'),load=spyOn(c,'load').and.callThrough();c.open();await load.calls.mostRecent().returnValue;
   c.select(bed.bedGuid);current=false;c.apply();expect(emit).not.toHaveBeenCalled();f.destroy();
 });
});
