import { Routes } from '@angular/router';
import { authGuardGuard } from '../../Shared/AuthGuard/auth-guard.guard';
export const hemoMasterDataRoutes:Routes=[
 {path:'hemo/master-data/physicians',canActivate:[authGuardGuard],loadComponent:()=>import('../../features/master-data/physician-management.component').then(m=>m.PhysicianManagementComponent)},
 {path:'hemo/master-data/care-locations',canActivate:[authGuardGuard],loadComponent:()=>import('../../features/master-data/care-location-management.component').then(m=>m.CareLocationManagementComponent)},
 {path:'hemo/master-data/references',canActivate:[authGuardGuard],loadComponent:()=>import('../../features/master-data/reference-management.component').then(m=>m.ReferenceManagementComponent)}
];
