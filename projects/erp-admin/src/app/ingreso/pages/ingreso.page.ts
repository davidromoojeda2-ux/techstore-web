import { Component, computed, inject, input, OnInit } from '@angular/core';
import { Session } from '@techstore/auth';
import texts from '@techstore/i18n';
import { ErrorState, Loading } from '@techstore/ui';

const NOTICES = texts.session.notices;

/** Un código que no conocemos se explica como un ingreso sin completar; nunca se muestra. */
function noticeFor(code: string) {
  return Object.hasOwn(NOTICES, code)
    ? NOTICES[code as keyof typeof NOTICES]
    : NOTICES.LOGIN_FAILED;
}

/**
 * Vuelta del ingreso y del cierre de sesión. Sin un error sigue a la página de ingreso; con uno,
 * lo explica y espera a la persona: si volviera sola, un servicio caído la dejaría dando vueltas.
 */
@Component({
  selector: 'erp-ingreso-page',
  imports: [ErrorState, Loading],
  templateUrl: './ingreso.page.html',
  styleUrl: './ingreso.page.scss',
})
export class IngresoPage implements OnInit {
  /** Código que llega en la dirección: `/ingreso?error=LOGIN_UNAVAILABLE` (research R16). */
  readonly error = input<string>();

  protected readonly session = inject(Session);
  protected readonly texts = texts;
  protected readonly notice = computed(() => {
    const code = this.error();
    return code === undefined ? undefined : noticeFor(code);
  });

  ngOnInit(): void {
    if (!this.notice()) {
      this.session.signIn();
    }
  }
}
