import { Routes } from '@angular/router';
import { Shell } from './shell';

export const routes: Routes = [
  {
    path: 'ingreso',
    loadComponent: () => import('./ingreso/pages/ingreso.page').then((m) => m.IngresoPage),
  },
  {
    path: '',
    component: Shell,
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./inicio/pages/inicio.page').then((m) => m.InicioPage),
      },
    ],
  },
  // Cualquier otra dirección pasa por Inicio, que pide la sesión (H1-E1)
  { path: '**', redirectTo: '' },
];
