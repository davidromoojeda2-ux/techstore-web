import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { MeService, provideApi } from '@techstore/api-client';
import {
  Access,
  Browser,
  failureOf,
  HasPermission,
  moduleGuard,
  permissionGuard,
  provideSession,
} from '@techstore/auth';

const MIRAFLORES = '01940000-0000-7000-8000-000000000101';
const SAN_ISIDRO = '01940000-0000-7000-8000-000000000102';
const URL = '/api/me/authorization';

const branch = (id: string, name: string, ...permissions: string[]) => ({
  id,
  name,
  permissions,
  limits: { discountPct: 0, voidAmount: 0, returnAmount: 0, poApprovalAmount: 0 },
});

const sent = (...branches: ReturnType<typeof branch>[]) => ({
  administrator: false,
  modules: [],
  availableModules: ['catalog', 'users'],
  branches,
  delegatedBranches: [],
});

const jorge = sent(
  branch(MIRAFLORES, 'Miraflores', 'product:view', 'product:edit'),
  branch(SAN_ISIDRO, 'San Isidro', 'product:view'),
);

@Component({
  imports: [HasPermission],
  template: `
    <input #note />
    <button id="edit" *hasPermission="'product:edit'">Editar</button>
    <button id="delete" *hasPermission="'product:delete'">Eliminar</button>
    <button id="edit-here" *hasPermission="'product:edit'; in: branchId()">Editar aquí</button>
  `,
})
class Form {
  readonly branchId = signal(MIRAFLORES);
}

@Component({ template: 'Productos' })
class Products {}

@Component({ template: 'Sin acceso' })
class Denied {}

