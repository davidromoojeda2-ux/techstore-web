import { Component, inject } from '@angular/core';
import { Session } from '@techstore/auth';
import texts from '@techstore/i18n';
import { AccessPanel, Button, TimeRuler } from '@techstore/ui';

/** La sesión se cerró por 30 minutos sin uso (H1-E16). No entra sola: espera a la persona. */
@Component({
  selector: 'erp-sesion-vencida-page',
  imports: [AccessPanel, Button, TimeRuler],
  templateUrl: './sesion-vencida.page.html',
})
export class SesionVencidaPage {
  protected readonly session = inject(Session);
  protected readonly texts = texts;
  protected readonly notice = texts.session.notices.SESSION_EXPIRED;
}
