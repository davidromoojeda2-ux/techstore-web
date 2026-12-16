import { inject } from '@angular/core';
import { CanMatchFn } from '@angular/router';
import { Access } from './access';

/**
 * La ruta existe solo para quien tiene alguno de esos permisos en alguna sucursal. Sin ellos, o si no se pudo
 * saber, el enrutador sigue con la siguiente ruta de la misma dirección: «Sin acceso» (RF-SEC-16).
 */
export const permissionGuard =
  (...permissions: readonly string[]): CanMatchFn =>
  async () => {
    const access = inject(Access);
    await access.ready();
    return permissions.some((permission) => access.can(permission));
  };
