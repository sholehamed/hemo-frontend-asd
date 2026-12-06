import { NgForm, ControlContainer, FormsModule } from '@angular/forms';
import { Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { InputNumber, InputNumberModule } from 'primeng/inputnumber';
import { NgIf } from '@angular/common';
import { InputText } from 'primeng/inputtext';
import { StaticFunctions } from '../../Services/StaticFunctions';

@Component({
    selector: 'app-input-number',
    templateUrl: './input-number.component.html',
    viewProviders: [{ provide: ControlContainer, useFactory: () => inject(NgForm, {optional:true,skipSelf:true}) }],
    styleUrls: ['./input-number.component.css'],
    imports: [
        InputNumberModule,
        InputText,
        FormsModule,
        NgIf
    ],
    standalone: true
})
export class InputNumberComponent implements OnInit {
  // Opt-in native numeric behavior for forms whose existing bounds and precision
  // must not be silently clamped or rounded by a formatted number widget.
  @Input() Native = false;
  @Input() Standalone = false;
  @Input() FieldName: string | null = null;
  @Input() AriaLabel: string | null = null;
  @Input() Min: number | string | null = null;
  @Input() Max: number | string | null = null;
  @Input() Step: number | string = 1;
  @Input() Direction: any = "rtl"
  @Input() Placeholder: string = ""
  @Input() Submitted: boolean = false
  @Input() Required: boolean = false
  @Input() Label: string = ""
  @Input() Data: any=""
  @Output() DataValueChange = new EventEmitter();
 Name: string="";
  @Input() maxlength: number;
  @Input() minlength: number ;
  @Input() ReadOnly: boolean = false;
    @Input()  useGrouping: boolean = false;
  constructor() {

   }

  ngOnInit(): void {
      this.Name=StaticFunctions.GetUUID();

  }


  OnDataValueChange(Data: any) {
    this.DataValueChange.emit(Data);
  }

}
