import { Injectable, inject } from '@angular/core';
import { HemoPageScope } from '../../core/hemo/hemo-page-scope';
import { HemovigilanceService } from '../../core/api/hemovigilance.service';
import type { HvCapability,HvCapabilities } from './hv-model';

import { HemoScopedCapabilities } from '../../core/hemo/hemo-scoped-capabilities';

@Injectable()
export class HvPageAccess{
 private readonly scope=inject(HemoPageScope);
 private readonly api=inject(HemovigilanceService);
 private readonly access=new HemoScopedCapabilities<HvCapabilities>(this.scope,()=>this.api.capabilities());
 readonly loading=this.access.loading;
 hvCapabilities(){return this.access.read();}
 hvCan(key:HvCapability){return this.hvCapabilities()?.[key]===true;}
 load():Promise<void>{return this.access.load();}
}
