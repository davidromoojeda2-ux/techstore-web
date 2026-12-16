import { inject } from '@angular/core';
import { CanMatchFn } from '@angular/router';
import { Access } from './access';

/**
 * La ruta existe solo para quien tiene el permiso en alguna sucursal. Sin él, o si no se pudo
 * saber, el enrutador sigue con la siguiente ruta de la misma dirección: «Sin acceso» (RF-SEC-16).
 */
export const permissionGuard =
  (permission: string): CanMatchFn =>
  async () => {
    const access = inject(Access);
    await access.ready();
    return access.can(permission);
  };
