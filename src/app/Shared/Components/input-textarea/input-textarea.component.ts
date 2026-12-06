import { Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { ControlContainer, FormsModule, NgForm, FormControl, ReactiveFormsModule } from '@angular/forms';
import { NgIf } from '@angular/common';
import { InputText, InputTextModule } from 'primeng/inputtext';
import { StaticFunctions } from '../../Services/StaticFunctions';
import { Textarea, TextareaModule } from 'primeng/textarea';

@Component({
    selector: 'app-input-textarea',
    templateUrl: './input-textarea.component.html',
    viewProviders: [{ provide: ControlContainer, useFactory: () => inject(NgForm, {optional:true,skipSelf:true}) }],
    styleUrls: ['./input-textarea.component.css'],
    imports: [
        FormsModule,
        ReactiveFormsModule,
        NgIf,
        TextareaModule
    ],
    standalone: true
})
export class InputTextareaComponent implements OnInit {
  @Input() Standalone = false;
  @Input() FieldName: string | null = null;
  @Input() FieldId: string | null = null;
  @Input() maxlength: number | null = null;
  @Input() Placeholder = '';
  @Input() Disabled = false;
  @Input() Control: FormControl | null = null;
  @Input() Rows: Number =1
  @Input() Direction: any = "rtl"
  @Input() Submitted: boolean = false
  @Input() ReadOnly: boolean = false
  @Input() Required: boolean = false
  @Input() Label: string = ""
  @Input() Data: any
  @Output() DataValueChange = new EventEmitter();
   Name: string="";
  constructor() {
      this.Name=StaticFunctions.GetUUID();
   }

  ngOnInit(): void {
  }

  OnDataValueChange(Data: any) {
    this.DataValueChange.emit(Data);
  }

}
