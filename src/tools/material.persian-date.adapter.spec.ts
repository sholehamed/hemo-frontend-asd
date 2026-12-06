import { MaterialPersianDateAdapter } from './material.persian-date.adapter';
import { pickerToJalali } from '../app/shared/hemo-picker-date';
import { jalaliToIso } from '../app/shared/jalali-date';

describe('Shared Persian date adapter calendar days',()=>{
  const adapter=new MaterialPersianDateAdapter();
  it('uses Persian month lengths and preserves the last selectable day',()=>{
    for(const [year,month,last] of [[1405,0,31],[1405,5,31],[1405,6,30],[1405,10,30],[1403,11,30],[1404,11,29]]){
      const first=adapter.createDate(year,month,1);
      expect(adapter.getNumDaysInMonth(first)).withContext(year+'/'+(month+1)).toBe(last);
      const end=adapter.createDate(year,month,last);
      expect(adapter.getDate(end)).toBe(last);
      expect(adapter.getMonth(end)).toBe(month);
      expect(jalaliToIso(pickerToJalali(end))).toBe(jalaliToIso(year+'/'+(month+1)+'/'+last));
      expect(()=>adapter.createDate(year,month,last+1)).toThrow();
    }
  });
  it('parses local calendar days without shifting UTC midnight and rejects impossible dates',()=>{
    const parsed=adapter.parse('۱۴۰۵/۰۱/۳۱','jYYYY/jMM/jDD');
    expect(parsed).not.toBeNull();
    expect(parsed!.isUTC()).toBeFalse();
    expect(adapter.getYear(parsed!)).toBe(1405);
    expect(adapter.getMonth(parsed!)).toBe(0);
    expect(adapter.getDate(parsed!)).toBe(31);
    expect(adapter.parse('1404/12/30','jYYYY/jMM/jDD')).toBeNull();
    expect(adapter.parse('1405/07/31','jYYYY/jMM/jDD')).toBeNull();
    const next=adapter.addCalendarDays(adapter.createDate(1404,11,29),1);
    expect([adapter.getYear(next),adapter.getMonth(next),adapter.getDate(next)]).toEqual([1405,0,1]);
  });
});
