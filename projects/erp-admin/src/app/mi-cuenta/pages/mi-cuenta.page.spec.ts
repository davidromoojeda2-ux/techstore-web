import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Access, Browser, Session } from '@techstore/auth';
import texts from '@techstore/i18n';
import { Toasts } from '@techstore/ui';
import { MyAccount, MySession, NewClientNotice } from '../models';
import { MiCuentaPage } from './mi-cuenta.page';

// jsdom no trae showModal ni close: lo justo para la prueba
beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute('open');
  };
});

const API = 'http://localhost/api/me';
const KEYCLOAK = 'https://ingreso.test/realms/techstore';
const own = texts.account;
const errors = own.errors;

const accountOf = (connected: boolean, required = false): MyAccount => ({
  displayName: 'Marco Huamán',
  username: 'mhuaman',
  profiles: [{ name: 'Vendedor', allBranches: false, branches: ['Centro', 'San Isidro'] }],
  phone: { connected, required },
});
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const SESSIONS: readonly MySession[] = [
  { key: 'aqui', channel: 'WEB', client: 'Chrome en Windows', current: true },
  { key: 'edge', channel: 'WEB', client: 'Edge en Windows', current: false },
  { key: 'app', channel: 'APP', client: 'App del celular', current: false },
].map((session) => ({ ...session, lastUsedAt: minutesAgo(5) }) as MySession);
const noticeOf = (canAnswer: boolean, current = false): NewClientNotice => ({
  id: 'aviso-1',
  channel: 'WEB',
  client: 'Chrome en Android',
  occurredAt: minutesAgo(1),
  current,
  canAnswer,
});
const authorization = {
  branches: [
    { id: 'cen', limits: { discountPct: 5, voidAmount: 0, returnAmount: 0, poApprovalAmount: 0 } },
    { id: 'sis', limits: { discountPct: 15, voidAmount: 1500 } },
  ],
};

/** Lo que se lee: un botón que espera esconde su texto de siempre. */
const visibleText = (node: Element) =>
  [...node.querySelectorAll('span:not([hidden])')]
    .map((part) => part.textContent)
    .join('')
    .trim() || node.textContent?.trim();

