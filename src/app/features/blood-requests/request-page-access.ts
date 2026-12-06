import { Injectable, inject } from '@angular/core';
import { HemoPageScope } from '../../core/hemo/hemo-page-scope';
import { BloodRequestsService } from '../../core/api/blood-requests.service';
import type { RequestCapabilities } from './blood-request-model';

import { HemoScopedCapabilities } from '../../core/hemo/hemo-scoped-capabilities';

@Injectable()
export class RequestPageAccess {
 private readonly scope=inject(HemoPageScope);
 private readonly api=inject(BloodRequestsService);
 private readonly access=new HemoScopedCapabilities<RequestCapabilities>(this.scope,()=>this.api.capabilities());
 readonly loading=this.access.loading;
 requestCan(key:keyof RequestCapabilities):boolean{return this.access.read()?.[key]===true;}
 load():Promise<void>{return this.access.load();}
}
