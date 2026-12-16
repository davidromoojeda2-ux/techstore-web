import { inject, Injectable, signal } from '@angular/core';
import { SessionService } from '@techstore/api-client';
import { catchError, EMPTY, finalize } from 'rxjs';
import { Browser } from './browser';
import { Failure, failureOf, problemOf } from './failure';
import { OtherTabs } from './other-tabs';

/** Cierra la sesión anterior y abre la página de ingreso (research R5). */
const SIGN_IN = '/oauth2/start';

/**
 * Sesión del BFF. La web no guarda credenciales ni pregunta sin nadie delante: una consulta
 * periódica alargaría los 30 minutos sin uso (research R6).
 */
@Injectable({ providedIn: 'root' })
export class Session {
  private readonly api = inject(SessionService);
  private readonly browser = inject(Browser);
  private readonly otherTabs = inject(OtherTabs);

  /** La página ya se va: lo que falte por responder no decide otra salida. */
  private leaving = false;
  private readonly exits: Record<string, () => void> = {
    UNAUTHENTICATED: () => this.signIn(),
    SESSION_EXPIRED: () => this.explain('/sesion/vencida'),
    NO_ACCESS: () => this.closeWithoutAccess(),
  };
  private readonly closingState = signal(false);
  private readonly closeFailureState = signal<Failure | undefined>(undefined);

  /** Solo se apaga si el cierre falla: mientras la página se va, los datos no vuelven a verse. */
  readonly closing = this.closingState.asReadonly();
  readonly closeFailure = this.closeFailureState.asReadonly();

  signIn(): void {
    this.otherTabs.leave();
    this.browser.replace(SIGN_IN);
  }

  close(): void {
    if (this.closing()) {
      return;
    }
    this.closingState.set(true);
    this.closeFailureState.set(undefined);
    // Si la sesión ya no existía, `interrupted` atiende la respuesta y aquí no llega nada
    this.api.logoutWeb().subscribe({
      next: ({ endSessionUrl }) => {
        this.leaving = true;
        this.otherTabs.leave();
        this.browser.go(endSessionUrl);
      },
      error: (error: unknown) => {
        this.closingState.set(false);
        this.closeFailureState.set(failureOf(error));
      },
    });
  }

  /**
   * Quita el aviso de un cierre fallido. La sesión pudo cerrarse aunque la respuesta se perdiera:
   * la pantalla debe pedir sus datos otra vez, sin mostrar los que tenía.
   */
  keepOpen(): void {
    this.closeFailureState.set(undefined);
  }

  /**
   * Si el error dice que no hay sesión o acceso, saca a la persona de la pantalla y lo atiende aquí.
   * Sale con una carga completa: no queda nada de lo anterior en la página.
   */
  interrupted(error: unknown): boolean {
    const code = problemOf(error)?.code;
    if (!code || (!this.leaving && !(code in this.exits))) {
      return false;
    }
    if (!this.leaving) {
      this.leaving = true;
      this.exits[code]();
    }
    return true;
  }

  /**
   * Cierra la sesión antes de explicarlo. Si quedara abierta y activaran la cuenta, quien use
   * después este equipo entraría como esa persona sin escribir su contraseña.
   */
  private closeWithoutAccess(): void {
    this.api
      .logoutWeb()
      .pipe(
        catchError(() => EMPTY),
        finalize(() => this.explain('/sesion/sin-acceso')),
      )
      .subscribe();
  }

  private explain(page: string): void {
    this.otherTabs.leave();
    this.browser.replace(page);
  }
}
