import { HttpErrorResponse } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { MeService, provideApi } from '@techstore/api-client';
import { Browser, provideSession, Session } from '@techstore/auth';

const problem = (code: string) => ({ code, traceId: '4bf92f3577b34da6a3ce929d0e0e4736' });

describe('sesión de la web', () => {
  const browser = { go: vi.fn(), replace: vi.fn(), reload: vi.fn() };
  const router = { navigate: vi.fn() };
  let http: HttpTestingController;
  let session: Session;

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideSession(),
        provideHttpClientTesting(),
        provideApi(''),
        { provide: Browser, useValue: browser },
        { provide: Router, useValue: router },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    session = TestBed.inject(Session);
  });

  afterEach(() => http.verify());

  function askProfile() {
    const seen = { data: vi.fn(), error: vi.fn() };
    TestBed.inject(MeService).getMyProfile().subscribe({ next: seen.data, error: seen.error });
    return { ...seen, request: http.expectOne('/api/me') };
  }

  it('H1-E1 sin sesión lleva al ingreso y no muestra un error', () => {
    const { request, data, error } = askProfile();
    request.flush(problem('UNAUTHENTICATED'), { status: 401, statusText: 'Unauthorized' });

    expect(browser.replace).toHaveBeenCalledExactlyOnceWith('/oauth2/start');
    expect(router.navigate).not.toHaveBeenCalled();
    expect(data).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });

  it.each([
    ['SESSION_EXPIRED', 401],
    ['NO_ACCESS', 403],
  ])('%s lo explica en /ingreso, sin dejar atrás la pantalla anterior', (code, status) => {
    const { request, error } = askProfile();
    request.flush(problem(code), { status, statusText: 'Error' });

    expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/ingreso'], {
      queryParams: { error: code },
      replaceUrl: true,
    });
    expect(browser.replace).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });

  it('cualquier otro error llega a la pantalla que hizo la consulta', () => {
    const { request, error } = askProfile();
    request.flush(problem('INTERNAL_ERROR'), { status: 500, statusText: 'Error' });

    expect(error).toHaveBeenCalledExactlyOnceWith(expect.any(HttpErrorResponse));
    expect(browser.replace).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('H1-E13 cierra en el servidor, con el token CSRF, y sigue a la dirección que él indica', () => {
    document.cookie = 'XSRF-TOKEN=abc';
    session.close();
    expect(session.closing()).toBe(true);

    const request = http.expectOne({ method: 'POST', url: '/api/logout' });
    expect(request.request.headers.get('X-XSRF-TOKEN')).toBe('abc');
    request.flush({ endSessionUrl: 'http://localhost:18080/logout' });

    expect(browser.go).toHaveBeenCalledExactlyOnceWith('http://localhost:18080/logout');
    // Sigue en «cerrando»: la página que el navegador guarda para «Atrás» no tiene datos
    expect(session.closing()).toBe(true);
  });

  it('dos toques en «Cerrar sesión» envían una sola solicitud', () => {
    session.close();
    session.close();
    http.expectOne('/api/logout').flush({ endSessionUrl: '/x' });
  });

  it('si no se pudo cerrar, lo dice con su código y permite repetir', () => {
    session.close();
    http
      .expectOne('/api/logout')
      .flush(problem('CSRF_INVALID'), { status: 403, statusText: 'Forbidden' });

    expect(session.closing()).toBe(false);
    expect(session.closeFailure()).toEqual({
      reason: 'unexpected',
      traceId: problem('').traceId,
    });
    expect(browser.go).not.toHaveBeenCalled();

    session.close();
    expect(session.closeFailure()).toBeUndefined();
    http.expectOne('/api/logout').flush({ endSessionUrl: '/x' });
  });

  it('cerrar una sesión que ya venció lleva al aviso, sin quedar en «cerrando»', () => {
    session.close();
    http
      .expectOne('/api/logout')
      .flush(problem('SESSION_EXPIRED'), { status: 401, statusText: 'Unauthorized' });

    expect(router.navigate).toHaveBeenCalledOnce();
    expect(session.closing()).toBe(false);
    expect(session.closeFailure()).toBeUndefined();
  });

  it('H1-E13 al regresar con «Atrás» a una página guardada la vuelve a comprobar', () => {
    const show = (persisted: boolean) =>
      window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted }));

    show(false);
    expect(browser.reload).not.toHaveBeenCalled();
    expect(document.body.hidden).toBe(false);

    show(true);
    expect(document.body.hidden).toBe(true);
    expect(browser.reload).toHaveBeenCalledOnce();
    document.body.hidden = false;
  });
});
