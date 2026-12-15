import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideApi } from '@techstore/api-client';
import { provideSession } from '@techstore/auth';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    // El mismo sitio sirve la web y la API: sin dirección base, las rutas quedan relativas.
    provideApi(''),
    provideSession(),
  ],
};
