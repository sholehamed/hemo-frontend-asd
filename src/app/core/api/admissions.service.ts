import { Injectable, inject } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { HemoCompanyHttp } from './hemo-company-http';
import { firstValueFrom } from 'rxjs';
export interface PatientIdentity {guid:string;firstName:string;lastName:string;fatherName:string|null;birthDate:string|null;gender:string;mobile:string|null}
export interface CreateAdmission {
  identificationType:string;identificationNumber:string;firstName:string;lastName:string;fatherName:string|null;birthDate:string|null;gender:string;mobile:string|null;
  useCatalog?:boolean;hisNumber:string;ward:string;bedNumber:string;bedGuid?:string|null;physician:string;physicianUserGuid?:string|null;admissionType:string;admissionTypeGuid?:string|null;diagnosis:string|null;insurance:string|null;insuranceGuid?:string|null;bloodGroup:string|null;transfusionHistory:string;
  allergy:boolean;leukoreduced:boolean;irradiated:boolean;alloantibody:boolean;notes:string|null
}
export interface AdmissionView extends CreateAdmission {admissionTypeName?:string|null;roomName?:string|null;guid:string;patientGuid:string;admittedAt:string;identityStatus:string;identityReviewedAt:string|null;wristbandCode:string;status:string;historyReviewedAt:string|null;clearanceChecklist:number;clearanceNotes:string|null;clearanceReviewedAt:string|null;version:string}
export interface AdmissionFilters {search?:string;ward?:string;identityStatus?:string;bloodGroup?:string;status?:string;pageNumber?:number;pageSize?:number;from?:string|null;to?:string|null}
export interface AdmissionPage {data:AdmissionView[];pageNumber:number;totalCount:number;totalPages:number;hasPreviousPage:boolean;hasNextPage:boolean}
export interface AdmissionGroup {name:string;count:number}
export interface AdmissionStats {total:number;active:number;verified:number;mismatch:number;ready:number;wards:AdmissionGroup[];bloodGroups:AdmissionGroup[]}
export interface AdmissionLocationEvent {guid:string;action:string;previousBedGuid:string|null;previousWard:string|null;previousRoomName:string|null;previousBedNumber:string|null;bedGuid:string|null;ward:string;roomName:string|null;bedNumber:string;actorUserGuid:string;actorRoleGuid:string;occurredAt:string}
export interface AdmissionLocationPage {data:AdmissionLocationEvent[];pageNumber:number;totalCount:number;totalPages:number;hasPreviousPage:boolean;hasNextPage:boolean}
export interface AdmissionReview {kind:string;outcome:string;checklist:number;notes:string|null;reviewedAt:string}
export interface ReviewRequest {guid:string;kind:'Identity'|'History'|'Clearance';outcome:string;checklist:number;notes:string|null;version:string}
export interface UpdateAdmission {guid:string;ward:string;bedNumber:string;bedGuid?:string|null;physician:string;physicianUserGuid?:string|null;diagnosis:string|null;insurance:string|null;insuranceGuid?:string|null;notes:string|null;version:string}
export interface UpdatePatientIdentity {guid:string;identificationType:string;identificationNumber:string;firstName:string;lastName:string;fatherName:string|null;birthDate:string|null;gender:string;mobile:string|null;reason:string;version:string}
@Injectable({providedIn:'root'})
export class AdmissionsService {
  private readonly http=inject(HemoCompanyHttp);private readonly url='/Identity/PatientAdmission';
  list(filters:AdmissionFilters={}){return firstValueFrom(this.http.post<AdmissionPage>(this.url+'/BindPaging',filters));}
  get(guid:string){return firstValueFrom(this.http.get<AdmissionView>(this.url+'/'+encodeURIComponent(guid)));}
  find(identificationType:string,identificationNumber:string){return firstValueFrom(this.http.get<PatientIdentity|null>(this.url+'/FindPatient',{params:new HttpParams().set('identificationType',identificationType).set('identificationNumber',identificationNumber)}));}
  create(request:CreateAdmission){return firstValueFrom(this.http.post<string>(this.url,request));}
  update(request:UpdateAdmission){return firstValueFrom(this.http.put<void>(this.url,request));}
  updateIdentity(request:UpdatePatientIdentity){return firstValueFrom(this.http.put<void>(this.url+'/PatientIdentity',request));}
  history(guid:string){return firstValueFrom(this.http.get<AdmissionView[]>(this.url+'/'+encodeURIComponent(guid)+'/History'));}
  locationHistory(guid:string,pageNumber=1){return firstValueFrom(this.http.get<AdmissionLocationPage>(this.url+'/'+encodeURIComponent(guid)+'/LocationHistory',{params:new HttpParams().set('pageNumber',pageNumber).set('pageSize',20)}));}
  reviews(guid:string){return firstValueFrom(this.http.get<AdmissionReview[]>(this.url+'/'+encodeURIComponent(guid)+'/Reviews'));}
  stats(filters:{ward?:string;from?:string|null;to?:string|null}={}){return firstValueFrom(this.http.post<AdmissionStats>(this.url+'/Stats',filters));}
  review(request:ReviewRequest){return firstValueFrom(this.http.post<void>(this.url+'/Review',request));}
}
