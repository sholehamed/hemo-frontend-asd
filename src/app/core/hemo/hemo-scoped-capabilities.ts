import { signal } from '@angular/core';
import type { HemoPageScope } from './hemo-page-scope';

// Page-local state only. The caller retains its endpoint, capability shape and
// strict permission checks; backend authorization remains authoritative.
export class HemoScopedCapabilities<T> {
  private readonly caps=signal<T|null>(null);
  readonly loading=signal(false);
  private generation=0;

  constructor(
    private readonly scope: Pick<HemoPageScope,'isCurrent'>,
    private readonly fetchCapabilities: ()=>Promise<T|null|undefined>
  ) {}

  read():T|null {
    return this.scope.isCurrent()?this.caps():null;
  }

  async load():Promise<void> {
    if(!this.scope.isCurrent())return;
    const generation=++this.generation;
    this.caps.set(null);
    this.loading.set(true);
    const current=()=>this.scope.isCurrent()&&generation===this.generation;
    try {
      const caps=await this.fetchCapabilities();
      if(current())this.caps.set(caps??null);
    } catch {
      // Fail closed; do not retain permissions from a previous successful load.
    } finally {
      if(current())this.loading.set(false);
    }
  }
}
