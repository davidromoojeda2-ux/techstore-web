import { Routes } from '@angular/router';
import texts from '@techstore/i18n';
import { UsuariosPage } from './pages/usuarios.page';

export const routes: Routes = [{ path: '', title: texts.users.tab, component: UsuariosPage }];
