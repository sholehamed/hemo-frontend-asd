import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { HttpTestingController } from '@angular/common/http/testing';
import { companyTestProviders } from '../../../testing/company-test-providers';
import { InputStringComponent } from './input-string.component';

@Component({
  standalone: true,
  imports: [FormsModule, InputStringComponent],
  template: '<form><app-input-string></app-input-string></form>'
})
class HostComponent {}

describe('InputStringComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let component: InputStringComponent;
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: companyTestProviders()
    }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    component = fixture.debugElement.query(By.directive(InputStringComponent)).componentInstance;
    await fixture.whenStable();
    fixture.detectChanges();
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());
  it('keeps native readonly focusable, named and separate from legacy disabled', async () => {
    component.NativeReadOnly = true;
    component.InputId = 'organization-name';
    component.FieldName = 'organization';
    component.Data = 'Hospital';
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    expect(input.readOnly).toBeTrue();
    expect(input.disabled).toBeFalse();
    expect(input.id).toBe('organization-name');
    expect(input.name).toBe('organization');
    expect(input.value).toBe('Hospital');
    component.ReadOnly = true;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(input.disabled).toBeTrue();
  });
  it('supports compact accessible standalone search without a length cap', async () => {
    component.HideLabel = true;
    component.AriaLabel = 'Search menu';
    component.Standalone = true;
    component.maxlength = null;
    const values: string[] = [];
    component.DataValueChange.subscribe(value => values.push(value));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    expect(fixture.nativeElement.querySelector('label')).toBeNull();
    expect(input.getAttribute('aria-label')).toBe('Search menu');
    input.value = 'آزمایش';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(values).toEqual(['آزمایش']);
  });
  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
