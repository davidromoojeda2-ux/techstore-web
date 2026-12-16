import { HttpErrorResponse } from '@angular/common/http';
import { Problem } from '@techstore/api-client';
import { TimeoutError } from 'rxjs';

/** Lo que una pantalla necesita para explicar un error: si el servidor respondió y con qué código. */
export interface Failure {
  readonly reason: 'unreachable' | 'unexpected';
  /** Código que la persona da al equipo (H1-E25). */
  readonly traceId?: string;
}

/** El `Problem` de la respuesta, o nada si no la escribió el servidor del ERP. */
export function problemOf(error: unknown): Problem | undefined {
  const body: unknown = error instanceof HttpErrorResponse ? error.error : undefined;
  return typeof body === 'object' && body !== null && 'code' in body
    ? (body as Problem)
    : undefined;
}

export function failureOf(error: unknown): Failure {
  const problem = problemOf(error);
  if (problem) {
    return { reason: 'unexpected', traceId: problem.traceId };
  }
  const noAnswer = error instanceof HttpErrorResponse || error instanceof TimeoutError;
  return { reason: noAnswer ? 'unreachable' : 'unexpected' };
}
