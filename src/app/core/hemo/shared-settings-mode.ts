import { DestroyRef, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../Shared/Services/AuthService';
import { environment } from '../../../environments/environment';

interface CurrentRole { gkey: number; scopedHemoAdmin: boolean; }

/** Presentation only. Existing server-side grants and target checks remain authoritative. */
export function sharedSettingsWritable(): () => boolean {
  const auth = inject(AuthService);
  const http = inject(HttpClient);
  const destroy = inject(DestroyRef);
  const role = auth.GetUserRole();
  const token = auth.GetAccessToken();
  const writable = signal(false);
  if (role > 0 && token) {
    http.get<CurrentRole[]>(environment.apiUrl.replace(/\/+$/, '') + '/Identity/UserRole/GetCurrentUserRoles')
      .pipe(takeUntilDestroyed(destroy))
      .subscribe({
        next: roles => writable.set(roles.some(r => r.gkey === role && r.scopedHemoAdmin === false)),
        error: () => writable.set(false)
      });
  }
  return () => writable() && auth.GetUserRole() === role && auth.GetAccessToken() === token;
}
