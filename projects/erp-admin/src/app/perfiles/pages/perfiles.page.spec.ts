import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Access } from '@techstore/auth';
import { Toasts } from '@techstore/ui';
import { Profile } from '../models';
import { routes } from '../perfiles.routes';
import { CATALOG, JEFE } from '../testing/prototipo';

// jsdom no trae showModal ni close: lo justo para la prueba
beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute('open');
  };
});

const EVERYTHING = ['profile:view', 'profile:create', 'profile:edit', 'profile:deactivate'];
/** Adonde apunta el cliente generado si nadie lo configura. */
const API = 'http://localhost/api';
const URL = `${API}/profiles/${JEFE.id}`;
const CONFLICT = {
  code: 'PROFILE_VERSION_CONFLICT',
  changedBy: 'Beatriz Luna',
  changedAt: '2027-01-20T15:18:00Z',
};
const ROW = {
  id: JEFE.id,
  name: JEFE.name,
  initial: false,
  active: true,
  modules: [{ code: 'sales', name: 'Ventas' }],
  userCount: 2,
  blockedActions: [],
};

async function openScreen(path: string, permissions: readonly string[] = EVERYTHING) {
  let refreshes = 0;
  TestBed.configureTestingModule({
    providers: [
      provideHttpClientTesting(),
      provideRouter([{ path: 'perfiles', children: routes }], withComponentInputBinding()),
      {
        provide: Access,
        useValue: {
          can: (permission: string) => permissions.includes(permission),
          refresh: () => Promise.resolve(void refreshes++),
        },
      },
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const harness = await RouterTestingHarness.create(path);
  const settle = async () => {
    // Las respuestas del servidor pasan por promesas antes de llegar a la pantalla
    await new Promise((resolve) => setTimeout(resolve));
    await harness.fixture.whenStable();
  };
  const host = () => harness.routeNativeElement as HTMLElement;
  const button = (name: string) =>
    Array.from(host().querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === name && (!b.closest('dialog') || b.closest('dialog[open]')),
    ) as HTMLButtonElement;
  const toggle = (name: string) =>
    Array.from(host().querySelectorAll<HTMLInputElement>('[role=switch]')).find(
      (input) =>
        input.getAttribute('aria-label') === name ||
        input.closest('label')?.textContent?.trim() === name,
    ) as HTMLInputElement;
  const dialog = () => host().querySelector('dialog[open]') as HTMLElement;
  const alert = () => host().querySelector('ts-banner[role=alert]')?.textContent?.trim();
  return {
    http,
    settle,
    host,
    alert,
    button,
    toggle,
    dialog,
    refreshes: () => refreshes,
    reply: async (method: string, url: string, body: object, version = '"7"') => {
      const request = http.expectOne({ method, url });
      request.flush(body, { headers: { ETag: version } });
      await settle();
      return request.request;
    },
    fail: async (method: string, url: string, status: number, body: object) => {
      http
        .expectOne({ method, url })
        .flush({ traceId: 't', ...body }, { status, statusText: 'Error' });
      await settle();
    },
    press: async (name: string) => {
      button(name).click();
      await settle();
    },
    flip: async (name: string) => {
      toggle(name).click();
      await settle();
    },
    escape: async () => {
      dialog().dispatchEvent(new Event('cancel', { cancelable: true }));
      await settle();
    },
    write: async (selector: string, text: string) => {
      const field = dialog().querySelector(selector) as HTMLInputElement;
      field.value = text;
      field.dispatchEvent(new Event('input'));
      await settle();
    },
  };
}

describe('Perfiles y permisos, la lista', () => {
  async function render(permissions?: readonly string[]) {
    const screen = await openScreen('/perfiles', permissions);
    await screen.reply('GET', `${API}/profiles`, [ROW]);
    return screen;
  }

  it('CU-19-E9 crear abre el perfil nuevo para darle sus permisos', async () => {
    const screen = await render();
    await screen.press('Crear perfil');
    await screen.write('input', 'Cajero de campaña');
    (screen.dialog().querySelector('[type=submit]') as HTMLElement).click();
    const sent = await screen.reply('POST', `${API}/profiles`, { ...JEFE, id: 'nuevo' });
    expect(sent.body).toEqual({ name: 'Cajero de campaña' });
    expect(TestBed.inject(Router).url).toBe('/perfiles/nuevo');
  });

  it('al abrir un perfil, el teclado sigue desde su título', async () => {
    const screen = await render();
    const name = screen.button('Jefe de tienda');
    name.focus();
    name.click();
    await screen.settle();
    expect(TestBed.inject(Router).url).toBe(`/perfiles/${JEFE.id}`);
    expect(document.activeElement?.tagName).toBe('H1');
  });

  it('CU-19-E17 apagar nombra a quienes lo usan y no cambia hasta guardar con motivo', async () => {
    const screen = await render();
    await screen.flip('Jefe de tienda activo');
    await screen.reply('GET', URL, JEFE);
    await screen.reply('POST', `${URL}/preview`, { affectedUsers: JEFE.users });
    expect(screen.dialog().textContent).toContain('Desactivar Jefe de tienda');
    expect(screen.dialog().textContent).toContain(
      'Hugo Salas y Patricia León perderán estos permisos.',
    );
    expect(screen.toggle('Jefe de tienda activo').checked).toBe(true);

    await screen.write('textarea', 'Ya no se usa');
    await screen.press('Desactivar perfil');
    const sent = await screen.reply('POST', `${URL}/deactivate`, { ...JEFE, active: false });
    expect(sent.headers.get('If-Match')).toBe('"7"');
    expect(sent.body).toEqual({ reason: 'Ya no se usa' });
    expect(screen.dialog()).toBeNull();
    expect(screen.toggle('Jefe de tienda activo').checked).toBe(false);
    expect(screen.refreshes()).toBe(1);

    // Volver a encenderlo no pide motivo
    await screen.flip('Jefe de tienda activo');
    await screen.reply('GET', URL, { ...JEFE, active: false }, '"8"');
    const back = await screen.reply('POST', `${URL}/activate`, JEFE, '"9"');
    expect(back.headers.get('If-Match')).toBe('"8"');
    expect(screen.toggle('Jefe de tienda activo').checked).toBe(true);
  });

  it('CU-19-E31 si otra persona lo cambió mientras escribía el motivo, lo dice', async () => {
    const screen = await render();
    await screen.flip('Jefe de tienda activo');
    await screen.reply('GET', URL, JEFE);
    await screen.reply('POST', `${URL}/preview`, { affectedUsers: JEFE.users });
    await screen.write('textarea', 'Ya no se usa');
    await screen.press('Desactivar perfil');
    await screen.fail('POST', `${URL}/deactivate`, 409, CONFLICT);
    expect(screen.dialog()).toBeNull();
    expect(screen.alert()).toContain('Beatriz Luna cambió este perfil a las 10:18.');

    await screen.press('Cargar su versión');
    await screen.reply('GET', `${API}/profiles`, [{ ...ROW, active: false }]);
    expect(screen.alert()).toBeUndefined();
    expect(screen.toggle('Jefe de tienda activo').checked).toBe(false);
  });

  it('mientras guarda, la ventana no se cierra: la respuesta no puede caer en otro perfil', async () => {
    const screen = await render();
    await screen.flip('Jefe de tienda activo');
    await screen.reply('GET', URL, JEFE);
    await screen.reply('POST', `${URL}/preview`, { affectedUsers: JEFE.users });
    await screen.write('textarea', 'Ya no se usa');
    await screen.press('Desactivar perfil');
    expect(screen.button('Cancelar').disabled).toBe(true);
    await screen.escape();
    expect(screen.dialog()).not.toBeNull();
    await screen.reply('POST', `${URL}/deactivate`, { ...JEFE, active: false });
    expect(screen.dialog()).toBeNull();
  });

  it('salir mientras crea no trae de vuelta', async () => {
    const screen = await render();
    await screen.press('Crear perfil');
    await screen.write('input', 'Cajero de campaña');
    (screen.dialog().querySelector('[type=submit]') as HTMLElement).click();
    await TestBed.inject(Router).navigateByUrl(`/perfiles/${JEFE.id}`);
    await screen.reply('POST', `${API}/profiles`, { ...JEFE, id: 'nuevo' });
    expect(TestBed.inject(Router).url).toBe(`/perfiles/${JEFE.id}`);
  });

  it('salir mientras apaga no rompe nada', async () => {
    const screen = await render();
    await screen.flip('Jefe de tienda activo');
    await screen.reply('GET', URL, JEFE);
    await screen.reply('POST', `${URL}/preview`, { affectedUsers: JEFE.users });
    await screen.write('textarea', 'Ya no se usa');
    await screen.press('Desactivar perfil');
    await TestBed.inject(Router).navigateByUrl(`/perfiles/${JEFE.id}`);
    await screen.reply('POST', `${URL}/deactivate`, { ...JEFE, active: false });
    expect(screen.refreshes()).toBe(1);
  });

  it('cancelar no deja el motivo ni el nombre para la siguiente vez', async () => {
    const screen = await render();
    const ask = async () => {
      await screen.flip('Jefe de tienda activo');
      await screen.reply('GET', URL, JEFE);
      await screen.reply('POST', `${URL}/preview`, { affectedUsers: JEFE.users });
    };
    await ask();
    await screen.write('textarea', 'Terminó la campaña');
    await screen.press('Cancelar');
    await ask();
    expect(screen.dialog().querySelector('textarea')?.value).toBe('');
    await screen.press('Cancelar');

    await screen.press('Crear perfil');
    await screen.write('input', 'Cajero de campaña');
    await screen.press('Cancelar');
    await screen.press('Crear perfil');
    expect(screen.dialog().querySelector('input')?.value).toBe('');
  });

  it('el perfil que administra no se apaga y dice por qué', async () => {
    const screen = await render();
    await screen.flip('Jefe de tienda activo');
    await screen.reply('GET', URL, { ...JEFE, administrator: true });
    expect(screen.dialog()).toBeNull();
    expect(screen.host().textContent).toContain('Jefe de tienda no se apaga');
  });

  it('quien solo puede mirar no ve crear ni puede apagar', async () => {
    const screen = await render(['profile:view']);
    expect(screen.button('Crear perfil')).toBeUndefined();
    expect(screen.toggle('Jefe de tienda activo').disabled).toBe(true);
  });
});

describe('Perfiles y permisos, un perfil', () => {
  async function render(profile: Partial<Profile> = {}, permissions?: readonly string[]) {
    const screen = await openScreen(`/perfiles/${JEFE.id}`, permissions);
    await screen.reply('GET', `${API}/permission-catalog`, CATALOG);
    await screen.reply('GET', URL, { ...JEFE, ...profile });
    return screen;
  }
  const PREVIEW = {
    gained: ['inventory:edit'],
    lost: [],
    limits: [],
    modules: [{ code: 'inventory', name: 'Inventario' }],
    affectedUsers: JEFE.users,
    usersNeedingCode: [],
    warnings: [],
  };

  it('abre el primer módulo al que entra, sin nada que guardar', async () => {
    const screen = await render();
    expect(screen.host().querySelector('h1')?.textContent).toBe('Jefe de tienda');
    expect(screen.host().querySelector('h2')?.textContent).toBe('Inventario');
    expect(screen.host().textContent).toContain('Activo, 2 usuarios');
    expect(screen.host().textContent).toContain('Sin cambios');
    expect(screen.button('Descartar').disabled).toBe(true);
    expect(screen.button('Revisar cambios').disabled).toBe(true);
  });

  it('CU-19-E13 y CU-19-E14 revisa, pide el motivo y guarda', async () => {
    const screen = await render();
    await screen.flip('Editar');
    expect(screen.host().textContent).toContain('1 cambio sin guardar');
    await screen.press('Revisar cambios');
    const asked = await screen.reply('POST', `${URL}/preview`, PREVIEW);
    expect(asked.body.permissions).toContain('inventory:edit');
    expect(screen.dialog().textContent).toContain('Cambios de Jefe de tienda');
    expect(screen.dialog().textContent).toContain('Hugo Salas y Patricia León');

    await screen.press('Guardar perfil');
    expect(screen.dialog().textContent).toContain('Escribe el motivo.');
    screen.http.expectNone({ method: 'PUT', url: URL });

    await screen.write('textarea', 'Registran sus ajustes');
    await screen.press('Guardar perfil');
    const permissions = [...JEFE.permissions, 'inventory:edit'];
    const sent = await screen.reply('PUT', URL, { ...JEFE, permissions }, '"8"');
    expect(sent.headers.get('If-Match')).toBe('"7"');
    expect(sent.body.reason).toBe('Registran sus ajustes');
    expect(screen.dialog()).toBeNull();
    // El aviso lo cuenta una vez (RNF-30); el pie vuelve a su estado normal
    expect(TestBed.inject(Toasts).current()?.text).toBe('Perfil Jefe de tienda guardado.');
    expect(screen.host().querySelector('footer')?.textContent).toContain('Sin cambios');
    expect(screen.toggle('Editar').checked).toBe(true);
    expect(screen.refreshes()).toBe(1);
  });

  it('cancelar la revisión devuelve el teclado a su botón', async () => {
    const screen = await render();
    await screen.flip('Editar');
    screen.button('Revisar cambios').focus();
    await screen.press('Revisar cambios');
    await screen.reply('POST', `${URL}/preview`, PREVIEW);
    await screen.press('Cancelar');
    expect(screen.dialog()).toBeNull();
    expect(document.activeElement).toBe(screen.button('Revisar cambios'));
  });

  it('CU-19-E15 descartar deja todo como estaba, sin llamar al servidor', async () => {
    const screen = await render();
    await screen.flip('Editar');
    await screen.press('Descartar');
    expect(screen.toggle('Editar').checked).toBe(false);
    expect(screen.host().textContent).toContain('Sin cambios');
    screen.http.verify();
  });

  it('tocar un nivel justo al cambiar de módulo no deja un nivel falso a la vista', async () => {
    const screen = await render();
    const module = (name: string) =>
      Array.from(screen.host().querySelectorAll('nav button')).find((b) =>
        b.textContent?.includes(name),
      ) as HTMLElement;
    const radio = (value: string) =>
      screen.host().querySelector(`input[type=radio][value=${value}]`) as HTMLInputElement;
    module('Catálogo').click();
    await screen.settle();
    // Los dos toques llegan antes de que la pantalla se dibuje otra vez
    module('Compras').click();
    radio('all').click();
    await screen.settle();
    expect(screen.host().querySelector('h2')?.textContent).toBe('Compras');
    expect(radio('none').checked).toBe(true);
    expect(module('Catálogo').textContent).toContain('Todo');
  });

  it('CU-19-E16 con un límite mal escrito, revisar lleva a corregirlo', async () => {
    const screen = await render();
    document.body.append(screen.host());
    const module = (name: string) =>
      Array.from(screen.host().querySelectorAll('nav button')).find((b) =>
        b.textContent?.includes(name),
      ) as HTMLElement;
    module('Ventas').click();
    await screen.settle();
    const field = () => screen.host().querySelector('[inputmode=numeric]') as HTMLInputElement;
    field().value = '101';
    field().dispatchEvent(new Event('input'));
    module('Inventario').click();
    await screen.settle();

    expect(screen.button('Revisar cambios').getAttribute('aria-disabled')).toBe('true');
    expect(screen.host().textContent).toContain('1 cambio sin guardar');
    await screen.press('Revisar cambios');
    expect(screen.host().querySelector('h2')?.textContent).toBe('Ventas');
    expect(document.activeElement).toBe(field());
    expect(screen.host().textContent).toContain('Escribe un número de 0 a 100.');
    screen.http.verify();
  });

  it('CU-19-E31 si otra persona guardó antes, dice quién y deja cargar su versión', async () => {
    const screen = await render();
    document.body.append(screen.host());
    await screen.flip('Editar');
    await screen.press('Revisar cambios');
    await screen.reply('POST', `${URL}/preview`, PREVIEW);
    await screen.write('textarea', 'Registran sus ajustes');
    await screen.press('Guardar perfil');
    await screen.fail('PUT', URL, 409, CONFLICT);
    expect(screen.dialog()).toBeNull();
    expect(screen.alert()).toContain('Beatriz Luna cambió este perfil a las 10:18.');
    expect(document.activeElement?.tagName).toBe('H1');
    // Lo que había cambiado sigue a la vista, pero ya no se puede guardar encima
    expect(screen.toggle('Editar').checked).toBe(true);
    expect(screen.button('Revisar cambios').disabled).toBe(true);
    await screen.press('Descartar');
    expect(screen.alert()).toContain('Beatriz Luna');

    await screen.press('Cargar su versión');
    await screen.reply('GET', `${API}/permission-catalog`, CATALOG);
    await screen.reply('GET', URL, { ...JEFE, permissions: ['inventory:view'] }, '"8"');
    expect(screen.alert()).toBeUndefined();
    expect(screen.toggle('Crear').checked).toBe(false);
    expect(screen.host().textContent).toContain('Sin cambios');

    await screen.flip('Editar');
    await screen.press('Revisar cambios');
    await screen.reply('POST', `${URL}/preview`, PREVIEW);
    await screen.write('textarea', 'Registran sus ajustes');
    await screen.press('Guardar perfil');
    const sent = await screen.reply('PUT', URL, JEFE, '"9"');
    expect(sent.headers.get('If-Match')).toBe('"8"');
  });

  it('CU-19-E31 lo mismo al apagarlo o encenderlo', async () => {
    const screen = await render();
    await screen.flip('Activo, 2 usuarios');
    await screen.reply('POST', `${URL}/preview`, { affectedUsers: JEFE.users });
    await screen.write('textarea', 'Ya no se usa');
    await screen.press('Desactivar perfil');
    await screen.fail('POST', `${URL}/deactivate`, 409, CONFLICT);
    expect(screen.dialog()).toBeNull();
    expect(screen.alert()).toContain('Beatriz Luna cambió este perfil a las 10:18.');

    await screen.press('Cargar su versión');
    await screen.reply('GET', `${API}/permission-catalog`, CATALOG);
    await screen.reply('GET', URL, { ...JEFE, active: false }, '"8"');
    await screen.flip('Apagado, 2 usuarios');
    await screen.fail('POST', `${URL}/activate`, 409, CONFLICT);
    expect(screen.alert()).toContain('Beatriz Luna cambió este perfil a las 10:18.');
  });

  it('CU-19-E31 si ya estaba apagado y con otros permisos, tampoco se guarda encima', async () => {
    const screen = await render();
    await screen.flip('Editar');
    await screen.flip('Activo, 2 usuarios');
    await screen.reply('POST', `${URL}/preview`, { affectedUsers: JEFE.users });
    await screen.write('textarea', 'Ya no se usa');
    await screen.press('Desactivar perfil');
    // El servidor no tiene nada que apagar: responde con la ficha de ahora, no con un choque
    await screen.reply(
      'POST',
      `${URL}/deactivate`,
      {
        ...JEFE,
        active: false,
        permissions: ['inventory:view'],
        lastChange: { byName: CONFLICT.changedBy, at: CONFLICT.changedAt },
      },
      '"9"',
    );
    expect(screen.alert()).toContain('Beatriz Luna cambió este perfil a las 10:18.');
    expect(screen.button('Revisar cambios').disabled).toBe(true);
  });

  it('salir mientras guarda no rompe nada', async () => {
    const screen = await render();
    await screen.flip('Editar');
    await screen.press('Revisar cambios');
    await screen.reply('POST', `${URL}/preview`, PREVIEW);
    await screen.write('textarea', 'Registran sus ajustes');
    await screen.press('Guardar perfil');
    await TestBed.inject(Router).navigateByUrl('/perfiles');
    await screen.reply('PUT', URL, JEFE, '"8"');
    expect(screen.host().querySelector('h1')?.textContent).toBe('Perfiles y permisos');
  });

  it('el perfil recién duplicado no dice que ya se guardó algo', async () => {
    const screen = await render();
    await screen.flip('Editar');
    await screen.press('Revisar cambios');
    await screen.reply('POST', `${URL}/preview`, PREVIEW);
    await screen.write('textarea', 'Registran sus ajustes');
    await screen.press('Guardar perfil');
    await screen.reply('PUT', URL, JEFE, '"8"');
    await screen.press('Duplicar');
    await screen.reply('GET', `${API}/profiles`, [ROW]);
    (screen.dialog().querySelector('[type=submit]') as HTMLElement).click();
    await screen.reply('POST', `${API}/profiles`, { ...JEFE, id: 'copia' });
    await screen.reply('GET', `${API}/permission-catalog`, CATALOG);
    await screen.reply('GET', `${API}/profiles/copia`, { ...JEFE, id: 'copia' });
    expect(screen.host().textContent).toContain('Sin cambios');
  });

  it('CU-19-E30 al encender la acción que choca, avisa y deja seguir', async () => {
    const screen = await render({ permissions: ['purchasing:view', 'purchasing:create'] });
    const care = () => screen.host().querySelector('ts-banner.attention')?.textContent?.trim();
    expect(care()).toBeUndefined();
    await screen.flip('Aprobar');
    expect(care()).toBe('Cuidado: la misma persona podrá crear y aprobar órdenes de compra.');
    await screen.press('Revisar cambios');
    const warnings = ['crear y aprobar órdenes de compra'];
    await screen.reply('POST', `${URL}/preview`, { ...PREVIEW, warnings });
    await screen.write('textarea', 'Tienda chica');
    await screen.press('Guardar perfil');
    const permissions = ['purchasing:view', 'purchasing:create', 'purchasing:approve'];
    const sent = await screen.reply('PUT', URL, { ...JEFE, permissions }, '"8"');
    expect(sent.body.permissions).toEqual(permissions);
    await screen.flip('Aprobar');
    expect(care()).toBeUndefined();
  });

  it('CU-19-E17 apagarlo desde aquí conserva los cambios sin guardar y su versión nueva', async () => {
    const screen = await render();
    await screen.flip('Editar');
    await screen.flip('Activo, 2 usuarios');
    await screen.reply('POST', `${URL}/preview`, { affectedUsers: JEFE.users });
    await screen.write('textarea', 'Ya no se usa');
    await screen.press('Desactivar perfil');
    await screen.reply('POST', `${URL}/deactivate`, { ...JEFE, active: false }, '"8"');
    expect(screen.toggle('Apagado, 2 usuarios').checked).toBe(false);
    expect(screen.toggle('Editar').checked).toBe(true);

    await screen.flip('Apagado, 2 usuarios');
    const back = await screen.reply('POST', `${URL}/activate`, JEFE, '"9"');
    expect(back.headers.get('If-Match')).toBe('"8"');
  });

  it('duplicar propone el nombre y lo copia', async () => {
    const screen = await render();
    await screen.press('Duplicar');
    await screen.reply('GET', `${API}/profiles`, [ROW]);
    expect((screen.dialog().querySelector('input') as HTMLInputElement).value).toBe(
      'Copia de Jefe de tienda',
    );
    (screen.dialog().querySelector('[type=submit]') as HTMLElement).click();
    const sent = screen.http.expectOne({ method: 'POST', url: `${API}/profiles` });
    expect(sent.request.body).toEqual({ name: 'Copia de Jefe de tienda', copyFromId: JEFE.id });
  });

  it('quien no puede cambiarlo solo lo mira', async () => {
    const blockedActions = (['EDIT', 'DEACTIVATE', 'DUPLICATE'] as const).map((action) => ({
      action,
      code: 'ADMINISTRATOR_ONLY',
    }));
    const screen = await render({ blockedActions, grantablePermissions: [] });
    expect(screen.host().textContent).toContain('Solo puedes mirarlo');
    expect(screen.toggle('Editar').disabled).toBe(true);
    expect(screen.toggle('Activo, 2 usuarios').disabled).toBe(true);
    for (const name of ['Duplicar', 'Descartar', 'Revisar cambios']) {
      expect(screen.button(name)).toBeUndefined();
    }
  });
});
