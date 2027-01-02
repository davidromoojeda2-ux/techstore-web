import { TestBed } from '@angular/core/testing';
import texts from '@techstore/i18n';
import { fill, Toasts } from '@techstore/ui';
import { vi } from 'vitest';
import { DeviceDetail } from '../models';
import { CAJA_1, CAJA_3, dialogsInJsdom, pageOf, renderLoading, renderPage } from '../testing/page';

beforeAll(dialogsInJsdom);

const { panel, form, code: codeTexts, errors, arrived, words, empty } = texts.devices;
const toast = () => TestBed.inject(Toasts).current()?.text;
const CODE = () => ({
  id: 'caja3',
  code: 'K7M492QX',
  expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
});

describe('Dispositivos, la lista y la ficha', () => {
  it('CU-08-E3 muestra primero el que espera, con las mismas tres palabras en su ficha', async () => {
    const screen = await renderPage([CAJA_3, CAJA_1]);
    const rows = Array.from(screen.host.querySelectorAll('tbody tr'));
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringMatching(/Caja 3.*Centro.*22\/02 10:16.*Por aprobar/s),
      expect.stringMatching(/Caja 1.*Centro.*22\/02 10:19.*Activo/s),
    ]);
    await screen.press('Caja 3');
    await screen.reply('GET', '/devices/caja3', CAJA_3);
    const side = screen.host.querySelector('aside');
    expect(side?.textContent).toContain('nube papel tren');
    expect(side?.textContent).toContain('Samsung Galaxy Tab A9, Centro');
    expect(side?.textContent).toContain('Elena Paredes, 22/02 10:12');
  });

  it('CU-08-E4 aprobar lo dice y quita las palabras', async () => {
    const screen = await renderPage([CAJA_3]);
    await screen.press('Caja 3');
    await screen.reply('GET', '/devices/caja3', CAJA_3);
    await screen.press(panel.approve);
    const active = { ...CAJA_3, status: 'ACTIVE', words: null, allowedActions: [] };
    await screen.reply('POST', '/devices/caja3/approve', active);
    expect(toast()).toBe('Caja 3 de Centro ya puede usarse.');
    expect(screen.host.querySelector('aside')?.textContent).not.toContain('nube');
    expect(screen.button(panel.approve)).toBeUndefined();
  });

  it('CU-08-E5 rechazar lo deja sin acceso y dice cómo volver a usarlo', async () => {
    const screen = await renderPage([CAJA_3]);
    await screen.press('Caja 3');
    await screen.reply('GET', '/devices/caja3', CAJA_3);
    await screen.press(panel.reject);
    await screen.reply('POST', '/devices/caja3/reject', {
      ...CAJA_3,
      status: 'REJECTED',
      words: null,
      decided: { by: 'Elena Paredes', at: '2027-02-22T15:20:00Z' },
      allowedActions: [],
    });
    const side = screen.host.querySelector('aside');
    expect(side?.textContent).toContain('Sin acceso');
    expect(side?.textContent).toMatch(/Lo rechazó\s*Elena Paredes, 22\/02 10:20/);
    expect(side?.textContent).toContain(panel.again);
    expect(toast()).toBe('Caja 3 de Centro quedó sin acceso.');
  });

  it('CU-08-E10 sin los permisos no ofrece registrar ni aprobar', async () => {
    const screen = await renderPage([CAJA_3], { cen: ['device:view'] });
    expect(screen.button(texts.devices.create)).toBeUndefined();
    await screen.press('Caja 3');
    await screen.reply('GET', '/devices/caja3', { ...CAJA_3, allowedActions: [] });
    expect(screen.button(panel.approve)).toBeUndefined();
    expect(screen.button(panel.reject)).toBeUndefined();
    expect(screen.host.textContent).toContain(words.waiting);
  });

  it('si otra persona decidió antes, dice quién y muestra cómo quedó', async () => {
    const screen = await renderPage([CAJA_3]);
    await screen.press('Caja 3');
    await screen.reply('GET', '/devices/caja3', CAJA_3);
    await screen.press(panel.approve);
    await screen.fail('POST', '/devices/caja3/approve', 409, {
      code: 'DEVICE_ALREADY_DECIDED',
      changedBy: 'Omar Díaz',
      changedAt: '2027-02-22T15:20:00Z',
    });
    await screen.reply('GET', '/devices/caja3', { ...CAJA_3, status: 'REJECTED', words: null });
    const side = screen.host.querySelector('aside');
    expect(side?.textContent).toContain('Omar Díaz ya decidió sobre este equipo a las 10:20.');
    expect(side?.textContent).toContain('Sin acceso');
  });

  it('CU-08-E9 el celular de una persona se ve a su nombre', async () => {
    const phone: DeviceDetail = {
      ...CAJA_1,
      name: 'Moto azul',
      owner: { id: 'diego', name: 'Diego Ramos' },
    };
    const screen = await renderPage([{ ...phone, ownerName: 'Diego Ramos' }]);
    await screen.press('Moto azul, de Diego Ramos');
    await screen.reply('GET', '/devices/caja1', phone);
    expect(screen.host.querySelector('aside')?.textContent).toMatch(/De quién es\s*Diego Ramos/);
  });

  it('sin equipos invita a registrar el primero, con un solo botón', async () => {
    const screen = await renderPage([]);
    expect(screen.host.textContent).toContain(empty.heading);
    const buttons = Array.from(screen.host.querySelectorAll('button'));
    expect(buttons.map((node) => node.textContent?.trim())).toEqual([texts.devices.create]);
    await screen.press(texts.devices.create);
    expect(screen.dialog().textContent).toContain(form.submit);
  });

  it('sin equipos y sin permiso para registrar, solo explica', async () => {
    const screen = await renderPage([], { cen: ['device:view'] });
    expect(screen.host.textContent).toContain(empty.readOnly);
    expect(screen.host.querySelector('button')).toBeNull();
  });
});

