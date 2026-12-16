import { Component, inject } from '@angular/core';
import { Session } from '@techstore/auth';
import texts from '@techstore/i18n';
import { AccessPanel, Button } from '@techstore/ui';

/** Ingresó bien, pero su cuenta está desactivada o no existe en el ERP (H1-E20). */
@Component({
  selector: 'erp-sin-acceso-page',
  imports: [AccessPanel, Button],
  templateUrl: './sin-acceso.page.html',
})
export class SinAccesoPage {
  protected readonly session = inject(Session);
  protected readonly texts = texts;
  protected readonly notice = texts.session.notices.NO_ACCESS;
}
