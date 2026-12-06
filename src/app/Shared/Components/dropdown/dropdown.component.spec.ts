import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { HttpTestingController } from '@angular/common/http/testing';
import { companyTestProviders } from '../../../testing/company-test-providers';
import { DropdownComponent } from './dropdown.component';

@Component({
  standalone: true,
  imports: [FormsModule, DropdownComponent],
  template: '<form><app-dropdown></app-dropdown></form>'
})
class HostComponent {}

describe('DropdownComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let component: DropdownComponent;
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: companyTestProviders()
    }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    component = fixture.debugElement.query(By.directive(DropdownComponent)).componentInstance;
    await fixture.whenStable();
    fixture.detectChanges();
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());
  it('should create', () => {
    expect(component).toBeTruthy();
    expect(fixture.debugElement.query(By.css('p-dropdown'))).not.toBeNull();
  });
  it('associates the visible label with the dropdown input', () => {
    const label=fixture.nativeElement.querySelector('label') as HTMLLabelElement;
    expect(label.htmlFor).toBe(component.Name+'-input');
    expect(fixture.nativeElement.querySelector('[id="'+label.htmlFor+'"]')).not.toBeNull();
  });
  it('preserves empty-string, zero and null as distinct controlled values', () => {
    component.ControlledOptions=true;
    component.DataIdName='value';
    component.Options=[{value:'',name:'All'},{value:0,name:'Zero'},{value:null,name:'Unspecified'}];
    for(const value of ['',0,null]){
      component.Data=value;
      component.setData();
      expect(component.SelectedData).toBe(component.Options.find(option=>option.value===value));
    }
    const refreshed={value:0,name:'Updated zero'};
    component.Options=[refreshed];
    component.Data=0;
    component.ngOnChanges({Options:{currentValue:component.Options}});
    expect(component.SelectedData).toBe(refreshed);
    component.Data='';
    component.ngOnChanges({Data:{currentValue:''}});
    expect(component.SelectedData).toBeNull();
  });
  it('emits null safely when either dropdown mode clears its selection', () => {
    spyOn(component.DataValueChange,'emit');
    spyOn(component.DataChange,'emit');
    for(const controlled of [false,true]){
      component.ControlledOptions=controlled;
      expect(()=>component.ngModelChange(null)).not.toThrow();
    }
    expect(component.DataValueChange.emit).toHaveBeenCalledTimes(2);
    expect(component.DataValueChange.emit).toHaveBeenCalledWith(null);
    expect(component.DataChange.emit).toHaveBeenCalledTimes(2);
    expect(component.DataChange.emit).toHaveBeenCalledWith(null);
  });
  it('emits the configured identifier and selected object', () => {
    const option = { guid: 'fixture-option', name: 'گزینه آزمون' };
    spyOn(component.DataValueChange, 'emit');
    spyOn(component.DataChange, 'emit');
    component.ngModelChange(option);
    expect(component.DataValueChange.emit).toHaveBeenCalledWith(option.guid);
    expect(component.DataChange.emit).toHaveBeenCalledWith(option);
  });
});