describe('Mi cuenta', () => {
  const browser = { go: vi.fn() };
  const session = { close: vi.fn() };
  const notice = signal<NewClientNotice | null>(null);
  const renew = vi.fn(() => Promise.resolve());
  let http: HttpTestingController;

  beforeEach(() => {
    vi.resetAllMocks();
    notice.set(null);
  });
  afterEach(() => http.verify());

  async function render(
    account: MyAccount = accountOf(false),
    sessions: readonly MySession[] | null = SESSIONS,
    accountFails = false,
  ) {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClientTesting(),
        { provide: Browser, useValue: browser },
        { provide: Session, useValue: session },
        {
          provide: Access,
          useValue: {
            modules: () => [{ name: 'Ventas' }, { name: 'Inventario' }],
            authorization: () => ({ ...authorization, newClientNotice: notice() }),
            renew,
          },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(MiCuentaPage);
    const host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    const settle = async () => {
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();
    };
    const dialog = () => host.querySelector('dialog[open]');
    const screen = {
      host,
      dialog,
      settle,
      input: () => dialog()?.querySelector('input') as HTMLInputElement,
      toggle: () => host.querySelector('[role=switch]') as HTMLInputElement,
      problem: () => host.querySelector('ts-banner.failure')?.textContent?.trim() ?? null,
      question: () => host.querySelector('erp-new-client') as HTMLElement | null,
      rows: () =>
        [...host.querySelectorAll('erp-my-sessions li')].map((row) =>
          [...row.querySelectorAll('b, small')].map((part) => part.textContent?.trim()),
        ),
      fieldError: () => host.querySelector('.ts-form-field-error')?.textContent ?? null,
      button: (name: string) =>
        [...host.querySelectorAll('button')].find(
          (node) => (node.getAttribute('aria-label') ?? visibleText(node)) === name,
        ) as HTMLButtonElement,
      press: async (name: string) => {
        screen.button(name).click();
        await settle();
      },
      write: async (code: string) => {
        screen.input().value = code;
        screen.input().dispatchEvent(new Event('input'));
        await settle();
      },
      reply: async (method: string, path: string, body: object | null) => {
        const request = http.expectOne((r) => r.method === method && r.url === `${API}${path}`);
        request.flush(body, body ? {} : { status: 204, statusText: 'No Content' });
        await settle();
        return request.request;
      },
      fail: async (method: string, path: string, status: number, body: object) => {
        http
          .expectOne((r) => r.method === method && r.url === `${API}${path}`)
          .flush({ traceId: 't-1', ...body }, { status, statusText: 'Error' });
        await settle();
      },
    };
    await settle();
    if (accountFails) {
      await screen.fail('GET', '/account', 500, { code: 'INTERNAL_ERROR' });
    } else {
      await screen.reply('GET', '/account', account);
    }
    if (sessions) {
      await screen.reply('GET', '/sessions', { sessions });
    }
    return screen;
  }
  const invalid = (code: string) => ({
    code: 'VALIDATION_FAILED',
    errors: [{ field: 'code', code, message: '' }],
  });

  it('CU-08-E34 muestra perfiles, sucursales, módulos y el mayor de cada límite, sin el PIN', async () => {
    const { host } = await render();
    const mine = host.querySelector('erp-my-access')?.textContent ?? '';
    expect(mine).toContain('Marco Huamán');
    expect(mine).toContain('Vendedor');
    expect(mine).toContain('Centro y San Isidro');
    expect(mine).toContain('Ventas e Inventario');
    expect([...host.querySelectorAll('dl > div')].map((row) => row.textContent)).toEqual([
      'Descuento máximo15 %',
      'Anulación hastaS/ 1 500.00',
    ]);
    expect(host.querySelector('erp-my-access button, erp-my-access input')).toBeNull();
    expect(host.textContent).not.toContain('PIN');
  });

  it('CU-08-E35 «Cambiar contraseña» lleva a la página de ingreso y no se puede tocar otra vez', async () => {
    const screen = await render();
    await screen.press(own.signIn.changePassword);
    expect(screen.button(own.signIn.opening).disabled).toBe(true);
    await screen.reply('POST', '/password/start', { continueUrl: KEYCLOAK });
    expect(browser.go).toHaveBeenCalledExactlyOnceWith(KEYCLOAK);
    expect(screen.button(own.signIn.opening).disabled).toBe(true);
  });

  it('si el ingreso no responde lo dice y se puede reintentar', async () => {
    const screen = await render();
    await screen.press(own.signIn.changePassword);
    await screen.fail('POST', '/password/start', 503, { code: 'IDENTITY_PROVIDER_UNAVAILABLE' });
    expect(screen.problem()).toBe(errors.IDENTITY_PROVIDER_UNAVAILABLE);
    expect(browser.go).not.toHaveBeenCalled();
    expect(screen.button(own.signIn.changePassword).disabled).toBe(false);
  });

  it('CU-08-E38 cambiar de celular pide el código del que tiene y después sigue al ingreso', async () => {
    const screen = await render(accountOf(true));
    await screen.press(own.signIn.changePhone);
    expect(screen.dialog()?.querySelector('h2')?.textContent).toBe(own.changePhone.heading);
    expect(document.activeElement).toBe(screen.input());
    await screen.write('123 456');
    await screen.press(own.changePhone.submit);
    const sent = await screen.reply('POST', '/phone/start', { continueUrl: KEYCLOAK });
    expect(sent.body).toEqual({ code: '123456' });
    expect(browser.go).toHaveBeenCalledExactlyOnceWith(KEYCLOAK);
  });

  it('FR-033 sin los seis números no se envía: lo dice junto al campo', async () => {
    const screen = await render(accountOf(true));
    await screen.press(own.signIn.changePhone);
    await screen.write('123');
    expect(screen.button(own.changePhone.submit).getAttribute('aria-disabled')).toBe('true');
    await screen.press(own.changePhone.submit);
    expect(screen.fieldError()).toBe(errors.code);
    expect(document.activeElement).toBe(screen.input());
  });

  it('FR-033 un código incorrecto se dice junto al campo y se quita al escribir otro', async () => {
    const screen = await render(accountOf(true));
    await screen.press(own.signIn.changePhone);
    await screen.write('123456');
    await screen.press(own.changePhone.submit);
    await screen.fail('POST', '/phone/start', 422, invalid('PHONE_CODE_INVALID'));
    expect(screen.fieldError()).toBe(errors.PHONE_CODE_INVALID);
    expect(screen.problem()).toBeNull();
    expect(document.activeElement).toBe(screen.input());
    await screen.write('654321');
    expect(screen.fieldError()).toBeNull();
  });

  it.each(['ACCOUNT_LOCKED', 'CODE_CHECK_WAIT'] as const)(
    'con %s dice cuánto esperar, dentro de la ventana',
    async (code) => {
      const screen = await render(accountOf(true));
      await screen.press(own.signIn.changePhone);
      await screen.write('123456');
      await screen.press(own.changePhone.submit);
      await screen.fail('POST', '/phone/start', 429, { code });
      expect(screen.dialog()?.querySelector('ts-banner')?.textContent?.trim()).toBe(errors[code]);
    },
  );

  it('CU-08-E40 encender lleva a conectar el celular; el interruptor no cambia hasta entonces', async () => {
    const screen = await render();
    expect(screen.button(own.signIn.changePhone)).toBeUndefined();
    screen.toggle().click();
    await screen.settle();
    expect(screen.toggle().checked).toBe(false);
    const sent = await screen.reply('POST', '/phone/start', { continueUrl: KEYCLOAK });
    expect(sent.body).toEqual({});
    expect(browser.go).toHaveBeenCalledExactlyOnceWith(KEYCLOAK);
  });

  it('si otra ventana ya conectó un celular, lo dice y muestra la cuenta de ahora', async () => {
    const screen = await render();
    screen.toggle().click();
    await screen.settle();
    await screen.fail('POST', '/phone/start', 422, invalid('REQUIRED'));
    await screen.reply('GET', '/account', accountOf(true));
    expect(screen.problem()).toBe(errors.REQUIRED);
    expect(screen.button(own.signIn.changePhone)).toBeDefined();
  });

  it('CU-08-E40 apagar pide un código bueno; con él se apaga y lo cuenta', async () => {
    const screen = await render(accountOf(true));
    screen.toggle().click();
    await screen.settle();
    expect(screen.toggle().checked).toBe(true);
    expect(screen.dialog()?.querySelector('h2')?.textContent).toBe(own.turnOff.heading);
    await screen.write('123456');
    await screen.press(own.turnOff.submit);
    const sent = await screen.reply('POST', '/phone/disconnect', null);
    expect(sent.body).toEqual({ code: '123456' });
    await screen.reply('GET', '/account', accountOf(false));
    expect(screen.dialog()).toBeNull();
    expect(screen.toggle().checked).toBe(false);
    expect(TestBed.inject(Toasts).current()?.text).toBe(own.turnOff.done);
  });

  it('CU-08-E41 si su perfil lo exige, el interruptor está encendido y fijo', async () => {
    const screen = await render(accountOf(true, true));
    expect(screen.toggle().checked).toBe(true);
    expect(screen.toggle().disabled).toBe(true);
    const note = screen.toggle().getAttribute('aria-describedby');
    expect(screen.host.querySelector(`#${note}`)?.textContent).toBe(own.signIn.codeRequired);
  });

  it('CU-08-E41 si se lo empezaron a exigir con la pantalla abierta, no se apaga y queda fijo', async () => {
    const screen = await render(accountOf(true));
    screen.toggle().click();
    await screen.settle();
    await screen.write('123456');
    await screen.press(own.turnOff.submit);
    await screen.fail('POST', '/phone/disconnect', 409, { code: 'PHONE_REQUIRED' });
    await screen.reply('GET', '/account', accountOf(true, true));
    expect(screen.problem()).toBe(errors.PHONE_REQUIRED);
    expect(screen.toggle().disabled).toBe(true);
  });

  it('«Cancelar» y Escape cierran la ventana sin enviar nada', async () => {
    const screen = await render(accountOf(true));
    await screen.press(own.signIn.changePhone);
    await screen.press(own.codeForm.cancel);
    expect(screen.dialog()).toBeNull();
    await screen.press(own.signIn.changePhone);
    screen.dialog()?.dispatchEvent(new Event('cancel', { cancelable: true }));
    await screen.settle();
    expect(screen.dialog()).toBeNull();
  });

  describe('sesiones abiertas', () => {
    const { sessions } = own;

    it('CU-08-E50 muestra cada una con su último uso, y solo las otras se pueden cerrar', async () => {
      const screen = await render();
      expect(screen.rows().map(([client]) => client)).toEqual([
        'Chrome en Windows',
        'Edge en Windows',
        'App del celular',
      ]);
      expect(screen.rows()[0][1]).toBe(sessions.current);
      expect(screen.rows()[1][1]).toMatch(/^(Hoy|Ayer) a las \d\d:\d\d$/);
      expect(screen.button('Cerrar Chrome en Windows')).toBeUndefined();
      expect(screen.button('Cerrar Edge en Windows')).toBeDefined();
      expect(screen.button('Cerrar App del celular')).toBeDefined();
    });

    it('CU-08-E51 cerrar una la quita de la lista y el teclado pasa a la siguiente', async () => {
      const screen = await render();
      await screen.press('Cerrar Edge en Windows');
      expect(screen.button('Cerrar App del celular').disabled).toBe(true);
      await screen.reply('POST', '/sessions/edge/close', null);
      expect(screen.rows().map(([client]) => client)).toEqual([
        'Chrome en Windows',
        'App del celular',
      ]);
      expect(document.activeElement).toBe(screen.button('Cerrar App del celular'));
      expect(TestBed.inject(Toasts).current()?.text).toBe(sessions.closed);
      await screen.press('Cerrar App del celular');
      await screen.reply('POST', '/sessions/app/close', null);
      expect(document.activeElement?.textContent).toBe(sessions.title);
    });

    it('si esa sesión ya estaba cerrada, también sale de la lista', async () => {
      const screen = await render();
      await screen.press('Cerrar Edge en Windows');
      await screen.fail('POST', '/sessions/edge/close', 404, { code: 'SESSION_NOT_FOUND' });
      expect(screen.rows()).toHaveLength(2);
      expect(screen.problem()).toBeNull();
    });

    it('si no se pudo cerrar, sigue en la lista y lo dice ahí mismo', async () => {
      const screen = await render();
      await screen.press('Cerrar Edge en Windows');
      await screen.fail('POST', '/sessions/edge/close', 503, {
        code: 'IDENTITY_PROVIDER_UNAVAILABLE',
      });
      expect(screen.rows()).toHaveLength(3);
      expect(screen.host.querySelector('erp-my-sessions ts-banner')?.textContent?.trim()).toBe(
        errors.IDENTITY_PROVIDER_UNAVAILABLE,
      );
      expect(screen.button('Cerrar Edge en Windows').disabled).toBe(false);
    });

    it('si no se pueden cargar, lo dice sin quitar lo demás y se reintenta', async () => {
      notice.set(noticeOf(true));
      const screen = await render(accountOf(false), null);
      await screen.fail('GET', '/sessions', 503, { code: 'IDENTITY_PROVIDER_UNAVAILABLE' });
      expect(screen.button(own.signIn.changePassword)).toBeDefined();
      expect(screen.question()).not.toBeNull();
      expect(screen.rows()).toHaveLength(0);
      await screen.press(texts.failures.retry);
      await screen.reply('GET', '/sessions', { sessions: SESSIONS });
      expect(screen.rows()).toHaveLength(3);
    });

    it('CU-08-E61 no ofrece «Avisarme por correo»', async () => {
      const { host } = await render();
      expect(host.textContent).not.toMatch(/correo/i);
    });
  });

  describe('equipo nuevo', () => {
    const { newClient } = own;
    const yes = newClient.yes;
    const no = newClient.no;

    it('CU-08-E59 pregunta si fue ella, con el navegador y la hora', async () => {
      notice.set(noticeOf(true));
      const screen = await render();
      expect(screen.question()?.textContent).toContain('¿Entraste tú desde Chrome en Android?');
      expect(screen.question()?.textContent).toMatch(
        /Equipo nuevo, (hoy|ayer) \d\d\/\d\d a las \d\d:\d\d/,
      );
      // Iguales, para que nadie conteste «Sí» sin leer
      expect(screen.button(yes).className).toBe(screen.button(no).className);
    });

    it('sin aviso no pregunta nada', async () => {
      expect((await render()).question()).toBeNull();
    });

    it('CU-08-E60 «Sí, fui yo» quita el aviso y lo cuenta', async () => {
      notice.set(noticeOf(true));
      const screen = await render();
      renew.mockImplementation(() => Promise.resolve(notice.set(null)));
      await screen.press(yes);
      expect(screen.button(no).disabled).toBe(true);
      await screen.reply('POST', '/new-client-notices/aviso-1/confirm', null);
      expect(screen.question()).toBeNull();
      expect(TestBed.inject(Toasts).current()?.text).toBe(newClient.confirmed);
      expect(document.activeElement?.textContent).toBe(own.sessions.title);
    });

    it('CU-08-E59 «No fui yo» pide cambiar la contraseña; recién ahí avisa al servidor', async () => {
      notice.set(noticeOf(true));
      const screen = await render();
      await screen.press(no);
      expect(screen.dialog()?.querySelector('h2')?.textContent).toBe(newClient.reject.heading);
      // «Cambiar contraseña» también está en «Para entrar»
      screen.dialog()?.querySelector('button')?.click();
      await screen.settle();
      await screen.reply('POST', '/new-client-notices/aviso-1/reject', { continueUrl: KEYCLOAK });
      expect(browser.go).toHaveBeenCalledExactlyOnceWith(KEYCLOAK);
    });

    it('si cancela la ventana, el aviso sigue y no se envía nada', async () => {
      notice.set(noticeOf(true));
      const screen = await render();
      await screen.press(no);
      await screen.press(own.codeForm.cancel);
      expect(screen.dialog()).toBeNull();
      expect(screen.question()).not.toBeNull();
    });

    it.each([
      ['el equipo nuevo', true, 'Entraste desde este equipo nuevo'],
      ['otro que entró después', false, 'Entraron a tu cuenta desde Chrome en Android'],
    ])('CU-08-E60 desde %s no se puede responder', async (_, here, phrase) => {
      notice.set(noticeOf(false, here));
      const screen = await render();
      expect(screen.question()?.textContent).toContain(phrase);
      expect(screen.question()?.textContent).toContain(newClient.elsewhere);
      expect(screen.question()?.querySelector('button')).toBeNull();
    });

    it.each([
      [404, 'NOTICE_NOT_FOUND'],
      [403, 'NOTICE_NEEDS_KNOWN_CLIENT'],
    ] as const)('con %s %s lo dice y vuelve a preguntar al servidor', async (status, code) => {
      notice.set(noticeOf(true));
      const screen = await render();
      await screen.press(yes);
      await screen.fail('POST', '/new-client-notices/aviso-1/confirm', status, { code });
      expect(renew).toHaveBeenCalledOnce();
      expect(screen.problem()).toBe(errors[code]);
    });

    it('si el aviso llega con la pantalla abierta, también actualiza las sesiones', async () => {
      const screen = await render();
      notice.set(noticeOf(true));
      await screen.settle();
      await screen.reply('GET', '/sessions', { sessions: SESSIONS });
      expect(screen.question()).not.toBeNull();
    });

    it('si la cuenta no se pudo cargar, la pregunta se ve igual', async () => {
      notice.set(noticeOf(true));
      const screen = await render(undefined, null, true);
      await screen.reply('GET', '/sessions', { sessions: SESSIONS });
      expect(screen.question()).not.toBeNull();
    });
  });

  it('«Cerrar sesión» la cierra', async () => {
    const screen = await render();
    await screen.press(texts.session.close);
    expect(session.close).toHaveBeenCalledOnce();
  });
});
