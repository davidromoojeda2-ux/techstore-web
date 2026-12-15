import { inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { SessionService } from '@techstore/api-client';
import { defaultIfEmpty } from 'rxjs';
import { Browser } from './browser';
import { Failure, failureOf, problemOf } from './failure';

/** Cierra la sesión anterior y abre la página de ingreso (research R5). */
const SIGN_IN = '/oauth2/start';

/**
 * Sesión del BFF. La web no guarda credenciales ni pregunta en segundo plano: una consulta
 * periódica alargaría los 30 minutos sin uso (research R6).
 */
@Injectable({ providedIn: 'root' })
export class Session {
  private readonly api = inject(SessionService);
  private readonly browser = inject(Browser);
  private readonly router = inject(Router);

  private readonly closingState = signal(false);
  private readonly closeFailureState = signal<Failure | undefined>(undefined);

  /** Sigue encendido al salir: así la página que el navegador guarda no tiene datos. */
  readonly closing = this.closingState.asReadonly();
  readonly closeFailure = this.closeFailureState.asReadonly();

  signIn(): void {
    this.browser.replace(SIGN_IN);
  }

  close(): void {
    if (this.closing()) {
      return;
    }
    this.closingState.set(true);
    this.closeFailureState.set(undefined);
    this.api
      .logoutWeb()
      .pipe(defaultIfEmpty(undefined))
      .subscribe({
        next: (closed) => {
          if (closed) {
            this.browser.go(closed.endSessionUrl);
          } else {
            // La sesión ya no existía y `interrupted` llevó a la persona al ingreso
            this.closingState.set(false);
          }
        },
        error: (error: unknown) => {
          this.closingState.set(false);
          this.closeFailureState.set(failureOf(error));
        },
      });
  }

  /** Si el error dice que no hay sesión o acceso, saca a la persona de la pantalla y lo atiende aquí. */
  interrupted(error: unknown): boolean {
    const code = problemOf(error)?.code;
    switch (code) {
      case 'UNAUTHENTICATED':
        this.signIn();
        return true;
      case 'SESSION_EXPIRED':
      case 'NO_ACCESS':
        void this.router.navigate(['/ingreso'], { queryParams: { error: code }, replaceUrl: true });
        return true;
      default:
        return false;
    }
  }
}
