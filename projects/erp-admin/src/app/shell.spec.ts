import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Access, Browser, HasPermission, Session } from '@techstore/auth';
import texts from '@techstore/i18n';
import { Toasts } from '@techstore/ui';
import { firstValueFrom, Subject } from 'rxjs';
import { appConfig } from './app.config';
import { ErpModule, MODULES, moduleRoutes } from './modules';
import { Shell } from './shell';

@Component({ template: 'Datos de Inicio' })
class Home {}

@Component({
  imports: [HasPermission],
  template: `
    <input />
    <button *hasPermission="'product:edit'">Editar</button>
    <button *hasPermission="'product:delete'">Eliminar</button>
  `,
})
class Products {}

@Component({ template: 'Saldo del mes' })
class Balance {}

const screen = (component: typeof Home, path = '**') => ({
  icon: 'reports' as const,
  load: () => Promise.resolve([{ path, component }]),
});
/** Lo que falta para que Inventario termine de descargarse. */
let download = Promise.resolve();
const SAMPLES: readonly ErpModule[] = [
  { code: 'catalog', path: 'catalogo', view: ['product:view'], screen: screen(Products) },
  {
    code: 'inventory',
    path: 'inventario',
    view: ['stock:view'],
    screen: { icon: 'reports', load: () => download.then(screen(Home).load) },
  },
  { code: 'purchasing', path: 'compras', view: ['purchase:view'], screen: screen(Home, '') },
  { code: 'finance', path: 'finanzas', view: ['finance:view'], screen: screen(Balance) },
  { code: 'users', path: 'usuarios', view: ['user:view'] },
];

const NAMES: Record<string, string> = {
  catalog: 'Catálogo',
  inventory: 'Inventario',
  purchasing: 'Compras',
  finance: 'Finanzas',
  users: 'Usuarios',
};

const access = (modules: string[], ...permissions: string[]) => ({
  administrator: false,
  modules: modules.map((code) => ({ code, name: NAMES[code] })),
  availableModules: Object.keys(NAMES),
  branches: permissions.length
    ? [{ id: '01940000-0000-7000-8000-000000000101', name: 'Miraflores', permissions }]
    : [],
  delegatedBranches: [],
  newClientNotice: null,
});
const jorge = access(
  ['catalog', 'inventory', 'purchasing'],
  ...['product:view', 'product:edit', 'stock:view', 'purchase:view'],
);
const nobody = access([]);
/** La misma persona en una tienda que no contrató esos módulos: el servidor no los da en ninguna parte. */
const without = (answer: typeof jorge, ...codes: string[]) => {
  const lost = SAMPLES.filter(({ code }) => codes.includes(code)).flatMap(({ view }) => view);
  return {
    ...answer,
    modules: answer.modules.filter(({ code }) => !codes.includes(code)),
    availableModules: answer.availableModules.filter((code) => !codes.includes(code)),
    branches: answer.branches.map((branch) => ({
      ...branch,
      permissions: branch.permissions.filter((permission) => !lost.includes(permission)),
    })),
  };
};

