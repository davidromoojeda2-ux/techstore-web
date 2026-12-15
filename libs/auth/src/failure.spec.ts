import { HttpErrorResponse } from '@angular/common/http';
import { failureOf } from '@techstore/auth';

describe('failureOf', () => {
  it('lleva el código de la solicitud cuando el servidor explica el error (H1-E25)', () => {
    const problem = { code: 'INTERNAL_ERROR', traceId: '4bf92f3577b34da6a3ce929d0e0e4736' };
    const error = new HttpErrorResponse({ status: 500, error: problem });

    expect(failureOf(error)).toEqual({ reason: 'unexpected', traceId: problem.traceId });
  });

  it.each([
    ['sin conexión', new HttpErrorResponse({ status: 0, error: new ProgressEvent('error') })],
    ['el proxy no llega al servidor', new HttpErrorResponse({ status: 500, error: '' })],
    [
      'una página de error de otro programa',
      new HttpErrorResponse({ status: 502, error: '<html>' }),
    ],
    ['un cuerpo vacío', new HttpErrorResponse({ status: 503, error: null })],
  ])('el servidor no responde: %s', (_, error) => {
    expect(failureOf(error)).toEqual({ reason: 'unreachable' });
  });

  it('un error propio de la web no se confunde con el servidor', () => {
    expect(failureOf(new TypeError('x'))).toEqual({ reason: 'unexpected' });
  });
});
