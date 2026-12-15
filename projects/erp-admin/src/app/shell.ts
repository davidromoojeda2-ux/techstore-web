import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import texts from '@techstore/i18n';
import { MenuItem, SideMenu } from '@techstore/ui';

/** Marco de las pantallas con sesión: menú de módulos y contenido. */
@Component({
  selector: 'erp-shell',
  imports: [RouterOutlet, SideMenu],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly texts = texts;
  // Inicio es de todo usuario activo. Los módulos con permiso llegan con los perfiles (Sprint 3).
  protected readonly modules: readonly MenuItem[] = [
    { icon: 'home', label: texts.menu.home, link: '/' },
  ];
}