describe('marco del ERP', () => {
  const browser = { go: vi.fn(), replace: vi.fn(), reload: vi.fn() };
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: Browser, useValue: browser },
        { provide: MODULES, useValue: SAMPLES },
      ],
    });
    TestBed.inject(Router).resetConfig([
      {
        path: '',
        component: Shell,
        children: [
          { path: '', pathMatch: 'full', component: Home },
          { path: 'mi-cuenta', component: Home },
          ...moduleRoutes(SAMPLES),
        ],
      },
      { path: '**', redirectTo: '' },
    ]);
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
    document.body.append(harness.fixture.nativeElement as HTMLElement);
  });

  afterEach(() => http.verify());

  /** `whenStable` esperaría también las consultas que la prueba todavía no responde. */
  const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
  async function open(url: string, answer: object = jorge) {
    const opened = harness.navigateByUrl(url);
    await settle();
    http.expectOne('/api/me/authorization').flush(answer);
    await opened;
    await settle();
  }
  async function change(answer: object) {
    void TestBed.inject(Access).refresh();
    http.expectOne('/api/me/authorization').flush(answer);
    await settle();
  }

  const root = () => harness.fixture.nativeElement as HTMLElement;
  const main = () => root().querySelector('main') as HTMLElement;
  const menu = () => [...root().querySelectorAll('nav a')].map((link) => link.textContent?.trim());
  const marked = () =>
    [...root().querySelectorAll('nav [aria-current=page]')].map((link) => link.textContent?.trim());
  const heading = () => main().querySelector('h1')?.textContent;
  const buttons = () =>
    [...main().querySelectorAll('button, a')].map((item) => item.textContent?.trim());
  const press = (label: string) => {
    const found = [...main().querySelectorAll<HTMLElement>('button, a')].find(
      (item) => item.textContent?.trim() === label,
    );
    found?.click();
  };

  it('mientras no se conocen los accesos, muestra solo Inicio y que está cargando', async () => {
    await harness.navigateByUrl('/');
    expect(menu()).toEqual([texts.menu.home]);
    expect(main().querySelector('[role=status]')?.textContent).toBe(texts.access.checking);
    expect(main().textContent).not.toContain('Datos de Inicio');
    http.expectOne('/api/me/authorization').flush(jorge);
  });

  it('CU-19-E1 el menú muestra Inicio y los módulos de su perfil, en orden', async () => {
    await open('/');
    expect(menu()).toEqual([
      texts.menu.home,
      'Catálogo',
      'Inventario',
      'Compras',
      texts.menu.account,
    ]);
    expect(main().textContent).toContain('Datos de Inicio');
  });

  it('un módulo que todavía no tiene pantalla no aparece en el menú', async () => {
    await open('/', access(['catalog', 'users'], 'product:view', 'user:view'));
    expect(menu()).toEqual([texts.menu.home, 'Catálogo', texts.menu.account]);
  });

  it('CU-19-E2 dentro del módulo no ve el botón que no le toca', async () => {
    await open('/catalogo');
    expect(buttons()).toEqual(['Editar']);
    expect(marked()).toEqual(['Catálogo']);
  });

  it.each(['/finanzas', '/finanzas/cierres/2026', '/usuarios'])(
    'CU-19-E3 %s sin permiso: «Sin acceso», ningún dato y el camino a Inicio',
    async (url) => {
      await open(url);
      expect(heading()).toBe(texts.denied.heading);
      expect(main().textContent).toContain(texts.denied.message);
      expect(main().textContent).not.toContain('Saldo del mes');
      expect(TestBed.inject(Router).url).toBe(url);
      expect(menu()).toContain('Catálogo');
      expect(marked()).toEqual([]);

      press(texts.denied.action);
      await settle();
      expect(TestBed.inject(Router).url).toBe('/');
      expect(main().textContent).toContain('Datos de Inicio');
    },
  );

  it.each(['/finanzas', '/finanzas/cierres/2026', '/compras', '/no-existe'])(
    'RF-LIC-01-E3 %s sin contratar: llega a Inicio, igual que una dirección que no existe',
    async (url) => {
      await open(url, without(jorge, 'finance', 'purchasing'));
      expect(TestBed.inject(Router).url).toBe('/');
      expect(main().textContent).toContain('Datos de Inicio');
      expect(heading()).not.toBe(texts.denied.heading);
      expect(root().textContent).not.toMatch(/Finanzas|Compras/);
    },
  );

  it('RF-LIC-01 si quitan el paquete con la pantalla abierta, vuelve a Inicio sin sus datos', async () => {
    await open('/catalogo');
    await change(without(jorge, 'catalog'));
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/'));
    expect(main().textContent).toContain('Datos de Inicio');
    expect(buttons()).not.toContain('Editar');
    expect(menu()).toEqual([texts.menu.home, 'Inventario', 'Compras', texts.menu.account]);
  });

  it('RF-LIC-01 tener el permiso no abre la pantalla de un módulo sin contratar', async () => {
    const availableModules = jorge.availableModules.filter((code) => code !== 'catalog');
    await open('/catalogo', { ...jorge, availableModules });
    expect(TestBed.inject(Router).url).toBe('/');
    expect(buttons()).not.toContain('Editar');
  });

  it.each(['/compras/no-existe', '/usuarios'])(
    'RF-LIC-01 %s: con el permiso, una dirección sin pantalla lleva a Inicio y no a «Sin acceso»',
    async (url) => {
      await open(url, access(['purchasing', 'users'], 'purchase:view', 'user:view'));
      expect(TestBed.inject(Router).url).toBe('/');
      expect(heading()).not.toBe(texts.denied.heading);
    },
  );

  it('RF-LIC-01 un perfil con solo módulos sin contratar ve únicamente Inicio y su cuenta', async () => {
    await open('/compras', without(access(['purchasing'], 'purchase:view'), 'purchasing'));
    expect(menu()).toEqual([texts.menu.home, texts.menu.account]);
    expect(TestBed.inject(Router).url).toBe('/');
    expect(main().textContent).toContain('Datos de Inicio');
  });

  it('CU-19-E4 sin perfil lo explica; cuando le asignan uno, «Comprobar de nuevo» abre su menú', async () => {
    await open('/', nobody);
    expect(heading()).toBe(texts.session.notices.NO_PROFILE.heading);
    expect(main().textContent).toContain(texts.session.notices.NO_PROFILE.message);
    expect(buttons()).toEqual([texts.session.notices.NO_PROFILE.action, texts.session.close]);
    expect(main().textContent).not.toContain('Datos de Inicio');

    press(texts.session.notices.NO_PROFILE.action);
    await settle();
    // El botón desaparece: el teclado queda en el contenido
    expect(document.activeElement).toBe(main());
    http.expectOne('/api/me/authorization').flush(jorge);
    await settle();
    expect(menu()).toEqual([
      texts.menu.home,
      'Catálogo',
      'Inventario',
      'Compras',
      texts.menu.account,
    ]);
    expect(main().textContent).toContain('Datos de Inicio');
  });

  it('FR-004 si le quitan el módulo abierto, sus datos salen de la pantalla', async () => {
    await open('/catalogo');
    await change(access(['inventory'], 'stock:view'));
    expect(menu()).toEqual([texts.menu.home, 'Inventario', texts.menu.account]);
    await vi.waitFor(() => expect(heading()).toBe(texts.denied.heading));
    expect(buttons()).not.toContain('Editar');

    await change(jorge);
    await vi.waitFor(() => expect(buttons()).toEqual(['Editar']));
  });

  it('si solo le quitan una acción, lo escrito sigue en la pantalla', async () => {
    await open('/catalogo');
    const field = main().querySelector('input') as HTMLInputElement;
    field.value = 'Laptop de 15 pulgadas';

    await change(access(['catalog'], 'product:view'));
    expect(buttons()).toEqual([]);
    expect(main().querySelector('input')).toBe(field);
    expect(field.value).toBe('Laptop de 15 pulgadas');
  });

  it('si no se pudieron saber los accesos, permite reintentar o cerrar la sesión', async () => {
    await harness.navigateByUrl('/');
    http.expectOne('/api/me/authorization').flush('', { status: 502, statusText: 'Error' });
    await settle();
    expect(heading()).toBe(texts.failures.unreachable.heading);
    expect(buttons()).toEqual([texts.failures.retry, texts.session.close]);

    press(texts.failures.retry);
    http.expectOne('/api/me/authorization').flush(jorge);
    await settle();
    expect(main().textContent).toContain('Datos de Inicio');
  });

  it('si la primera consulta falla y la segunda llega, abre la dirección que pidió', async () => {
    const opened = harness.navigateByUrl('/catalogo');
    await settle();
    http.expectOne('/api/me/authorization').flush('', { status: 502, statusText: 'Error' });
    await settle();
    // El marco vuelve a preguntar por su cuenta
    http.expectOne('/api/me/authorization').flush(jorge);
    await opened;
    await vi.waitFor(() => expect(buttons()).toEqual(['Editar']));
  });

  it('si los permisos cambian mientras abre otra página, llega a la que tocó', async () => {
    await open('/catalogo');
    const downloaded = new Subject<void>();
    download = firstValueFrom(downloaded);
    void TestBed.inject(Router).navigateByUrl('/inventario');
    await settle();
    await change(access(['inventory'], 'stock:view'));
    downloaded.next();
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/inventario'));
    expect(main().textContent).toContain('Datos de Inicio');
  });

  it('un fallo al actualizar no quita lo que ya estaba abierto', async () => {
    await open('/');
    void TestBed.inject(Access).refresh();
    http.expectOne('/api/me/authorization').flush('', { status: 502, statusText: 'Error' });
    await settle();
    expect(main().textContent).toContain('Datos de Inicio');
  });

  describe('CU-08-E59 entraron desde un equipo nuevo', () => {
    const noticed = (current = false) => ({
      ...jorge,
      newClientNotice: {
        id: '01940000-0000-7000-8000-000000000951',
        channel: 'WEB',
        client: 'Chrome en Android',
        occurredAt: new Date().toISOString(),
        current,
        canAnswer: !current,
      },
    });
    const strip = () => main().querySelector('ts-banner');

    it('lo dice en todas las páginas, lleva a revisarlo y no se puede cerrar', async () => {
      await open('/', noticed());
      for (const url of ['/', '/catalogo', '/finanzas']) {
        await harness.navigateByUrl(url);
        await settle();
        expect(strip()?.textContent).toMatch(
          /Entraron a tu cuenta desde un equipo nuevo: Chrome en Android, hoy \d\d\/\d\d a las \d\d:\d\d\./,
        );
        expect(strip()?.querySelectorAll('button, a')).toHaveLength(1);
      }
      press(texts.newClient.review);
      await settle();
      expect(TestBed.inject(Router).url).toBe('/mi-cuenta');
      // Ahí está la pregunta completa
      expect(strip()).toBeNull();
    });

    it('aparece sin recargar y sin perder lo que estaba escribiendo', async () => {
      await open('/catalogo');
      expect(strip()).toBeNull();
      const field = main().querySelector('input') as HTMLInputElement;
      field.value = 'Laptop de 15 pulgadas';
      await change(noticed());
      expect(strip()).not.toBeNull();
      expect(main().querySelector('input')).toBe(field);
      await change(jorge);
      expect(strip()).toBeNull();
    });

    it('en el mismo equipo que entró no habla de otra persona', async () => {
      await open('/', noticed(true));
      expect(strip()?.textContent).toMatch(/Entraste desde un equipo nuevo, hoy/);
    });

    it('al cerrar la sesión, sale con lo demás', async () => {
      await open('/', noticed());
      TestBed.inject(Session).close();
      await settle();
      expect(strip()).toBeNull();
      http.expectOne('/api/logout').flush({ endSessionUrl: '/x' });
    });
  });

  it('H1-E13 al cerrar la sesión los datos salen de la pantalla', async () => {
    await open('/');
    TestBed.inject(Session).close();
    await settle();
    expect(main().textContent).not.toContain('Datos de Inicio');
    expect(menu()).toEqual([texts.menu.home]);
    expect(main().querySelector('[role=status]')?.textContent).toBe(texts.session.closing);
    expect(document.activeElement).toBe(main());
    http.expectOne('/api/logout').flush({ endSessionUrl: '/x' });
  });

  it('RNF-30 el aviso de resultado sigue al cambiar de pantalla y sale al cerrar la sesión', async () => {
    await open('/catalogo');
    TestBed.inject(Toasts).show('Precio de Funda MagSafe guardado.');
    void harness.navigateByUrl('/inventario');
    await settle();
    const toaster = () => root().querySelector('ts-toaster');
    expect(toaster()?.textContent).toContain('Precio de Funda MagSafe guardado.');
    TestBed.inject(Session).close();
    await settle();
    expect(toaster()).toBeNull();
    expect(root().textContent).not.toContain('Funda MagSafe');
    http.expectOne('/api/logout').flush({ endSessionUrl: '/x' });
  });

  it('H1-E13 si el cierre falla lo dice, sin datos; repite o vuelve comprobando otra vez', async () => {
    await open('/');
    TestBed.inject(Session).close();
    http.expectOne('/api/logout').flush('', { status: 502, statusText: 'Error' });
    await settle();
    expect(heading()).toBe(texts.session.closeFailed.heading);
    expect(main().textContent).not.toContain('Datos de Inicio');

    press(texts.failures.retry);
    http.expectOne('/api/logout').flush('', { status: 502, statusText: 'Error' });
    await settle();
    press(texts.session.keepOpen);
    await settle();
    http.expectOne('/api/me/authorization').flush(jorge);
    await settle();
    expect(main().textContent).toContain('Datos de Inicio');
  });
});

/** Las direcciones reservadas no dependen de que la pantalla exista. */
describe('módulos del ERP', () => {
  it('cada uno tiene su código, su dirección y su permiso de ver', () => {
    const modules = TestBed.inject(MODULES);
    expect(new Set(modules.map((module) => module.path)).size).toBe(modules.length);
    expect(modules.every(({ view }) => view.some((item) => item.endsWith(':view')))).toBe(true);
  });

  it('CU-19-E45 quien solo asigna perfiles también abre Usuarios, como en el servidor', () => {
    const users = TestBed.inject(MODULES).find((module) => module.code === 'users');
    expect(users?.view).toEqual(['user:view', 'profile:assign']);
  });
});
