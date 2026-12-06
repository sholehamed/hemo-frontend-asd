import { Component } from '@angular/core';
import { By } from '@angular/platform-browser';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { companyTestProviders } from '../../testing/company-test-providers';
import { BaseComponent } from './base.component';
describe('BaseComponent', () => {
  let fixture: ComponentFixture<BaseComponent>;
  let component: BaseComponent;
  beforeEach(async () => {
    await TestBed.configureTestingModule({imports: [BaseComponent], providers: companyTestProviders()}).compileComponents();
    fixture = TestBed.createComponent(BaseComponent);
    component = fixture.componentInstance;
    component.DataUrl = 'fixture/base';
    fixture.detectChanges();
    const requests = TestBed.inject(HttpTestingController).match(r => r.method === 'POST' && r.url.endsWith('/fixture/base'));
    expect(requests.length).toBeGreaterThan(0);
    for (const request of requests) request.flush({data: [], pageNumber: 1, totalPages: 0, totalCount: 0});
    fixture.detectChanges();
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());
  it('should create', () => { expect(component).toBeTruthy(); });
});

@Component({
  standalone: true, imports: [BaseComponent],
  template: '<app-base [LocalRows]="rows" [LocalShowEmpty]="showEmpty" [LocalColumnCount]="2" LocalLabel="Test results" LocalEmptyMessage="No rows"><ng-template #Header><tr><th>Name</th><th>Action</th></tr></ng-template><ng-template #Body let-row><tr><td>{{row.name}}</td><td><button (click)="chosen=row.guid">Choose</button></td></tr></ng-template></app-base>'
})
class LocalGridHost {
  rows = [{guid:'a',name:'First'},{guid:'b',name:'Second'}];
  chosen = '';
  showEmpty = true;
}
describe('BaseComponent local rows', () => {
  it('renders caller rows and actions without HTTP or pagination; clears and shows empty state', async () => {
    await TestBed.configureTestingModule({imports:[LocalGridHost],providers:companyTestProviders()}).compileComponents();
    const fixture = TestBed.createComponent(LocalGridHost);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectNone(() => true);
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelectorAll('tbody tr').length).toBe(2);
    expect(el.querySelector('p-paginator')).toBeNull();
    expect(el.querySelector('[role="region"]')?.getAttribute('aria-label')).toBe('Test results');
    (el.querySelector('tbody button') as HTMLButtonElement).click();
    expect(fixture.componentInstance.chosen).toBe('a');
    const base = fixture.debugElement.query(By.directive(BaseComponent)).componentInstance as BaseComponent;
    spyOn(base.ExternalPageChange,'emit');
    base.onPage({first:20,rows:20});
    expect(base.ExternalPageChange.emit).not.toHaveBeenCalled();
    // Histories can contain rows without a GUID; all records and their order must remain visible.
    fixture.componentInstance.rows = Array.from({length: 24}, (_, index) => ({guid: '', name: 'History '+index}));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.querySelectorAll('tbody tr').length).toBe(24);
    expect(el.querySelector('tbody tr:first-child td')?.textContent).toBe('History 0');
    expect(el.querySelector('tbody tr:last-child td')?.textContent).toBe('History 23');
    expect(el.querySelector('p-paginator')).toBeNull();
    fixture.componentInstance.rows = [];
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.querySelector('tbody td')?.textContent).toContain('No rows');
    expect(el.querySelector('tbody td')?.getAttribute('colspan')).toBe('2');
    expect(el.querySelector('tbody td')?.classList.contains('base-grid-empty')).toBeTrue();
    fixture.componentInstance.showEmpty = false;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.querySelector('tbody td')).toBeNull();
    fixture.componentInstance.showEmpty = true;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.querySelector('tbody td')?.textContent).toContain('No rows');
    http.verify();
  });
});

@Component({
  standalone: true, imports: [BaseComponent],
  template: '<app-base [LocalRows]="rows" [LocalColumnCount]="groups.length+1"><ng-template #Header><tr><th>Code</th>@for(g of groups;track g){<th>{{g}}</th>}</tr></ng-template><ng-template #Body let-code><tr><td>{{code}}</td>@for(g of groups;track g){<td>{{code}}-{{g}}</td>}</tr></ng-template></app-base>'
})
class LocalMatrixHost {
  groups = ['A','B'];
  rows = ['X','Y'];
}
describe('BaseComponent local matrix', () => {
  it('renders primitive rows and dynamic columns without HTTP', async () => {
    await TestBed.configureTestingModule({imports:[LocalMatrixHost],providers:companyTestProviders()}).compileComponents();
    const fixture=TestBed.createComponent(LocalMatrixHost);
    fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges();
    const el:HTMLElement=fixture.nativeElement;
    expect(el.querySelectorAll('thead th').length).toBe(3);
    expect(el.querySelectorAll('tbody tr').length).toBe(2);
    expect(el.querySelector('tbody tr:last-child td:last-child')?.textContent).toBe('Y-B');
    fixture.componentInstance.groups=['A','B','C'];
    fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges();
    expect(el.querySelectorAll('thead th').length).toBe(4);
    expect(el.querySelector('tbody tr:last-child td:last-child')?.textContent).toBe('Y-C');
    const http=TestBed.inject(HttpTestingController);
    http.expectNone(()=>true); http.verify();
  });
});
