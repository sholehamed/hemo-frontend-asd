import {Component} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {FormsModule,NgForm} from '@angular/forms';
import {By} from '@angular/platform-browser';
import {InputNumberComponent} from './input-number.component';
import {InputStringComponent} from '../input-string/input-string.component';
import {MessageService} from 'primeng/api';
@Component({standalone:true,imports:[FormsModule,InputNumberComponent,InputStringComponent],template:`
<form #form="ngForm">
<app-input-number [Native]="true" FieldName="temperature" Label="Temperature" [Step]="0.01" [Data]="temperature" (DataValueChange)="temperature=$event"/>
<app-input-number [Native]="true" FieldName="percent" Label="Percent" [Min]="0" [Max]="100" [Step]="1" [Required]="true" [Data]="percent" (DataValueChange)="percent=$event"/>
<app-input-string [Standalone]="true" FieldName="time" Label="Time" [maxlength]="null" [Data]="time" (DataValueChange)="time=$event"/>
<app-input-number Label="Legacy" [Data]="legacy" (DataValueChange)="legacy=$event"/>
</form>`})
class Host{temperature:number|null=-2.37;percent:number|null=100;time='12:34:56';legacy=7;}
describe('Shared number and string inputs',()=>{
 it('preserves signed decimal values, nulls, bounds, original field names and legacy formatted input',async()=>{
   await TestBed.configureTestingModule({imports:[Host],providers:[MessageService]}).compileComponents();
   const f=TestBed.createComponent(Host);f.detectChanges();await f.whenStable();f.detectChanges();
   const host=f.nativeElement as HTMLElement;
   const temp=host.querySelector<HTMLInputElement>('input[name="temperature"]')!;
   const percent=host.querySelector<HTMLInputElement>('input[name="percent"]')!;
   const time=host.querySelector<HTMLInputElement>('input[name="time"]')!;
   expect(temp).withContext('native temperature input retains its field name').not.toBeNull();
   expect(percent).withContext('native percent input retains its field name').not.toBeNull();
   expect(time).withContext('standalone time input retains its field name').not.toBeNull();
   expect(temp.value).toBe('-2.37');expect(temp.step).toBe('0.01');expect(temp.hasAttribute('min')).toBeFalse();expect(temp.hasAttribute('max')).toBeFalse();
   expect(percent.min).toBe('0');expect(percent.max).toBe('100');expect(percent.required).toBeTrue();
   percent.value='101';percent.dispatchEvent(new Event('input',{bubbles:true}));f.detectChanges();
   expect(f.componentInstance.percent).toBe(101);expect(percent.validity.rangeOverflow).toBeTrue();
   temp.value='';temp.dispatchEvent(new Event('input',{bubbles:true}));f.detectChanges();expect(f.componentInstance.temperature).toBeNull();
   time.value='23:59:58';time.dispatchEvent(new Event('input',{bubbles:true}));f.detectChanges();expect(f.componentInstance.time).toBe('23:59:58');
   expect(host.querySelector('p-inputnumber')).not.toBeNull();
   const form=f.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
   expect(form.controls['temperature']).toBeDefined();expect(form.controls['time']).toBeUndefined();
   expect(form.controls['percent'].hasError('max')).toBeTrue();
   f.destroy();
 });
});