describe('Dispositivos, el teclado cuando la lista vacía llega tarde', () => {
  async function focusRegister() {
    const screen = await renderLoading();
    screen.button(texts.devices.create).focus();
    return screen;
  }

  it('SC-010 al cerrar la ventana con Esc, el foco queda en el botón que se ve', async () => {
    const screen = await focusRegister();
    await screen.press(texts.devices.create);
    // Al abrirse, el navegador deja el foco en la ventana misma
    screen.dialog().tabIndex = -1;
    screen.dialog().focus();
    await screen.reply('GET', '/devices', pageOf([]));
    expect(document.activeElement).toBe(screen.dialog());
    screen.dialog().dispatchEvent(new Event('cancel', { cancelable: true }));
    await screen.settle();
    expect(screen.dialog()).toBeNull();
    expect(document.activeElement).toBe(screen.button(texts.devices.create));
  });

  it('SC-010 sin abrir la ventana, el foco pasa al botón que se ve', async () => {
    const screen = await focusRegister();
    await screen.reply('GET', '/devices', pageOf([]));
    expect(document.activeElement).toBe(screen.button(texts.devices.create));
  });

  it('si nadie usaba el teclado, no toma el foco', async () => {
    const screen = await renderLoading();
    await screen.reply('GET', '/devices', pageOf([]));
    expect(document.activeElement).toBe(document.body);
  });
});

describe('Dispositivos, mientras la ficha espera al servidor', () => {
  const CAJA_4 = { ...CAJA_3, id: 'caja4', name: 'Caja 4' };
  const APPROVED = { ...CAJA_3, status: 'ACTIVE', words: null, allowedActions: [] };
  async function approveSlowly() {
    const screen = await renderPage([CAJA_3, CAJA_4]);
    await screen.press('Caja 3');
    await screen.reply('GET', '/devices/caja3', CAJA_3);
    await screen.press(panel.approve);
    return screen;
  }

  it('la respuesta no cierra el formulario que se abrió después', async () => {
    const screen = await approveSlowly();
    await screen.press(texts.devices.create);
    await screen.fill(form.name, 'Caja 9');
    await screen.reply('POST', '/devices/caja3/approve', APPROVED);
    expect(screen.field(form.name).value).toBe('Caja 9');
    expect(toast()).toBe('Caja 3 de Centro ya puede usarse.');
  });

  it('la respuesta no cierra el código, que se ve una sola vez', async () => {
    const screen = await approveSlowly();
    await screen.press(texts.devices.create);
    await screen.fill(form.branch, 'cen');
    await screen.fill(form.name, 'Caja 9');
    await screen.press(form.submit);
    await screen.reply('POST', '/device-codes', { ...CODE(), id: 'caja9' });
    await screen.reply('POST', '/devices/caja3/approve', APPROVED);
    expect(screen.dialog().textContent).toContain('K7M4 92QX');
  });

  it('el formulario se puede cancelar', async () => {
    const screen = await approveSlowly();
    await screen.press(texts.devices.create);
    await screen.press(form.cancel);
    expect(screen.dialog()).toBeNull();
  });

  it('la ficha de otro equipo no dice que se está aprobando', async () => {
    const screen = await approveSlowly();
    await screen.press('Caja 4');
    await screen.reply('GET', '/devices/caja4', CAJA_4);
    expect(screen.button(panel.approve).disabled).toBe(true);
    expect(screen.host.querySelector('aside')?.textContent).not.toContain(panel.approving);
  });
});

