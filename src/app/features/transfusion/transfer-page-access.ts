import { Injectable, inject } from '@angular/core';
import { HemoPageScope } from '../../core/hemo/hemo-page-scope';
import { TransfusionService } from '../../core/api/transfusion.service';
import type { CapabilityKey,TransferCapabilities } from './transfer-model';

import { HemoScopedCapabilities } from '../../core/hemo/hemo-scoped-capabilities';

@Injectable()
export class TransferPageAccess{
 private readonly scope=inject(HemoPageScope);
 private readonly api=inject(TransfusionService);
 private readonly access=new HemoScopedCapabilities<TransferCapabilities>(this.scope,()=>this.api.capabilities());
 readonly loading=this.access.loading;
 transferCapabilities(){return this.access.read();}
 transferCan(key:CapabilityKey){return this.transferCapabilities()?.[key]===true;}
 load():Promise<void>{return this.access.load();}
}
