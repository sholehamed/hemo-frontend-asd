import { Injectable, inject } from '@angular/core';
import {HemoPageScope} from '../../core/hemo/hemo-page-scope';
import {QualityService} from '../../core/api/quality.service';
import type {QualityCapabilities} from './quality-model';
import { HemoScopedCapabilities } from '../../core/hemo/hemo-scoped-capabilities';

@Injectable()
export class QualityPageAccess{
 private readonly scope=inject(HemoPageScope);
 private readonly api=inject(QualityService);
 private readonly access=new HemoScopedCapabilities<QualityCapabilities>(this.scope,()=>this.api.capabilities());
 readonly loading=this.access.loading;
 qualityCapabilities(){return this.access.read();}
 qualityCan(key:string){return this.qualityCapabilities()?.permissions?.[key]===true;}
 load():Promise<void>{return this.access.load();}
}
