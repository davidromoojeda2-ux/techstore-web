import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import texts from '@techstore/i18n';
import { Button, EmptyState } from '@techstore/ui';

/** Escribió la dirección de un módulo que sus perfiles no abren (CU-19-E3). */
@Component({
  selector: 'erp-sin-permiso-page',
  imports: [Button, EmptyState, RouterLink],
  templateUrl: './sin-permiso.page.html',
  styleUrl: './sin-permiso.page.scss',
})
export class SinPermisoPage {
  protected readonly texts = texts.denied;
}
