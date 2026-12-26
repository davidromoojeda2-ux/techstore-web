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

/**
 * La ruta existe solo si la instalación contrató el módulo. Si no, el enrutador la trata como cualquier
 * dirección que no existe (specs/008, FR-011).
 */
export const moduleGuard =
  (moduleCode: string): CanMatchFn =>
  async () => {
    const access = inject(Access);
    // Si acaba de fallar no repite: la pantalla ya se descartó por no saber los permisos, y conocerlos
    // aquí dejaría «Sin acceso» a quien sí los tiene. El marco pregunta otra vez y revisa la dirección.
    if (!access.failure()) {
      await access.ready();
    }
    return access.has(moduleCode);
  };
