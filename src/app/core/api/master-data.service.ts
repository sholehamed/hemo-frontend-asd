import { Injectable,inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { HemoCompanyHttp } from './hemo-company-http';
export interface PhysicianPage<T>{data:T[];pageNumber:number;totalCount:number;totalPages:number;hasPreviousPage:boolean;hasNextPage:boolean}
export interface PhysicianChoice{userGuid:string;name:string;medicalCouncilNumber?:string|null;specialty?:string|null}
export interface PhysicianProfile extends PhysicianChoice{guid:string;medicalCouncilNumber:string;specialty:string|null;active:boolean;selectable:boolean;version:string}
export interface PhysicianCapabilities{physicianList:boolean;physicianCandidates:boolean;physicianLookup:boolean;physicianCreate:boolean;physicianEdit:boolean;careLocationList?:boolean;careLocationCreate?:boolean;careLocationEdit?:boolean;careBedLookup?:boolean;referenceCatalogList?:boolean;referenceCatalogCreate?:boolean;referenceCatalogEdit?:boolean;insuranceLookup?:boolean;supplySourceLookup?:boolean;bankEquipmentLookup?:boolean}
export type CareKind='Ward'|'Room'|'Bed';
export type CareListKind=CareKind|'Facility';
export interface CareLocationRow {guid:string;name:string;parentGuid:string|null;parentName:string|null;active:boolean;selectable:boolean;version:string;code?:string|null}
export interface CareBedChoice {bedGuid:string;bedNumber:string;roomGuid:string;roomName:string;wardGuid:string;ward:string;wardCode?:string|null}
export interface CareParentChoice {guid:string;name:string}
export interface CareBedLookupPage extends PhysicianPage<CareBedChoice>{facilityName?:string|null;wards?:CareParentChoice[]|null;rooms?:CareParentChoice[]|null}
export interface CareChoice {guid:string;label:string;bed?:CareBedChoice}
export type ReferenceKind='Insurance'|'SupplySource'|'AdmissionType'|'AdmissionAlert';
export interface AdmissionAlertDefinition {code:string;name:string}
export type ReferencePickerMode=Exclude<ReferenceKind,'AdmissionAlert'>|'ReceiveEquipment'|'TemperatureEquipment';
export interface ReferenceChoice {guid:string;name:string}
export interface ReferenceRow extends ReferenceChoice {active:boolean;version:string;category?:string|null}
export interface EquipmentChoice extends ReferenceChoice {code:string;category:string;status:string;operational:boolean}
export interface ReferenceOption extends ReferenceChoice {label:string;equipment?:EquipmentChoice}
@Injectable({providedIn:'root'})
export class MasterDataService{
 private readonly http=inject(HemoCompanyHttp);private readonly url='/Identity/HemoMasterData';
 capabilities(){return firstValueFrom(this.http.get<PhysicianCapabilities>(this.url+'/Capabilities'));}
 list(filter:{search?:string;active?:boolean;pageNumber:number;pageSize:number}){return firstValueFrom(this.http.post<PhysicianPage<PhysicianProfile>>(this.url+'/PhysicianList',filter));}
 choices(mode:'candidate'|'lookup',filter:{search:string;pageNumber:number;pageSize:number}){return firstValueFrom(this.http.post<PhysicianPage<PhysicianChoice>>(this.url+(mode==='candidate'?'/PhysicianCandidates':'/PhysicianLookup'),filter));}
 create(input:{userGuid:string;medicalCouncilNumber:string;specialty:string|null}){return firstValueFrom(this.http.post<string>(this.url+'/PhysicianCreate',input));}
 careList(input:{kind:CareListKind;search?:string;parentGuid?:string;active?:boolean;pageNumber:number;pageSize:number}){return firstValueFrom(this.http.post<PhysicianPage<CareLocationRow>>(this.url+'/CareLocationList',input));}
 careLookup(input:{search?:string;wardGuid?:string;roomGuid?:string;pageNumber:number;pageSize:number;includeHierarchy?:boolean}){return firstValueFrom(this.http.post<CareBedLookupPage>(this.url+'/CareBedLookup',input));}
 careCreate(input:{kind:CareKind;name:string;parentGuid?:string;code?:string}){return firstValueFrom(this.http.post<string>(this.url+'/CareLocationCreate',input));}
 careEdit(input:{kind:CareKind;guid:string;name:string;active:boolean;version:string;code?:string}){return firstValueFrom(this.http.post<void>(this.url+'/CareLocationEdit',input));}
 referenceList(input:{kind:ReferenceKind;search?:string;active?:boolean;pageNumber:number;pageSize:number}){return firstValueFrom(this.http.post<PhysicianPage<ReferenceRow>>(this.url+'/ReferenceCatalogList',input));}
 referenceCreate(input:{kind:ReferenceKind;name:string;category?:string}){return firstValueFrom(this.http.post<string>(this.url+'/ReferenceCatalogCreate',input));}
 referenceEdit(input:{kind:ReferenceKind;guid:string;name:string;active:boolean;version:string}){return firstValueFrom(this.http.post<void>(this.url+'/ReferenceCatalogEdit',input));}
 referenceLookup(mode:Exclude<ReferenceKind,'AdmissionAlert'>,input:{search?:string;pageNumber:number;pageSize:number}){return firstValueFrom(this.http.post<PhysicianPage<ReferenceChoice>>(this.url+(mode==='Insurance'?'/InsuranceLookup':mode==='AdmissionType'?'/AdmissionTypeLookup':'/SupplySourceLookup'),input));}
 admissionAlertDefinitions(){return firstValueFrom(this.http.post<AdmissionAlertDefinition[]>(this.url+'/AdmissionAlertLookup',{}));}
 equipmentLookup(purpose:'Receive'|'Temperature',input:{search?:string;pageNumber:number;pageSize:number}){return firstValueFrom(this.http.post<PhysicianPage<EquipmentChoice>>(this.url+'/BankEquipmentLookup',{...input,purpose}));}
 edit(input:{guid:string;medicalCouncilNumber:string;specialty:string|null;active:boolean;version:string}){return firstValueFrom(this.http.post<void>(this.url+'/PhysicianEdit',input));}
}
