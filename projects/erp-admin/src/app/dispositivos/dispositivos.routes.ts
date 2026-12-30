import { Routes } from '@angular/router';
import texts from '@techstore/i18n';
import { DispositivosPage } from './pages/dispositivos.page';

export const routes: Routes = [{ path: '', title: texts.devices.tab, component: DispositivosPage }];
