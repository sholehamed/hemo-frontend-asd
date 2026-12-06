import {Component} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {FormControl,FormsModule,NgForm,Validators} from '@angular/forms';
import {By} from '@angular/platform-browser';
import {InputTextareaComponent} from './input-textarea.component';
@Component({standalone:true,imports:[FormsModule,InputTextareaComponent],template:`
<form>
  <app-input-textarea FieldName="clinicalNotes" Label="Notes" [Rows]="4" [maxlength]="2000" [Required]="true" [Data]="notes" (DataValueChange)="notes=$event"/>
  <app-input-textarea FieldName="standaloneNote" [Standalone]="true" [Disabled]="true" [Data]="standalone"/>
</form>
<app-input-textarea FieldId="reactive-note" Label="Reactive" [Rows]="2" [maxlength]="500" [Control]="control"/>
`})
class Host{notes='First line\nSecond line';standalone='Disabled';control=new FormControl('Original',{nonNullable:true,validators:[Validators.maxLength(500)]});}
describe('Company shared textarea',()=>{
 it('preserves multiline values, names, bounds, disabled and reactive form contracts',async()=>{
   const f=TestBed.configureTestingModule({imports:[Host]}).createComponent(Host);
   f.detectChanges();await f.whenStable();f.detectChanges();
   const host=f.nativeElement as HTMLElement;
   const notes=host.querySelector<HTMLTextAreaElement>('textarea[name="clinicalNotes"]')!;
   const standalone=host.querySelector<HTMLTextAreaElement>('textarea[name="standaloneNote"]')!;
   const reactive=host.querySelector<HTMLTextAreaElement>('#reactive-note')!;
   expect(notes.value).toBe('First line\nSecond line');expect(notes.rows).toBe(4);expect(notes.maxLength).toBe(2000);expect(notes.required).toBeTrue();
   expect(standalone.disabled).toBeTrue();expect(reactive.maxLength).toBe(500);
   notes.value='New\nNote';notes.dispatchEvent(new Event('input',{bubbles:true}));f.detectChanges();
   expect(f.componentInstance.notes).toBe('New\nNote');
   const form=f.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
   expect(form.controls['clinicalNotes']).toBeDefined();expect(form.controls['standaloneNote']).toBeUndefined();
   reactive.value='Edited';reactive.dispatchEvent(new Event('input',{bubbles:true}));f.detectChanges();
   expect(f.componentInstance.control.value).toBe('Edited');expect(f.componentInstance.control.dirty).toBeTrue();
   reactive.dispatchEvent(new Event('blur'));expect(f.componentInstance.control.touched).toBeTrue();
   f.componentInstance.control.disable();f.detectChanges();expect(reactive.disabled).toBeTrue();
   f.componentInstance.control.setValue('Reset');f.detectChanges();expect(reactive.value).toBe('Reset');
   f.destroy();
 });
});
