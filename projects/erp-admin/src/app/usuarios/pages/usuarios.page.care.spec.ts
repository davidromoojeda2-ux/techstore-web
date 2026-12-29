import { TestBed } from '@angular/core/testing';
import texts from '@techstore/i18n';
import { Toasts } from '@techstore/ui';
import { UserDetail } from '../models';
import { API, dialogsInJsdom, ELENA, profile, renderPage } from '../testing/page';

beforeAll(dialogsInJsdom);

const URL = `${API}/users/jorge`;
const JORGE: UserDetail = {
  id: 'jorge',
  displayName: 'Jorge Ramos',
  username: 'jramos',
  status: 'ACTIVE',
  lock: null,
  phoneConnected: true,
  sessions: [
    { channel: 'WEB', client: 'Chrome en Windows', startedAt: '2027-02-22T13:05:00Z' },
    { channel: 'APP', client: 'App del celular', startedAt: '2027-02-22T12:40:00Z' },
  ],
  profiles: [profile('comprador', 'Comprador')],
  modules: [],
  allowedActions: ['EDIT_DATA', 'GIVE_PASSWORD', 'REMOVE_PHONE', 'CLOSE_SESSIONS', 'DEACTIVATE'],
};
const LOCKED: UserDetail = {
  ...JORGE,
  status: 'LOCKED',
  lock: { since: '2027-02-22T15:12:00Z', until: '2027-02-22T15:27:00Z' },
  allowedActions: [...JORGE.allowedActions, 'UNLOCK'],
};
const INACTIVE: UserDetail = {
  ...JORGE,
  status: 'INACTIVE',
  sessions: [],
  allowedActions: ['EDIT_DATA', 'REACTIVATE'],
};
const PASSWORD = { temporaryPassword: 'cable-mesa-74-lima', expiresAt: '2027-02-23T15:20:00Z' };
const PAGE = { items: [JORGE], page: 0, size: 12, total: 1 };
const CONFLICT = {
  code: 'USER_VERSION_CONFLICT',
  changedBy: 'Beatriz Luna',
  changedAt: '2027-01-20T15:18:00Z',
};
const { panel, passwordDialog, phoneDialog, deactivateDialog, created, errors, form } = texts.users;

type Screen = Awaited<ReturnType<typeof renderPage>>;
const aside = (screen: Screen) => screen.host.querySelector('aside') as HTMLElement;
const toast = () => TestBed.inject(Toasts).current()?.text;
const account = (screen: Screen) =>
  aside(screen).querySelector('input[role=switch]') as HTMLInputElement | null;
const toggle = async (screen: Screen) => {
  account(screen)?.click();
  await screen.settle();
};
const list = (screen: Screen) => screen.reply('GET', `${API}/users`, PAGE);

