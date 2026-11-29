import { Component,input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { AdmissionView } from '../../core/api/admissions.service';
import { isoToJalali } from '../../shared/jalali-date';
import { label } from '../../shared/admission-utils';
@Component({selector:'app-admission-table',standalone:true,imports:[RouterLink,ButtonModule,TableModule,TagModule],template:`
<div class="table-wrap"><p-table [value]="rows()" dataKey="guid" [rowHover]="true" [showGridlines]="true" [tableStyle]="{'min-width':'48rem'}">
<ng-template #header><tr><th>نام بیمار / شماره پرونده</th><th>شناسه هویتی</th><th>بخش و تخت</th><th>گروه خونی</th><th>وضعیت هویت</th><th>پذیرش</th>@if(showActions()){<th>عملیات</th>}</tr></ng-template>
<ng-template #body let-a><tr>
<td><strong>{{a.firstName}} {{a.lastName}}</strong><br><span class="text-muted-color" dir="ltr">{{a.hisNumber}}</span></td>
<td><span dir="ltr">{{a.identificationNumber}}</span></td><td>{{a.ward}} / {{a.bedNumber}}</td><td><strong dir="ltr">{{a.bloodGroup||'—'}}</strong></td>
<td><p-tag [value]="label(a.identityStatus)" [severity]="a.identityStatus==='Verified'?'success':a.identityStatus==='Mismatch'?'danger':'warn'"/>@if(a.allergy||a.alloantibody||a.transfusionHistory==='Reaction'){<br><p-tag value="هشدار سابقه" severity="danger"/>}</td>
<td>{{date(a.admittedAt)}}<br><small>{{label(a.status)}}</small></td>
@if(showActions()){<td><div class="flex flex-wrap gap-1"><a pButton severity="info" [text]="true" [routerLink]="['/admission/detail',a.guid]"><i class="pi pi-eye"></i><span>جزئیات / مچ‌بند</span></a>@if(showIdentityAction()){<a pButton severity="secondary" [text]="true" [routerLink]="['/admission/identity']" [queryParams]="{guid:a.guid}">تطبیق</a>}</div></td>}
</tr></ng-template>
<ng-template #emptymessage><tr><td [attr.colspan]="showActions()?7:6" class="text-center text-muted-color">پرونده‌ای برای نمایش وجود ندارد.</td></tr></ng-template></p-table></div>`})
export class AdmissionTableComponent {readonly rows=input.required<AdmissionView[]>();readonly showActions=input(true);readonly showIdentityAction=input(true);readonly label=label;readonly date=isoToJalali;}
