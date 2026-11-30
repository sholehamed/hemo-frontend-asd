import { Routes } from '@angular/router';
import { authGuardGuard } from '../../Shared/AuthGuard/auth-guard.guard';
export const hemoMasterDataRoutes:Routes=[
 {path:'hemo/master-data/physicians',canActivate:[authGuardGuard],loadComponent:()=>import('../../features/master-data/physician-management.component').then(m=>m.PhysicianManagementComponent)}
];
