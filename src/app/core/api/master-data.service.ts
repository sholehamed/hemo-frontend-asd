import { Injectable,inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { HemoCompanyHttp } from './hemo-company-http';
export interface PhysicianPage<T>{data:T[];pageNumber:number;totalCount:number;totalPages:number;hasPreviousPage:boolean;hasNextPage:boolean}
export interface PhysicianChoice{userGuid:string;name:string;medicalCouncilNumber?:string;specialty?:string|null}
export interface PhysicianProfile extends PhysicianChoice{guid:string;medicalCouncilNumber:string;specialty:string|null;active:boolean;selectable:boolean;version:string}
export interface PhysicianCapabilities{physicianList:boolean;physicianCandidates:boolean;physicianLookup:boolean;physicianCreate:boolean;physicianEdit:boolean;careLocationList?:boolean;careLocationCreate?:boolean;careLocationEdit?:boolean;careBedLookup?:boolean}
export type CareKind='Ward'|'Room'|'Bed';
export interface CareLocationRow {guid:string;name:string;parentGuid:string|null;parentName:string|null;active:boolean;selectable:boolean;version:string}
export interface CareBedChoice {bedGuid:string;bedNumber:string;roomGuid:string;roomName:string;wardGuid:string;ward:string}
export interface CareChoice {guid:string;label:string;bed?:CareBedChoice}
@Injectable({providedIn:'root'})
export class MasterDataService{
 private readonly http=inject(HemoCompanyHttp);private readonly url='/Identity/HemoMasterData';
 capabilities(){return firstValueFrom(this.http.get<PhysicianCapabilities>(this.url+'/Capabilities'));}
 list(filter:{search?:string;active?:boolean;pageNumber:number;pageSize:number}){return firstValueFrom(this.http.post<PhysicianPage<PhysicianProfile>>(this.url+'/PhysicianList',filter));}
 choices(mode:'candidate'|'lookup',filter:{search:string;pageNumber:number;pageSize:number}){return firstValueFrom(this.http.post<PhysicianPage<PhysicianChoice>>(this.url+(mode==='candidate'?'/PhysicianCandidates':'/PhysicianLookup'),filter));}
 create(input:{userGuid:string;medicalCouncilNumber:string;specialty:string|null}){return firstValueFrom(this.http.post<string>(this.url+'/PhysicianCreate',input));}
 careList(input:{kind:CareKind;search?:string;parentGuid?:string;active?:boolean;pageNumber:number;pageSize:number}){return firstValueFrom(this.http.post<PhysicianPage<CareLocationRow>>(this.url+'/CareLocationList',input));}
 careLookup(input:{search?:string;wardGuid?:string;roomGuid?:string;pageNumber:number;pageSize:number}){return firstValueFrom(this.http.post<PhysicianPage<CareBedChoice>>(this.url+'/CareBedLookup',input));}
 careCreate(input:{kind:CareKind;name:string;parentGuid?:string}){return firstValueFrom(this.http.post<string>(this.url+'/CareLocationCreate',input));}
 careEdit(input:{kind:CareKind;guid:string;name:string;active:boolean;version:string}){return firstValueFrom(this.http.post<void>(this.url+'/CareLocationEdit',input));}
 edit(input:{guid:string;medicalCouncilNumber:string;specialty:string|null;active:boolean;version:string}){return firstValueFrom(this.http.post<void>(this.url+'/PhysicianEdit',input));}
}
