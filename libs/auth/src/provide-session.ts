import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  DestroyRef,
  DOCUMENT,
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
} from '@angular/core';
import { Browser } from './browser';
import { OtherTabs } from './other-tabs';
import { sessionInterceptor } from './session-interceptor';

/**
 * Una página ya abierta puede mostrar los datos de quien cerró su sesión: al volver con «Atrás»,
 * que la enseña tal como estaba, o en otra pestaña. Se oculta, se carga de nuevo y el servidor
 * decide (H1-E13). Una pestaña que nadie mira espera a que la abran.
 */
function checkAgainWhenStale(): void {
  const document = inject(DOCUMENT);
  const window = document.defaultView;
  const browser = inject(Browser);
  let stale = false;

  const checkIfSeen = () => {
    if (stale && document.visibilityState === 'visible') {
      browser.reload();
    }
  };
  const leaveStale = () => {
    stale = true;
    document.body.hidden = true;
    checkIfSeen();
  };
  const onShow = (event: PageTransitionEvent) => {
    if (event.persisted) {
      leaveStale();
    }
  };

  // La copia que el navegador guarda para «Atrás» queda sin datos a la vista
  const onHide = (event: PageTransitionEvent) => {
    if (event.persisted) {
      document.body.hidden = true;
    }
  };

  inject(OtherTabs).onLeft(leaveStale);
  window?.addEventListener('pagehide', onHide);
  window?.addEventListener('pageshow', onShow);
  document.addEventListener('visibilitychange', checkIfSeen);
  inject(DestroyRef).onDestroy(() => {
    window?.removeEventListener('pagehide', onHide);
    window?.removeEventListener('pageshow', onShow);
    document.removeEventListener('visibilitychange', checkIfSeen);
  });
}

/** Conecta la sesión del BFF con las consultas de la aplicación. */
export function provideSession(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideHttpClient(withInterceptors([sessionInterceptor])),
    provideEnvironmentInitializer(checkAgainWhenStale),
  ]);
}
