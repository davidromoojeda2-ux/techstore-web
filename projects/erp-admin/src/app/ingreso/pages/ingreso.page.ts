import { Component, computed, inject, input, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Session } from '@techstore/auth';
import texts from '@techstore/i18n';
import { AccessPanel, Button } from '@techstore/ui';

const { LOGIN_UNAVAILABLE, LOGIN_FAILED } = texts.session.notices;
const NOTICES = { LOGIN_UNAVAILABLE, LOGIN_FAILED };

/** Un código que no conocemos se explica como un ingreso sin completar; nunca se muestra. */
function noticeFor(code: string) {
  return Object.hasOwn(NOTICES, code)
    ? NOTICES[code as keyof typeof NOTICES]
    : NOTICES.LOGIN_FAILED;
}

/**
 * Vuelta del ingreso y del cierre de sesión. Con un error, lo explica y espera a la persona: si
 * volviera sola, un servicio caído la dejaría dando vueltas. Sin error va a Inicio, que lleva al
 * ingreso solo a quien no tiene sesión: empezar aquí un ingreso cerraría la de quien abre un enlace.
 */
@Component({
  selector: 'erp-ingreso-page',
  imports: [AccessPanel, Button],
  templateUrl: './ingreso.page.html',
})
export class IngresoPage implements OnInit {
  /** Código que llega en la dirección: `/ingreso?error=LOGIN_UNAVAILABLE` (research R16). */
  readonly error = input<string>();

  private readonly router = inject(Router);

  protected readonly session = inject(Session);
  protected readonly texts = texts;
  protected readonly notice = computed(() => {
    const code = this.error();
    return code === undefined ? undefined : noticeFor(code);
  });

  ngOnInit(): void {
    if (!this.notice()) {
      void this.router.navigateByUrl('/', { replaceUrl: true });
    }
  }
}
