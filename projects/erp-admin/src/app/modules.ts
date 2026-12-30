import { InjectionToken } from '@angular/core';
import { Route, Routes } from '@angular/router';
import { deniedGuard, moduleGuard, permissionGuard } from '@techstore/auth';
import texts from '@techstore/i18n';
import { IconName } from '@techstore/ui';
import { SinPermisoPage } from './sin-acceso/pages/sin-permiso.page';

/** Dónde vive en la web un módulo del servidor. Su nombre y su orden los da el servidor. */
export interface ErpModule {
  /** El del catálogo de permisos del servidor. */
  readonly code: string;
  readonly path: string;
  /** Permisos que abren su dirección: basta uno, como en el servidor (research R4). */
  readonly view: readonly string[];
  /** Falta mientras la pantalla no esté construida: el módulo no sale en el menú. */
  readonly screen?: { readonly icon: IconName; readonly load: () => Promise<Routes> };
}

export const ERP_MODULES: readonly ErpModule[] = [
  {
    code: 'users',
    path: 'usuarios',
    view: ['user:view', 'profile:assign'],
    screen: {
      icon: 'person',
      load: () => import('./usuarios/usuarios.routes').then((m) => m.routes),
    },
  },
  {
    code: 'profiles',
    path: 'perfiles',
    view: ['profile:view'],
    screen: {
      icon: 'key',
      load: () => import('./perfiles/perfiles.routes').then((m) => m.routes),
    },
  },
  {
    code: 'devices',
    path: 'dispositivos',
    view: ['device:view'],
    screen: {
      icon: 'devices',
      load: () => import('./dispositivos/dispositivos.routes').then((m) => m.routes),
    },
  },
];

export const MODULES = new InjectionToken<readonly ErpModule[]>('MODULES', {
  factory: () => ERP_MODULES,
});

/**
 * La pantalla para quien puede verla y, en la misma dirección, «Sin acceso» para los demás. Esa
 * página va incluida: si hubiera que descargarla y fallara, los datos retirados seguirían a la vista.
 *
 * Si la tienda no contrató el módulo, o la persona puede verlo y ninguna pantalla responde a esa
 * dirección, no queda ninguna de las dos y termina en Inicio (specs/008, FR-011).
 */
export function moduleRoutes(modules: readonly ErpModule[]): Routes {
  return modules.flatMap(({ code, path, view, screen }): Route[] => [
    ...(screen
      ? [
          {
            path,
            canMatch: [permissionGuard(...view), moduleGuard(code)],
            loadChildren: screen.load,
          },
        ]
      : []),
    {
      path,
      canMatch: [moduleGuard(code), deniedGuard(...view)],
      children: [
        {
          path: '**',
          title: texts.denied.tab,
          component: SinPermisoPage,
        },
      ],
    },
  ]);
}
