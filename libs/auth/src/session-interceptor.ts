import { HttpInterceptorFn } from '@angular/common/http';
import { inject, Injector } from '@angular/core';
import { catchError, EMPTY, throwError } from 'rxjs';
import { Access } from './access';
import { problemOf } from './failure';
import { Session } from './session';

/**
 * Atiende en un solo lugar las respuestas sin sesión o sin acceso; el resto sigue a la pantalla.
 * Si faltó un permiso, además actualiza los accesos: quizá se lo acaban de quitar (research R17).
 */
export const sessionInterceptor: HttpInterceptorFn = (request, next) => {
  const session = inject(Session);
  const injector = inject(Injector);
  return next(request).pipe(
    catchError((error: unknown) => {
      if (session.interrupted(error)) {
        return EMPTY;
      }
      if (problemOf(error)?.code === 'FORBIDDEN') {
        void injector.get(Access).refresh();
      }
      return throwError(() => error);
    }),
  );
};
