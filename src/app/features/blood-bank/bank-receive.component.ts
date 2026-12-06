import { ReferencePickerComponent } from '../master-data/reference-picker.component';
import type { ReferenceOption } from '../../core/api/master-data.service';
import { DateInputComponent } from '../../Shared/Components/date-input/date-input.component';
import { HemoPickerDatePipe,pickerToJalali } from '../../shared/hemo-picker-date';
import { Component,OnInit,OnDestroy,inject,signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router,RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { PanelModule } from 'primeng/panel';
import { InputTextModule } from 'primeng/inputtext';
import {InputTextareaComponent} from '../../Shared/Components/input-textarea/input-textarea.component';
import { DropdownComponent } from '../../Shared/Components/dropdown/dropdown.component';
import { InputStringComponent } from '../../Shared/Components/input-string/input-string.component';
import { HemoPageScope } from '../../core/hemo/hemo-page-scope';
import { HemoCompanyHttp } from '../../core/api/hemo-company-http';
import { BankPageAccess } from './bank-page-access';
import { BloodBankService } from '../../core/api/blood-bank.service';
import { RequestStateComponent } from '../../shared/components/request-state.component';
import { BLOOD_GROUPS,message } from '../../shared/admission-utils';
import { REQUEST_PRODUCTS } from '../blood-requests/blood-request-model';
import { localFields,toUtc } from './bank-time';
@Component({standalone:true,providers:[HemoPageScope,HemoCompanyHttp,BloodBankService,BankPageAccess],imports:[DateInputComponent,HemoPickerDatePipe,FormsModule,RouterLink,ButtonModule,PanelModule,InputTextModule,InputTextareaComponent,DropdownComponent,InputStringComponent,ReferencePickerComponent,RequestStateComponent],templateUrl:'./bank-receive.component.html'})
export class BankReceiveComponent implements OnInit,OnDestroy{
 readonly pickerToJalali=pickerToJalali;
 readonly scope=inject(HemoPageScope);readonly auth=inject(BankPageAccess);private api=inject(BloodBankService);private router=inject(Router);
 readonly savedGuid=signal<string|null>(null);readonly busy=signal(false);readonly error=signal<string|null>(null);readonly groups=BLOOD_GROUPS;readonly products=REQUEST_PRODUCTS;
 readonly productOptions=[{value:'',label:'انتخاب کنید'},...this.products.map(p=>({value:p.code,label:p.label}))];
 readonly groupOptions=[{value:'',label:'انتخاب کنید'},...this.groups.map(value=>({value,label:value}))];
 readonly supplySourceGuid=signal<string|null>(null);readonly equipmentGuid=signal<string|null>(null);
 setReference(field:'supplySource'|'equipmentCode',value:unknown){if(!this.canReceive()||this.busy()||this.savedGuid())return;const next=typeof value==='string'?value:'';if(next!==this.form[field]){if(field==='supplySource')this.supplySourceGuid.set(null);else this.equipmentGuid.set(null);}this.form[field]=next;}
 pickSupply(row:ReferenceOption){if(!this.canReceive()||!this.auth.bankCan('supplySourceLookup')||this.busy()||this.savedGuid())return;this.form.supplySource=row.name;this.supplySourceGuid.set(row.guid);}
 pickEquipment(row:ReferenceOption){if(!row.equipment?.operational||!this.canReceive()||!this.auth.bankCan('receiveEquipmentLookup')||this.busy()||this.savedGuid())return;this.form.equipmentCode=row.equipment.code;this.equipmentGuid.set(row.guid);}
 form={unitCode:'',productCode:'',bloodGroup:'',batchNumber:'',supplySource:'',equipmentCode:'',notes:''};received=localFields();expiry={date:'',time:''};
 async ngOnInit(){await this.auth.load();}
 ngOnDestroy(){this.scope.invalidate();this.supplySourceGuid.set(null);this.equipmentGuid.set(null);this.savedGuid.set(null);this.form={unitCode:'',productCode:'',bloodGroup:'',batchNumber:'',supplySource:'',equipmentCode:'',notes:''};this.expiry={date:'',time:''};}
 canReceive(){return this.auth.bankCan('receive')&&this.auth.bankCan('unit');}
 async save(){
   if(this.busy()||this.savedGuid()||!this.canReceive())return;
   this.error.set(null);this.busy.set(true);
   try{
     const x=this.form;
     if(!x.unitCode.trim()||!this.products.some(p=>p.code===x.productCode)||!this.groups.some(g=>g===x.bloodGroup)||!x.supplySource.trim()||!x.equipmentCode.trim())throw new Error('اطلاعات الزامی دریافت را تکمیل کنید.');
     const receivedAt=toUtc(this.received.date,this.received.time),expiresAt=toUtc(this.expiry.date,this.expiry.time);
     if(Date.parse(expiresAt)<=Date.parse(receivedAt))throw new Error('انقضا باید بعد از دریافت باشد.');
     const id=await this.api.receive({...x,...(this.supplySourceGuid()?{supplySourceGuid:this.supplySourceGuid()}:{}),...(this.equipmentGuid()?{equipmentGuid:this.equipmentGuid()}:{}),batchNumber:x.batchNumber||null,notes:x.notes||null,receivedAt,expiresAt});
     if(!this.scope.isCurrent())return;
     this.savedGuid.set(id);await this.router.navigate(['/hemo/bank/unit',id]);
   }catch(e){if(this.scope.isCurrent())this.error.set(message(e));}
   finally{if(this.scope.isCurrent())this.busy.set(false);}
 }
}