describe('Dispositivos, registrar un equipo', () => {
  async function openForm(...args: Parameters<typeof renderPage>) {
    const screen = await renderPage(...args);
    await screen.press(texts.devices.create);
    return screen;
  }
  async function openCode() {
    const screen = await openForm([CAJA_1]);
    await screen.fill(form.branch, 'cen');
    await screen.fill(form.name, 'Caja 3');
    await screen.press(form.submit);
    await screen.reply('POST', '/device-codes', CODE());
    return screen;
  }

  it('CU-08-E1 entrega el código en dos grupos, con su cuadro y la hora en que vence', async () => {
    const screen = await openForm([CAJA_1]);
    await screen.fill(form.branch, 'cen');
    await screen.fill(form.name, '  Caja 3 ');
    await screen.press(form.submit);
    const code = CODE();
    const sent = await screen.reply('POST', '/device-codes', code);
    expect(sent.body).toEqual({ branchId: 'cen', use: 'CAJA', name: 'Caja 3' });
    const dialog = screen.dialog();
    expect(dialog.querySelector('h2')?.textContent).toBe('Código para Caja 3 de Centro');
    expect(dialog.textContent).toContain('K7M4 92QX');
    expect(dialog.querySelector('[role=img]')?.getAttribute('aria-label')).toBe(codeTexts.qr);
    const time = new Date(code.expiresAt).toLocaleTimeString('es-PE', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'America/Lima',
    });
    expect(dialog.textContent).toContain(`Vence a las ${time}`);
  });

  it('CU-08-E2 el nombre repetido se señala en su campo hasta que se cambia', async () => {
    const screen = await openForm([CAJA_1]);
    await screen.fill(form.branch, 'cen');
    await screen.fill(form.name, 'caja 1');
    await screen.press(form.submit);
    await screen.fail('POST', '/device-codes', 409, { code: 'DEVICE_NAME_TAKEN' });
    expect(screen.errorOf(form.name)).toBe('Ya hay un equipo con ese nombre en Centro.');
    expect(screen.button(form.submit).getAttribute('aria-disabled')).toBe('true');
    expect(screen.dialog().textContent).not.toContain('Vence');
    // En San Isidro sí puede usarlo
    await screen.fill(form.branch, 'sis');
    expect(screen.errorOf(form.name)).toBeNull();
    expect(screen.button(form.submit).getAttribute('aria-disabled')).toBeNull();
  });

  it('FR-033 el botón espera a que todo esté completo y, al tocarlo, dice qué falta', async () => {
    const screen = await openForm([CAJA_1]);
    expect(screen.button(form.submit).getAttribute('aria-disabled')).toBe('true');
    expect(screen.errorOf(form.name)).toBeNull();
    await screen.press(form.submit);
    screen.http.expectNone({ method: 'POST' });
    expect(screen.errorOf(form.branch)).toBe(errors.branchId);
    expect(screen.errorOf(form.name)).toBe(errors.name);
    expect(document.activeElement).toBe(screen.field(form.branch));
  });

  it('CU-08-E9 pide de quién es el celular y propone su nombre', async () => {
    const screen = await openForm([CAJA_1]);
    await screen.fill(form.branch, 'cen');
    await screen.fill(form.use, 'CELULAR');
    const asked = await screen.reply('GET', '/device-owners', {
      items: [{ id: 'diego', name: 'Diego Ramos' }],
    });
    expect(asked.params.get('branchId')).toBe('cen');
    await screen.press(form.submit);
    expect(screen.errorOf(form.owner)).toBe(errors.ownerId);
    await screen.fill(form.owner, 'diego');
    expect(screen.field(form.name).value).toBe('Celular de Diego Ramos');
    await screen.press(form.submit);
    expect(screen.request('POST', '/device-codes').request.body).toEqual({
      branchId: 'cen',
      use: 'CELULAR',
      name: 'Celular de Diego Ramos',
      ownerId: 'diego',
    });
  });

  it('CU-08-E9 al cambiar de sucursal vuelve a elegir a la persona', async () => {
    const screen = await openForm([CAJA_1]);
    await screen.fill(form.branch, 'cen');
    await screen.fill(form.use, 'CELULAR');
    await screen.reply('GET', '/device-owners', { items: [{ id: 'diego', name: 'Diego Ramos' }] });
    await screen.fill(form.owner, 'diego');
    await screen.fill(form.branch, 'sis');
    await screen.reply('GET', '/device-owners', { items: [{ id: 'ana', name: 'Ana Torres' }] });
    expect(screen.field(form.owner).value).toBe('');
    expect(screen.field(form.name).value).toBe('');
  });

  describe('CU-08-E9 con muchas personas en la sucursal', () => {
    const people = Array.from({ length: 20 }, (_, n) => ({ id: `p${n}`, name: `Persona ${n}` }));
    const typed = () => new Promise((resolve) => setTimeout(resolve, 350));
    async function openMany() {
      const screen = await openForm([CAJA_1]);
      await screen.fill(form.branch, 'cen');
      await screen.fill(form.use, 'CELULAR');
      await screen.reply('GET', '/device-owners', { items: people });
      return screen;
    }

    it('borrar la búsqueda no quita el buscador ni el foco', async () => {
      const screen = await openMany();
      screen.field(form.ownerSearch).focus();
      await screen.fill(form.ownerSearch, 'die');
      await typed();
      await screen.reply('GET', '/device-owners', { items: [{ id: 'diego', name: 'Diego' }] });
      await screen.fill(form.ownerSearch, '');
      await typed();
      await screen.settle();
      expect(screen.field(form.ownerSearch)).not.toBeNull();
      expect(document.activeElement).toBe(screen.field(form.ownerSearch));
    });

    it('sin sucursal no ofrece a las personas de la anterior', async () => {
      const screen = await openMany();
      await screen.fill(form.branch, '');
      expect(screen.host.textContent).not.toContain(form.ownerSearch);
      expect(screen.field(form.owner).options).toHaveLength(1);
    });
  });

  it('CU-08-E10 solo ofrece las sucursales donde puede registrar', async () => {
    const screen = await openForm([CAJA_1], {
      cen: ['device:view'],
      sis: ['device:view', 'device:create'],
    });
    const options = Array.from(screen.field(form.branch).options);
    expect(options.map((option) => option.value).filter(Boolean)).toEqual(['sis']);
    // Con una sola, ya viene elegida
    expect(screen.field(form.branch).value).toBe('sis');
  });

  it('SC-010 el foco pasa al código, y sigue en la ventana si no se pudo anular', async () => {
    const screen = await openCode();
    const focused = () => document.activeElement?.textContent?.trim();
    expect(focused()).toBe(codeTexts.message);
    screen.button(codeTexts.cancel).focus();
    await screen.press(codeTexts.cancel);
    await screen.fail('POST', '/device-codes/caja3/cancel', 503, { code: 'X' });
    expect(screen.dialog().contains(document.activeElement)).toBe(true);
  });

  it('al generar otro deja de mirar el anterior, que ya no puede cerrar la ventana', async () => {
    const screen = await openForm([CAJA_1]);
    await screen.fill(form.branch, 'cen');
    await screen.fill(form.name, 'Caja 3');
    await screen.press(form.submit);
    const expiresAt = new Date(Date.now() - 1).toISOString();
    await screen.reply('POST', '/device-codes', { ...CODE(), expiresAt });
    document.dispatchEvent(new Event('visibilitychange'));
    const lists = screen.http.match((r) => r.url.endsWith('/devices'));
    await screen.press(codeTexts.again);
    const out = { ...CAJA_3, status: 'REJECTED' as const, words: null };
    lists.filter((r) => !r.cancelled).forEach((r) => r.flush(pageOf([out])));
    await screen.settle();
    screen.http.expectNone((r) => r.url.endsWith('/devices/caja3'));
    await screen.reply('POST', '/device-codes', { ...CODE(), id: 'otro', code: 'P3RT7WY9' });
    expect(screen.dialog().textContent).toContain('P3RT 7WY9');
  });

  it('anular el código lo dice y cierra la ventana', async () => {
    const screen = await openCode();
    await screen.press(codeTexts.cancel);
    await screen.reply('POST', '/device-codes/caja3/cancel', {});
    expect(screen.dialog()).toBeNull();
    expect(toast()).toBe('Código de Caja 3 anulado.');
  });

  describe('mientras el código está a la vista', () => {
    beforeEach(() => {
      vi.useFakeTimers({
        now: new Date('2027-02-22T15:18:00Z'),
        toFake: ['Date', 'setInterval', 'clearInterval'],
      });
    });
    afterEach(() => vi.useRealTimers());

    it('vencido, ofrece generar otro con los mismos datos', async () => {
      const screen = await openCode();
      vi.advanceTimersByTime(15 * 60_000);
      await screen.settle();
      const dialog = screen.dialog();
      expect(dialog.textContent).toContain('El código venció a las 10:33.');
      expect(document.activeElement?.textContent).toContain('El código venció');
      expect(dialog.textContent).not.toContain('K7M4');
      expect(dialog.querySelector('[role=img]')).toBeNull();
      await screen.press(codeTexts.again);
      const sent = await screen.reply('POST', '/device-codes', { ...CODE(), code: 'P3RT7WY9' });
      expect(sent.body).toEqual({ branchId: 'cen', use: 'CAJA', name: 'Caja 3' });
      expect(screen.dialog().textContent).toContain('P3RT 7WY9');
    });
  });

  it('si al generar otro el nombre ya se usó, lo dice con su sucursal', async () => {
    const screen = await openForm([CAJA_1]);
    await screen.fill(form.branch, 'cen');
    await screen.fill(form.name, 'Caja 3');
    await screen.press(form.submit);
    await screen.reply('POST', '/device-codes', {
      ...CODE(),
      expiresAt: new Date(Date.now() - 1).toISOString(),
    });
    await screen.press(codeTexts.again);
    await screen.fail('POST', '/device-codes', 409, { code: 'DEVICE_NAME_TAKEN' });
    expect(screen.dialog().querySelector('[role=alert]')?.textContent).toContain(
      'Ya hay un equipo con ese nombre en Centro.',
    );
  });

  describe('cuando un equipo usa el código', () => {
    async function openArrived(device: DeviceDetail = CAJA_3) {
      const screen = await openCode();
      // Volver a la pestaña mira al momento, sin esperar los 5 segundos
      document.dispatchEvent(new Event('visibilitychange'));
      const lists = screen.http.match((r) => r.url.endsWith('/devices'));
      lists.forEach((request) => request.flush(pageOf([device, CAJA_1])));
      await screen.settle();
      await screen.reply('GET', '/devices/caja3', device);
      await screen.reply('GET', '/devices', pageOf([device, CAJA_1]));
      return screen;
    }

    it('CU-08-E3 la ventana pasa sola a las tres palabras, sin dejar el foco en aprobar', async () => {
      const screen = await openArrived();
      const dialog = screen.dialog();
      expect(dialog.querySelector('h2')?.textContent).toBe('Caja 3 de Centro ya usó el código');
      expect(dialog.textContent).toContain('nube papel tren');
      expect(dialog.textContent).not.toContain('K7M4');
      expect(dialog.contains(document.activeElement)).toBe(true);
      expect(document.activeElement?.tagName).not.toBe('BUTTON');
    });

    it('CU-08-E4 si son iguales, se aprueba ahí mismo', async () => {
      const screen = await openArrived();
      await screen.press(arrived.approve);
      await screen.reply('POST', '/devices/caja3/approve', {
        ...CAJA_3,
        status: 'ACTIVE',
        words: null,
        allowedActions: [],
      });
      expect(screen.dialog()).toBeNull();
      expect(toast()).toBe('Caja 3 de Centro ya puede usarse.');
    });

    it('si otra persona ya lo aprobó, no pide comparar palabras: cierra y muestra la ficha', async () => {
      const screen = await openArrived({
        ...CAJA_3,
        status: 'ACTIVE',
        words: null,
        allowedActions: [],
      });
      expect(screen.dialog()).toBeNull();
      const side = screen.host.querySelector('aside');
      expect(side?.textContent).toContain('Caja 3');
      expect(side?.textContent).toContain('Activo');
    });

    it('si no se pudo aprobar, la ventana sigue abierta y lo dice', async () => {
      const screen = await openArrived();
      await screen.press(arrived.approve);
      await screen.fail('POST', '/devices/caja3/approve', 503, { code: 'X' });
      expect(screen.dialog().querySelector('[role=alert]')?.textContent?.trim()).toBe(
        fill(errors.unexpected, { code: 't' }),
      );
    });

    it('CU-08-E10 quien no puede aprobar ve las palabras y sabe que falta otra persona', async () => {
      const screen = await openArrived({ ...CAJA_3, allowedActions: [] });
      expect(screen.dialog().textContent).toContain('nube papel tren');
      expect(screen.dialog().textContent).toContain(words.waiting);
      expect(screen.button(arrived.approve)).toBeUndefined();
      await screen.press(codeTexts.close);
      expect(screen.dialog()).toBeNull();
    });
  });
});
