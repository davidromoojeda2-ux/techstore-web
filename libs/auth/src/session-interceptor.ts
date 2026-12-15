import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, EMPTY, throwError } from 'rxjs';
import { Session } from './session';

/** Atiende en un solo lugar las respuestas sin sesión o sin acceso; el resto sigue a la pantalla. */
export const sessionInterceptor: HttpInterceptorFn = (request, next) => {
  const session = inject(Session);
  return next(request).pipe(
    catchError((error: unknown) => (session.interrupted(error) ? EMPTY : throwError(() => error))),
  );
};
