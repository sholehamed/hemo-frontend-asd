import { Pipe, PipeTransform } from '@angular/core';
import moment from 'moment-jalaali';
import { isoToJalali, jalaliToIso } from './jalali-date';

// HEMO already keeps calendar-only Jalali strings; preserve existing validation and API conversion.
// Use LOCAL calendar components, never toISOString() for the picker value.
@Pipe({name:'hemoPickerDate',standalone:true,pure:true})
export class HemoPickerDatePipe implements PipeTransform {
  transform(value:string|null|undefined) {
    const iso=value?jalaliToIso(value):null;
    if(!iso)return null;
    const [y,m,d]=iso.split('-').map(Number);
    return moment([y,m-1,d]).locale('fa');
  }
}
export function pickerToJalali(value:unknown):string {
  if(!moment.isMoment(value)||!value.isValid())return '';
  const iso=[String(value.year()).padStart(4,'0'),String(value.month()+1).padStart(2,'0'),String(value.date()).padStart(2,'0')].join('-');
  return isoToJalali(iso);
}
