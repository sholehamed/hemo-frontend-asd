import { Injectable, inject } from '@angular/core';
import { HemoPageScope } from '../../core/hemo/hemo-page-scope';
import { BloodBankService } from '../../core/api/blood-bank.service';
import type { BankCapabilities } from './bank-model';

import { HemoScopedCapabilities } from '../../core/hemo/hemo-scoped-capabilities';

@Injectable()
export class BankPageAccess {
 private readonly scope=inject(HemoPageScope);
 private readonly api=inject(BloodBankService);
 private readonly access=new HemoScopedCapabilities<BankCapabilities>(this.scope,()=>this.api.capabilities());
 readonly loading=this.access.loading;
 bankCapabilities():BankCapabilities|null{return this.access.read();}
 bankCan(key:keyof BankCapabilities):boolean{return this.bankCapabilities()?.[key]===true;}
 load():Promise<void>{return this.access.load();}
}