describe('Usuarios, cuidar las cuentas (CU-19 historia 6)', () => {
  it('solo ofrece lo que el servidor permite con esa persona (CU-19-E44)', async () => {
    const screen = await renderPage({ ...JORGE, allowedActions: [] });
    expect(account(screen)).toBeNull();
    for (const name of [panel.givePassword, panel.changedPhone, panel.closeSessions]) {
      expect(screen.button(name)).toBeUndefined();
    }
    expect(aside(screen).textContent).toContain('2 sesiones abiertas');
  });

  it('sin datos de la cuenta, no dice nada de sus sesiones (FR-034)', async () => {
    const screen = await renderPage({ ...ELENA, username: undefined, status: undefined });
    expect(aside(screen).textContent).not.toContain('esiones abiertas');
  });

  describe('bloqueo', () => {
    it('CU-19-E39 dice desde qué hora y hasta cuándo, y al desbloquear lo avisa', async () => {
      const screen = await renderPage(LOCKED);
      expect(aside(screen).textContent).toContain('se desbloquea a las 10:27');
      expect(aside(screen).textContent).toContain('10:12');
      screen.button(panel.unlock).focus();
      await screen.press(panel.unlock);
      expect(toast()).toBeUndefined();
      await screen.reply('POST', `${URL}/unlock`, JORGE, '"8"');
      await list(screen);
      expect(screen.button(panel.unlock)).toBeUndefined();
      expect(toast()).toBe('Jorge Ramos ya puede entrar.');
      // El botón ya no está: el teclado sigue en la ficha
      expect(document.activeElement?.textContent?.trim()).toBe('Jorge Ramos');
    });

    it('quien no puede desbloquear ve la hora, sin el botón', async () => {
      const screen = await renderPage({ ...LOCKED, allowedActions: [] });
      expect(aside(screen).textContent).toContain('se desbloquea a las 10:27');
      expect(screen.button(panel.unlock)).toBeUndefined();
    });

    it('si no se pudo, lo dice en la ficha y deja intentarlo otra vez', async () => {
      const screen = await renderPage(LOCKED);
      await screen.press(panel.unlock);
      await screen.fail('POST', `${URL}/unlock`, 503, { code: 'IDENTITY_PROVIDER_UNAVAILABLE' });
      expect(aside(screen).querySelector('[role=alert]')?.textContent).toContain(
        errors.IDENTITY_PROVIDER_UNAVAILABLE,
      );
      expect(toast()).toBeUndefined();
      await screen.press(panel.unlock);
      expect(aside(screen).querySelector('[role=alert]')).toBeNull();
    });

    it('mientras espera, lo demás de la ficha queda apagado: nadie pisa lo de otra persona (FR-030)', async () => {
      const screen = await renderPage({
        ...LOCKED,
        allowedActions: ['ASSIGN', ...LOCKED.allowedActions],
      });
      const others = [panel.assign, panel.givePassword, panel.changedPhone, panel.editData];
      await screen.press(panel.unlock);
      for (const name of others) {
        expect(screen.button(name).disabled, name).toBe(true);
      }
      expect(account(screen)?.disabled).toBe(true);
      expect(screen.button(panel.closeSessions).disabled).toBe(true);
      await screen.reply(
        'POST',
        `${URL}/unlock`,
        { ...JORGE, allowedActions: LOCKED.allowedActions },
        '"8"',
      );
      await list(screen);
      expect(screen.button(panel.givePassword).disabled).toBe(false);
    });

    it('un error anterior se quita al hacer otra cosa', async () => {
      const screen = await renderPage(LOCKED);
      await screen.press(panel.unlock);
      await screen.fail('POST', `${URL}/unlock`, 503, { code: 'IDENTITY_PROVIDER_UNAVAILABLE' });
      await screen.press(panel.changedPhone);
      await screen.press(form.cancel);
      expect(aside(screen).querySelector('[role=alert]')).toBeNull();
    });

    it('el error de una persona no sale en la ficha de otra', async () => {
      const screen = await renderPage(LOCKED);
      await screen.press(panel.unlock);
      await screen.fail('POST', `${URL}/unlock`, 503, { code: 'IDENTITY_PROVIDER_UNAVAILABLE' });
      await screen.press('Jorge Ramos');
      await screen.reply('GET', URL, { ...LOCKED, id: 'otra' });
      expect(aside(screen).querySelector('[role=alert]')).toBeNull();
    });
  });

  it('CU-19-E41 cierra todas sus sesiones y lo avisa', async () => {
    const screen = await renderPage(JORGE);
    expect(aside(screen).textContent).toContain('Chrome en Windows, 22/02 a las 08:05');
    await screen.press(panel.closeSessions);
    await screen.reply('POST', `${URL}/close-sessions`, { ...JORGE, sessions: [] }, '"8"');
    await list(screen);
    expect(aside(screen).textContent).toContain(panel.noSessions);
    expect(screen.button(panel.closeSessions)).toBeUndefined();
    expect(toast()).toBe('Sesiones de Jorge Ramos cerradas.');
  });

  describe('contraseña', () => {
    it('CU-19-E40 la da con un toque y se ve una sola vez', async () => {
      const screen = await renderPage(JORGE);
      await screen.press(panel.givePassword);
      expect(screen.dialog().textContent).toContain('Contraseña de Jorge Ramos');
      expect(screen.dialog().querySelector('ts-loading')).not.toBeNull();
      // Mientras espera no se cierra: la contraseña se perdería
      screen.dialog().dispatchEvent(new Event('cancel', { cancelable: true }));
      await screen.settle();
      expect(screen.dialog()).not.toBeNull();

      await screen.reply(
        'POST',
        `${URL}/temporary-password`,
        { user: { ...JORGE, sessions: [] }, ...PASSWORD },
        '"8"',
      );
      await list(screen);
      expect(screen.dialog().textContent).toContain('cable-mesa-74-lima');
      expect(screen.dialog().textContent).toContain(created.message);
      // El lector de pantalla se entera de que ya llegó
      expect(document.activeElement?.textContent).toContain(created.message);
      await screen.press(created.done);
      expect(screen.dialog()).toBeNull();
      expect(screen.host.textContent).not.toContain('cable-mesa-74-lima');
    });

    it('si falla, la ventana lo explica y no muestra ninguna', async () => {
      const screen = await renderPage(JORGE);
      await screen.press(panel.givePassword);
      await screen.fail('POST', `${URL}/temporary-password`, 403, { code: 'SENSITIVE_ACCOUNT' });
      expect(screen.dialog().querySelector('[role=alert]')?.textContent).toContain(
        errors.SENSITIVE_ACCOUNT,
      );
      expect(screen.dialog().querySelector('ts-secret-box')).toBeNull();
      await screen.press(created.close);
      expect(screen.dialog()).toBeNull();
    });
  });

  describe('celular', () => {
    const confirm = async (screen: Screen) => {
      (screen.dialog().querySelector('input[role=switch]') as HTMLElement).click();
      await screen.settle();
    };

    it('CU-19-E36 pide comprobar que es la persona y un motivo antes de quitarlo', async () => {
      const screen = await renderPage(JORGE);
      await screen.press(panel.changedPhone);
      expect(screen.dialog().textContent).toContain('Jorge Ramos cambió de celular');
      await screen.press(phoneDialog.submit);
      screen.http.expectNone(`${URL}/remove-phone`);
      expect(screen.dialog().textContent).toContain(errors.identityChecked);
      expect(screen.dialog().textContent).toContain(errors.reason);
      expect(document.activeElement).toBe(screen.dialog().querySelector('input[role=switch]'));
      await screen.write('textarea', 'Perdió su celular');
      await screen.press(phoneDialog.submit);
      screen.http.expectNone(`${URL}/remove-phone`);

      await confirm(screen);
      expect(screen.dialog().textContent).not.toContain(errors.identityChecked);
      await screen.press(phoneDialog.submit);
      const sent = await screen.reply(
        'POST',
        `${URL}/remove-phone`,
        { ...JORGE, phoneConnected: false, allowedActions: ['EDIT_DATA'] },
        '"8"',
      );
      await list(screen);
      expect(sent.body).toEqual({ identityChecked: true, reason: 'Perdió su celular' });
      expect(screen.dialog()).toBeNull();
      expect(screen.button(panel.changedPhone)).toBeUndefined();
      expect(toast()).toBe('Celular de Jorge Ramos quitado.');
    });

    it('si ya no tenía celular, lo explica', async () => {
      const screen = await renderPage(JORGE);
      await screen.press(panel.changedPhone);
      await confirm(screen);
      await screen.write('textarea', 'Perdió su celular');
      await screen.press(phoneDialog.submit);
      await screen.fail('POST', `${URL}/remove-phone`, 409, { code: 'PHONE_NOT_CONNECTED' });
      expect(screen.dialog().querySelector('[role=alert]')?.textContent).toContain(
        errors.PHONE_NOT_CONNECTED,
      );
    });
  });

  describe('baja y reactivación', () => {
    async function askDeactivate() {
      const screen = await renderPage(JORGE);
      await toggle(screen);
      return screen;
    }

    it('CU-19-E42 apagar la cuenta pide el motivo; el interruptor espera', async () => {
      const screen = await askDeactivate();
      expect(account(screen)?.checked).toBe(true);
      expect(screen.dialog().textContent).toContain('Dar de baja a Jorge Ramos');
      await screen.press(deactivateDialog.submit);
      screen.http.expectNone(`${URL}/deactivate`);
      expect(screen.dialog().textContent).toContain(errors.reason);

      await screen.write('textarea', 'Dejó la empresa');
      await screen.press(deactivateDialog.submit);
      const sent = await screen.reply('POST', `${URL}/deactivate`, INACTIVE, '"8"');
      await list(screen);
      expect(sent.body).toEqual({ reason: 'Dejó la empresa' });
      expect(sent.headers.get('If-Match')).toBe('"7"');
      expect(screen.dialog()).toBeNull();
      expect(account(screen)?.checked).toBe(false);
      expect(toast()).toBe('Jorge Ramos quedó de baja.');
    });

    it('cancelar la deja activa', async () => {
      const screen = await askDeactivate();
      await screen.press(form.cancel);
      expect(screen.dialog()).toBeNull();
      expect(account(screen)?.checked).toBe(true);
    });

    it.each([
      ['CU-19-E27', 409, 'LAST_ADMINISTRATOR', errors.LAST_ADMINISTRATOR],
      ['FR-027', 403, 'OWN_ACCOUNT', errors.ownAccount],
    ])('%s si el servidor lo rechaza, dice por qué', async (_, status, code, text) => {
      const screen = await askDeactivate();
      await screen.write('textarea', 'Dejó la empresa');
      await screen.press(deactivateDialog.submit);
      await screen.fail('POST', `${URL}/deactivate`, status, { code });
      expect(screen.dialog().querySelector('[role=alert]')?.textContent).toContain(text);
    });

    it('RNF-29 un motivo que el servidor no acepta se marca en su campo', async () => {
      const screen = await askDeactivate();
      await screen.write('textarea', 'x');
      await screen.press(deactivateDialog.submit);
      await screen.fail('POST', `${URL}/deactivate`, 422, {
        code: 'VALIDATION_FAILED',
        errors: [{ field: 'reason', code: 'PATTERN', message: 'x' }],
      });
      expect(screen.dialog().querySelector('textarea')?.getAttribute('aria-invalid')).toBe('true');
    });

    it('CU-19-E31 si otra persona guardó antes, deja cargar su versión', async () => {
      const screen = await askDeactivate();
      await screen.write('textarea', 'Dejó la empresa');
      await screen.press(deactivateDialog.submit);
      await screen.fail('POST', `${URL}/deactivate`, 409, CONFLICT);
      expect(screen.dialog().textContent).toContain('Beatriz Luna cambió esta cuenta a las 10:18.');
      expect(document.activeElement).toBe(screen.button(texts.failures.loadTheirs));
    });

    it('CU-19-E43 al activarla recupera sus perfiles y da una contraseña nueva', async () => {
      const screen = await renderPage(INACTIVE);
      expect(account(screen)?.checked).toBe(false);
      await toggle(screen);
      await screen.reply('POST', `${URL}/reactivate`, { user: JORGE, ...PASSWORD }, '"8"');
      await list(screen);
      expect(screen.dialog().textContent).toContain('Jorge Ramos recupera sus perfiles.');
      expect(screen.dialog().textContent).toContain('cable-mesa-74-lima');
      expect(account(screen)?.checked).toBe(true);
    });

    it('CU-19-E43 si ninguno sigue activo, dice que falta darle uno', async () => {
      const screen = await renderPage(INACTIVE);
      await toggle(screen);
      const off = { ...profile('viejo', 'Antiguo'), active: false };
      const user = { ...JORGE, profiles: [off] };
      await screen.reply('POST', `${URL}/reactivate`, { user, ...PASSWORD }, '"8"');
      await list(screen);
      expect(screen.dialog().textContent).toContain(
        passwordDialog.noProfiles.replace('{name}', 'Jorge Ramos'),
      );
    });

    it('CU-19-E31 un choque al activarla también deja cargar su versión', async () => {
      const screen = await renderPage(INACTIVE);
      await toggle(screen);
      await screen.fail('POST', `${URL}/reactivate`, 409, CONFLICT);
      expect(screen.dialog().textContent).toContain('Beatriz Luna cambió esta cuenta a las 10:18.');
      await screen.press(texts.failures.loadTheirs);
      expect(screen.dialog()).toBeNull();
    });
  });
});
