import { HemoPickerDatePipe,pickerToJalali } from './hemo-picker-date';
import { jalaliToIso } from './jalali-date';
describe('Company date picker calendar-only bridge',()=>{
 const pipe=new HemoPickerDatePipe();
 it('roundtrips Persian dates at Nowruz, leap day and year boundary without UTC serialization',()=>{
   for(const value of ['۱۴۰۳/۱۲/۳۰','1404/01/01','1405/09/09','1365/02/14']){
     const picked=pipe.transform(value);expect(picked).not.toBeNull();
     expect(jalaliToIso(pickerToJalali(picked))).toBe(jalaliToIso(value));
   }
 });
 it('handles empty, impossible and cleared calendar values',()=>{
   expect(pipe.transform('')).toBeNull();
   expect(pipe.transform('1404/12/30')).toBeNull();
   expect(pickerToJalali(null)).toBe('');
   expect(pickerToJalali('invalid')).toBe('');
 });
});