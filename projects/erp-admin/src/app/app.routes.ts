import { Routes } from '@angular/router';
import texts from '@techstore/i18n';
import { Shell } from './shell';

export const routes: Routes = [
  {
    path: 'ingreso',
    title: texts.session.tab,
    loadComponent: () => import('./ingreso/pages/ingreso.page').then((m) => m.IngresoPage),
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
    ],
  },
  // Cualquier otra dirección pasa por Inicio, que pide la sesión (H1-E1)
  { path: '**', redirectTo: '' },
];
