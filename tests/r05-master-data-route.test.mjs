import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('R05 physician route is independently guarded and lazily loaded without changing R02',()=>{
 assert.match(read('src/app/core/hemo/hemo-master-data.routes.ts'),/path:'hemo\/master-data\/physicians',canActivate:\[authGuardGuard\],loadComponent:/);
 assert.ok(read('src/app.routes.ts').includes('...hemoMasterDataRoutes'));
 assert.equal(JSON.parse(read('docs/delivery/r02-active-route-contract.json')).paths.length,62);
});

test('R05 care catalog route is separately guarded and lazily loaded',()=>{
 assert.match(read('src/app/core/hemo/hemo-master-data.routes.ts'),/path:'hemo\/master-data\/care-locations',canActivate:\[authGuardGuard\],loadComponent:/);
});

test('R05 reference catalog route is separately guarded and lazily loaded',()=>{
 assert.match(read('src/app/core/hemo/hemo-master-data.routes.ts'),/path:'hemo\/master-data\/references',canActivate:\[authGuardGuard\],loadComponent:/);
});
