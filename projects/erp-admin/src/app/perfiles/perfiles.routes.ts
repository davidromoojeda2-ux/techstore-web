import { Routes } from '@angular/router';
import texts from '@techstore/i18n';
import { PerfilPage } from './pages/perfil.page';
import { PerfilesPage } from './pages/perfiles.page';

export const routes: Routes = [
  { path: '', title: texts.profiles.tab, component: PerfilesPage },
  { path: ':profileId', title: texts.profiles.editor.tab, component: PerfilPage },
];
