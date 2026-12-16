import { InjectionToken } from '@angular/core';
import { Route, Routes } from '@angular/router';
import { permissionGuard } from '@techstore/auth';
import texts from '@techstore/i18n';
import { IconName } from '@techstore/ui';

/** Dónde vive en la web un módulo del servidor. Su nombre y su orden los da el servidor. */
export interface ErpModule {
  /** El del catálogo de permisos del servidor. */
  readonly code: string;
  readonly path: string;
  /** Permiso que abre su dirección. */
  readonly view: string;
  /** Falta mientras la pantalla no esté construida: el módulo no sale en el menú. */
  readonly screen?: { readonly icon: IconName; readonly load: () => Promise<Routes> };
}

export const ERP_MODULES: readonly ErpModule[] = [
  { code: 'users', path: 'usuarios', view: 'user:view' },
  { code: 'profiles', path: 'perfiles', view: 'profile:view' },
];

export const MODULES = new InjectionToken<readonly ErpModule[]>('MODULES', {
  factory: () => ERP_MODULES,
});

/** La pantalla para quien puede verla y, en la misma dirección, «Sin acceso» para los demás. */
export function moduleRoutes(modules: readonly ErpModule[]): Routes {
  return modules.flatMap(({ path, view, screen }): Route[] => [
    ...(screen ? [{ path, canMatch: [permissionGuard(view)], loadChildren: screen.load }] : []),
    {
      path,
      children: [
        {
          path: '**',
          title: texts.denied.tab,
          loadComponent: () =>
            import('./sin-acceso/pages/sin-permiso.page').then((m) => m.SinPermisoPage),
        },
      ],
    },
  ]);
}
