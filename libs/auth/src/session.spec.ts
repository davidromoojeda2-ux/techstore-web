import { HttpErrorResponse } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MeService, provideApi } from '@techstore/api-client';
import { Browser, provideSession, Session } from '@techstore/auth';

const problem = (code: string) => ({ code, traceId: '4bf92f3577b34da6a3ce929d0e0e4736' });

describe('sesión de la web', () => {
  const browser = { go: vi.fn(), replace: vi.fn(), reload: vi.fn() };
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
    expect(data).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });

  it('varias consultas rechazadas a la vez abren el ingreso una sola vez', () => {
    const first = askProfile();
    const second = askProfile();
    const rejected = { status: 401, statusText: 'Unauthorized' };
    first.request.flush(problem('SESSION_EXPIRED'), rejected);
    second.request.flush(problem('UNAUTHENTICATED'), rejected);

    expect(browser.replace).toHaveBeenCalledExactlyOnceWith('/sesion/vencida');
    expect(second.error).not.toHaveBeenCalled();
  });

  it('H1-E16 la sesión vencida se explica con una carga completa', () => {
    const { request, error } = askProfile();
    request.flush(problem('SESSION_EXPIRED'), { status: 401, statusText: 'Unauthorized' });

    expect(browser.replace).toHaveBeenCalledExactlyOnceWith('/sesion/vencida');
    expect(error).not.toHaveBeenCalled();
  });

  it.each([
    ['la cierra', 200, { endSessionUrl: '/x' }],
    ['ya no existe', 401, problem('UNAUTHENTICATED')],
    ['no se puede cerrar', 500, ''],
  ])(
    'H1-E20 sin acceso cierra la sesión antes de explicarlo: el servidor %s',
    (_, status, body) => {
      const { request, error } = askProfile();
      const other = askProfile();
      request.flush(problem('NO_ACCESS'), { status: 403, statusText: 'Forbidden' });
      other.request.flush(problem('NO_ACCESS'), { status: 403, statusText: 'Forbidden' });
      expect(browser.replace).not.toHaveBeenCalled();

      http.expectOne('/api/logout').flush(body, { status, statusText: 'Respuesta' });
      expect(browser.replace).toHaveBeenCalledExactlyOnceWith('/sesion/sin-acceso');
      expect(error).not.toHaveBeenCalled();
    },
  );

  it('cualquier otro error llega a la pantalla que hizo la consulta', () => {
    const { request, error } = askProfile();
    request.flush(problem('INTERNAL_ERROR'), { status: 500, statusText: 'Error' });

    expect(error).toHaveBeenCalledExactlyOnceWith(expect.any(HttpErrorResponse));
    expect(browser.replace).not.toHaveBeenCalled();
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

  it('H1-E13 una consulta rechazada después del cierre no cambia la salida', () => {
    const { request, error } = askProfile();
    session.close();
    http.expectOne('/api/logout').flush({ endSessionUrl: 'http://localhost:18080/logout' });
    request.flush(problem('SESSION_EXPIRED'), { status: 401, statusText: 'Unauthorized' });

    expect(browser.go).toHaveBeenCalledExactlyOnceWith('http://localhost:18080/logout');
    expect(browser.replace).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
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

  it.each([
    ['SESSION_EXPIRED', '/sesion/vencida'],
    ['UNAUTHENTICATED', '/oauth2/start'],
  ])('H1-E13 cerrar una sesión que ya no existe (%s) no devuelve los datos', (code, url) => {
    session.close();
    http.expectOne('/api/logout').flush(problem(code), { status: 401, statusText: 'Unauthorized' });

    expect(browser.replace).toHaveBeenCalledExactlyOnceWith(url);
    expect(session.closing()).toBe(true);
    expect(session.closeFailure()).toBeUndefined();
  });

  it('tras un cierre fallido la persona puede seguir trabajando', () => {
    session.close();
    http.expectOne('/api/logout').flush('', { status: 500, statusText: 'Error' });
    expect(session.closeFailure()).toEqual({ reason: 'unreachable' });

    session.keepOpen();
    expect(session.closeFailure()).toBeUndefined();
    expect(session.closing()).toBe(false);
  });

  it('la página que el navegador guarda para «Atrás» queda sin datos a la vista', () => {
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false }));
    expect(document.body.hidden).toBe(false);
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    expect(document.body.hidden).toBe(true);
    document.body.hidden = false;
  });

  describe('H1-E13 otras pestañas', () => {
    let other: BroadcastChannel;
    const visibility = (value: DocumentVisibilityState) =>
      vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(value);

    beforeEach(() => (other = new BroadcastChannel('techstore-session')));
    afterEach(() => {
      other.close();
      document.body.hidden = false;
      vi.restoreAllMocks();
    });

    it('les avisa solo cuando el servidor cerró la sesión', async () => {
      const told = vi.fn();
      other.addEventListener('message', told);
      session.close();
      http.expectOne('/api/logout').flush('', { status: 500, statusText: 'Error' });
      session.close();
      const request = http.expectOne('/api/logout');
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(told).not.toHaveBeenCalled();

      request.flush({ endSessionUrl: '/x' });
      await vi.waitFor(() => expect(told).toHaveBeenCalledOnce());
    });

    it.each(['UNAUTHENTICATED', 'SESSION_EXPIRED'])(
      'les avisa una vez cuando el servidor responde %s',
      async (code) => {
        const told = vi.fn();
        other.addEventListener('message', told);
        // Una pantalla puede hacer varias consultas a la vez
        for (const { request } of [askProfile(), askProfile()]) {
          request.flush(problem(code), { status: 401, statusText: 'Error' });
        }
        await vi.waitFor(() => expect(told).toHaveBeenCalled());
        await new Promise((resolve) => setTimeout(resolve, 20));
        expect(told).toHaveBeenCalledOnce();
      },
    );

    it('la que ya está saliendo no se recarga: dos ventanas se interrumpirían sin fin', async () => {
      visibility('visible');
      session.signIn();
      other.postMessage('closed');
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(browser.reload).not.toHaveBeenCalled();
    });

    it('la que está a la vista oculta los datos y pregunta al servidor', async () => {
      visibility('visible');
      other.postMessage('closed');
      await vi.waitFor(() => expect(browser.reload).toHaveBeenCalledOnce());
      expect(document.body.hidden).toBe(true);
    });

    it('la que está detrás oculta los datos y espera a que la abran', async () => {
      visibility('hidden');
      other.postMessage('closed');
      await vi.waitFor(() => expect(document.body.hidden).toBe(true));
      expect(browser.reload).not.toHaveBeenCalled();

      visibility('visible');
      document.dispatchEvent(new Event('visibilitychange'));
      expect(browser.reload).toHaveBeenCalledOnce();
    });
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
