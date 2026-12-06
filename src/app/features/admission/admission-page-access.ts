import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { AdmissionCapabilities } from '../../core/auth/auth.service';
import { HemoCompanyHttp } from '../../core/api/hemo-company-http';
import { HemoPageScope } from '../../core/hemo/hemo-page-scope';

// Page-local, fail-closed UI permissions. The company Guard and backend
// authorization remain authoritative. No independent login/session store.
import { HemoScopedCapabilities } from '../../core/hemo/hemo-scoped-capabilities';

@Injectable()
export class AdmissionPageAccess {
  private readonly scope=inject(HemoPageScope);
  private readonly transport=inject(HemoCompanyHttp);
  private readonly access=new HemoScopedCapabilities<AdmissionCapabilities>(this.scope,()=>firstValueFrom(this.transport.get<AdmissionCapabilities>('/Identity/PatientAdmission/Capabilities')));
 readonly loading=this.access.loading;
 can(key:keyof AdmissionCapabilities):boolean{return this.access.read()?.[key]===true;}
 load():Promise<void>{return this.access.load();}
}
