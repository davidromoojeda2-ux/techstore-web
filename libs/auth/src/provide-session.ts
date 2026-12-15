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
import { sessionInterceptor } from './session-interceptor';

/**
 * «Atrás» puede mostrar la página tal como estaba, con los datos de quien ya cerró su sesión.
 * Al volver así se oculta, se carga de nuevo y el servidor decide (H1-E13).
 */
function checkAgainOnReturn(): void {
  const document = inject(DOCUMENT);
  const window = document.defaultView;
  const browser = inject(Browser);
  const onShow = (event: PageTransitionEvent) => {
    if (event.persisted) {
      document.body.hidden = true;
      browser.reload();
    }
  };
  window?.addEventListener('pageshow', onShow);
  inject(DestroyRef).onDestroy(() => window?.removeEventListener('pageshow', onShow));
}

/** Conecta la sesión del BFF con las consultas de la aplicación. */
export function provideSession(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideHttpClient(withInterceptors([sessionInterceptor])),
    provideEnvironmentInitializer(checkAgainOnReturn),
  ]);
}
