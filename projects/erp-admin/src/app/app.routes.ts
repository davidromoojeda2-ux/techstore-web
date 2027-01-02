import { Routes } from '@angular/router';
import texts from '@techstore/i18n';
import { ERP_MODULES, moduleRoutes } from './modules';
import { Shell } from './shell';

export const routes: Routes = [
  {
    path: 'ingreso',
    title: texts.session.tab,
    loadComponent: () => import('./ingreso/pages/ingreso.page').then((m) => m.IngresoPage),
  },
  {
    path: 'sesion/vencida',
    title: texts.session.tabs.expired,
    loadComponent: () =>
      import('./sesion/pages/sesion-vencida.page').then((m) => m.SesionVencidaPage),
  },
  {
    path: 'sesion/sin-acceso',
    title: texts.session.tabs.noAccess,
    loadComponent: () => import('./sesion/pages/sin-acceso.page').then((m) => m.SinAccesoPage),
  },
  {
    path: '',
    component: Shell,
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: texts.home.tab,
        loadComponent: () => import('./inicio/pages/inicio.page').then((m) => m.InicioPage),
      },
      // De toda persona con cuenta: no es un módulo ni depende de sus permisos (CU-08-E34)
      {
        path: 'mi-cuenta',
        loadChildren: () => import('./mi-cuenta/mi-cuenta.routes').then((m) => m.routes),
      },
      ...moduleRoutes(ERP_MODULES),
    ],
  },
  // Cualquier otra dirección pasa por Inicio, que pide la sesión (H1-E1)
  { path: '**', redirectTo: '' },
];