describe('accesos de la persona', () => {
  const browser = { go: vi.fn(), replace: vi.fn(), reload: vi.fn() };
  let http: HttpTestingController;
  let access: Access;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideSession(),
        provideHttpClientTesting(),
        provideApi(''),
        provideRouter([
          { path: 'catalogo', canMatch: [permissionGuard('product:view')], component: Products },
          { path: 'catalogo', component: Denied },
          { path: 'compras', canMatch: [moduleGuard('purchasing')], component: Denied },
          { path: 'usuarios/ayuda', canMatch: [moduleGuard('users')], component: Denied },
          {
            path: 'usuarios',
            canMatch: [permissionGuard('user:view', 'product:view')],
            component: Products,
          },
        ]),
        { provide: Browser, useValue: browser },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    access = TestBed.inject(Access);
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  const touch = () => document.dispatchEvent(new Event('pointerdown'));

  it('tras un cambio propio no se conforma con una respuesta pedida antes', async () => {
    void access.refresh();
    const before = http.expectOne(URL);
    const renewed = access.renew();
    http.expectNone(URL);
    before.flush(sent());
    await vi.waitFor(() => http.expectOne(URL).flush(jorge));
    await renewed;
    expect(access.can('product:edit')).toBe(true);
  });

  it('antes de saberlos, no se puede nada', () => {
    expect(access.can('product:view')).toBe(false);
    expect(access.withoutProfile()).toBe(false);
  });

  it('FR-002 un permiso vale en su sucursal, y el menú mira si lo tiene en alguna', () => {
    void access.refresh();
    http.expectOne(URL).flush(jorge);

    expect(access.can('product:edit')).toBe(true);
    expect(access.can('product:edit', MIRAFLORES)).toBe(true);
    expect(access.can('product:edit', SAN_ISIDRO)).toBe(false);
    expect(access.can('product:delete')).toBe(false);
  });

  it('RF-LIC-01 un módulo contratado existe aunque la persona no pueda abrirlo; los demás, no', async () => {
    const router = TestBed.inject(Router);
    void access.refresh();
    http.expectOne(URL).flush(jorge);

    expect(await router.navigateByUrl('/usuarios/ayuda')).toBe(true);
    await expect(router.navigateByUrl('/compras')).rejects.toThrow();
  });

  it('RF-LIC-01 sin saber qué hay contratado, la dirección pedida se conserva', async () => {
    const opened = TestBed.inject(Router).navigateByUrl('/compras');
    await vi.waitFor(() => http.expectOne(URL).flush('', { status: 502, statusText: 'Error' }));
    expect(await opened).toBe(true);
    expect(TestBed.inject(Router).url).toBe('/compras');
  });

  it('CU-19-E4 sin perfil activo lo dice; el Administrador siempre tiene', () => {
    void access.refresh();
    http.expectOne(URL).flush(sent());
    expect(access.withoutProfile()).toBe(true);

    void access.refresh();
    http.expectOne(URL).flush({ ...sent(), administrator: true });
    expect(access.withoutProfile()).toBe(false);
  });

  it('si no puede actualizarlos, conserva los últimos y guarda el motivo', () => {
    void access.refresh();
    http.expectOne(URL).flush('', { status: 502, statusText: 'Error' });
    expect(access.failure()).toEqual({ reason: 'unreachable' });

    void access.refresh();
    http.expectOne(URL).flush(jorge);
    expect(access.failure()).toBeUndefined();

    void access.refresh();
    http.expectOne(URL).flush('', { status: 502, statusText: 'Error' });
    expect(access.can('product:edit')).toBe(true);
  });

  it('si la red deja la consulta sin respuesta, lo dice y permite repetirla', async () => {
    // `timeout` de RxJS cuenta con `setInterval`
    vi.useRealTimers();
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const asked = access.refresh();
    http.expectOne(URL);
    vi.advanceTimersByTime(10_000);
    await asked;
    expect(access.failure()).toEqual({ reason: 'unreachable' });

    void access.refresh();
    http.expectOne(URL).flush(jorge);
    expect(access.failure()).toBeUndefined();
  });

  it('varias pantallas a la vez hacen una sola consulta', () => {
    void access.refresh();
    void access.refresh();
    http.expectOne(URL).flush(jorge);
  });

  describe('R17 se entera sin volver a entrar', () => {
    beforeEach(() => {
      void access.refresh();
      http.expectOne(URL).flush(jorge);
    });

    it('mientras se usa la pantalla pregunta cada 50 segundos, una vez', () => {
      vi.advanceTimersByTime(20_000);
      touch();
      touch();
      vi.advanceTimersByTime(29_000);
      http.expectNone(URL);
      vi.advanceTimersByTime(1_000);
      http.expectOne(URL).flush(jorge);
    });

    it('cada toque vale por una sola consulta: después deja de preguntar', () => {
      for (let turn = 0; turn < 2; turn++) {
        touch();
        vi.advanceTimersByTime(50_000);
        http.expectOne(URL).flush(jorge);
        vi.advanceTimersByTime(40 * 60_000);
        http.expectNone(URL);
        touch();
        http.expectOne(URL).flush(jorge);
      }
    });

    it('sin nadie delante no pregunta: la sesión debe poder vencer (H1)', () => {
      vi.advanceTimersByTime(40 * 60_000);
      http.expectNone(URL);
    });

    it('quien vuelve después de una pausa lo recibe con el primer toque', () => {
      vi.advanceTimersByTime(5 * 60_000);
      touch();
      http.expectOne(URL).flush(jorge);
    });

    it('al volver a la pestaña pregunta enseguida, y al dejarla no', () => {
      const visibility = vi.spyOn(document, 'visibilityState', 'get');
      visibility.mockReturnValue('hidden');
      document.dispatchEvent(new Event('visibilitychange'));
      http.expectNone(URL);

      visibility.mockReturnValue('visible');
      document.dispatchEvent(new Event('visibilitychange'));
      http.expectOne(URL).flush(jorge);
    });
  });

  it('en las páginas sin sesión nadie pidió los accesos, y un toque no los pide', () => {
    touch();
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(60_000);
    http.expectNone(URL);
  });

  describe('botones', () => {
    async function render() {
      const fixture = TestBed.createComponent(Form);
      await fixture.whenStable();
      const page = fixture.nativeElement as HTMLElement;
      const buttons = () => [...page.querySelectorAll('button')].map((button) => button.id);
      return { fixture, page, buttons };
    }

    it('CU-19-E2 muestra solo los permitidos, en esa sucursal si se indica', async () => {
      const { fixture, buttons } = await render();
      expect(buttons()).toEqual([]);

      void access.refresh();
      http.expectOne(URL).flush(jorge);
      await fixture.whenStable();
      expect(buttons()).toEqual(['edit', 'edit-here']);

      fixture.componentInstance.branchId.set(SAN_ISIDRO);
      await fixture.whenStable();
      expect(buttons()).toEqual(['edit']);
    });

    it('un 403 al guardar conserva lo escrito, llega a la pantalla y quita el botón', async () => {
      const { fixture, page, buttons } = await render();
      void access.refresh();
      http.expectOne(URL).flush(jorge);
      await fixture.whenStable();
      const note = page.querySelector('input') as HTMLInputElement;
      note.value = 'Laptop de 15 pulgadas';

      const error = vi.fn();
      TestBed.inject(MeService).getMyProfile().subscribe({ error });
      http
        .expectOne('/api/me')
        .flush({ code: 'FORBIDDEN', traceId: 'abc' }, { status: 403, statusText: 'Forbidden' });
      http.expectOne(URL).flush(sent(branch(MIRAFLORES, 'Miraflores', 'product:view')));
      await fixture.whenStable();

      expect(failureOf(error.mock.calls[0][0])).toEqual({ reason: 'unexpected', traceId: 'abc' });
      expect(buttons()).toEqual([]);
      expect(page.querySelector('input')).toBe(note);
      expect(note.value).toBe('Laptop de 15 pulgadas');
      expect(browser.replace).not.toHaveBeenCalled();
    });
  });

  describe('rutas', () => {
    beforeEach(() => vi.useRealTimers());

    const open = async (answer: () => void, url = '/catalogo') => {
      const opened = TestBed.inject(Router).navigateByUrl(url);
      // El enrutador llega al permiso en otra vuelta
      await new Promise((resolve) => setTimeout(resolve));
      answer();
      await Promise.race([opened, new Promise((resolve) => setTimeout(resolve, 20))]);
    };
    const shown = () => TestBed.inject(Router).routerState.snapshot.root.firstChild?.component;

    it('CU-19-E3 abre la dirección con el permiso, y sin él sigue a la siguiente', async () => {
      await open(() => http.expectOne(URL).flush(jorge));
      expect(shown()).toBe(Products);
    });

    it('si la abren varios permisos, basta uno', async () => {
      await open(() => http.expectOne(URL).flush(jorge), '/usuarios');
      expect(shown()).toBe(Products);
    });

    it.each([
      ['sin el permiso', () => http.expectOne(URL).flush(sent())],
      [
        'si no se pudo saber',
        () => http.expectOne(URL).flush('', { status: 500, statusText: 'Error' }),
      ],
    ])('CU-19-E3 %s no abre la pantalla', async (_, answer) => {
      await open(answer);
      expect(shown()).toBe(Denied);
    });

    it('si ya se conocen, no vuelve a preguntar', async () => {
      void access.refresh();
      http.expectOne(URL).flush(jorge);
      await open(() => http.expectNone(URL));
      expect(shown()).toBe(Products);
    });

    it('sin sesión no llega a mostrar nada: la página ya se va', async () => {
      await open(() =>
        http
          .expectOne(URL)
          .flush({ code: 'UNAUTHENTICATED' }, { status: 401, statusText: 'Unauthorized' }),
      );

      expect(browser.replace).toHaveBeenCalledExactlyOnceWith('/oauth2/start');
      expect(shown()).toBeUndefined();
    });
  });
});
