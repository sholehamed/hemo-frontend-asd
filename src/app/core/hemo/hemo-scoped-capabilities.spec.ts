import { HemoScopedCapabilities } from './hemo-scoped-capabilities';

function deferred<T>() {
  let resolve!: (value:T)=>void;
  let reject!: (reason:unknown)=>void;
  const promise=new Promise<T>((res,rej)=>{resolve=res;reject=rej;});
  return {promise,resolve,reject};
}
type Cap={list:boolean};

describe('HemoScopedCapabilities',()=>{
  it('clears permissions while refreshing and fails closed on failure or missing data',async()=>{
    const first=deferred<Cap>(),second=deferred<Cap>(),third=deferred<Cap|null>();
    const fetch=jasmine.createSpy('fetch').and.returnValues(first.promise,second.promise,third.promise);
    const access=new HemoScopedCapabilities<Cap>({isCurrent:()=>true},fetch);
    expect(access.read()).toBeNull();
    const a=access.load();
    expect(access.loading()).toBeTrue();
    first.resolve({list:true});await a;
    expect(access.read()).toEqual({list:true});
    expect(access.loading()).toBeFalse();
    const b=access.load();
    expect(access.read()).toBeNull();
    expect(access.loading()).toBeTrue();
    second.reject(new Error('Fixture failure'));await b;
    expect(access.read()).toBeNull();
    expect(access.loading()).toBeFalse();
    const c=access.load();third.resolve(null);await c;
    expect(access.read()).toBeNull();
    expect(access.loading()).toBeFalse();
  });
  it('rejects late successful results and does not finish a newer load early',async()=>{
    const first=deferred<Cap>(),second=deferred<Cap>();
    const fetch=jasmine.createSpy('fetch').and.returnValues(first.promise,second.promise);
    const access=new HemoScopedCapabilities<Cap>({isCurrent:()=>true},fetch);
    const a=access.load(),b=access.load();
    first.resolve({list:true});await a;
    expect(access.read()).toBeNull();
    expect(access.loading()).toBeTrue();
    second.resolve({list:false});await b;
    expect(access.read()).toEqual({list:false});
    expect(access.loading()).toBeFalse();
  });
  it('cannot overwrite newer grants with a stale rejection or success',async()=>{
    const first=deferred<Cap>(),second=deferred<Cap>(),third=deferred<Cap>();
    const fetch=jasmine.createSpy('fetch').and.returnValues(first.promise,second.promise,third.promise);
    const access=new HemoScopedCapabilities<Cap>({isCurrent:()=>true},fetch);
    const a=access.load(),b=access.load(),c=access.load();
    third.resolve({list:false});await c;
    first.reject(new Error('Fixture stale error'));await a;
    second.resolve({list:true});await b;
    expect(access.read()).toEqual({list:false});
    expect(access.loading()).toBeFalse();
  });
  it('denies access after role invalidation and never starts another request',async()=>{
    let current=true;
    const first=deferred<Cap>(),second=deferred<Cap>();
    const fetch=jasmine.createSpy('fetch').and.returnValues(first.promise,second.promise);
    const access=new HemoScopedCapabilities<Cap>({isCurrent:()=>current},fetch);
    const a=access.load();first.resolve({list:true});await a;
    expect(access.read()).toEqual({list:true});
    const b=access.load();current=false;
    second.resolve({list:true});await b;
    expect(access.read()).toBeNull();
    await access.load();
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it('keeps state independent for each page instance',async()=>{
    const scope={isCurrent:()=>true};
    const a=new HemoScopedCapabilities<Cap>(scope,async()=>({list:true}));
    const b=new HemoScopedCapabilities<Cap>(scope,async()=>({list:false}));
    await a.load();await b.load();
    expect(a.read()).toEqual({list:true});
    expect(b.read()).toEqual({list:false});
  });
});
