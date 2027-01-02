import { Routes } from '@angular/router';
import texts from '@techstore/i18n';
import { ListoPage } from './pages/listo.page';
import { MiCuentaPage } from './pages/mi-cuenta.page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', title: texts.account.tab, component: MiCuentaPage },
  // Adonde el servidor devuelve a la persona desde la página de ingreso (research R17)
  { path: 'listo', title: texts.account.tab, component: ListoPage },
];
