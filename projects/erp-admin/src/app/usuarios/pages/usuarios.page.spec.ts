import { TestBed } from '@angular/core/testing';
import texts from '@techstore/i18n';
import { Toasts } from '@techstore/ui';
import { API, dialogsInJsdom, ELENA, profile, renderPage } from '../testing/page';

beforeAll(dialogsInJsdom);

const URL = `${API}/users/elena`;

const PREVIEW = { newModules: [], needsCode: false };
const CONFLICT = {
  code: 'USER_VERSION_CONFLICT',
  changedBy: 'Beatriz Luna',
  changedAt: '2027-01-20T15:18:00Z',
};
const { panel, assignDialog, dataDialog, errors } = texts.users;

describe('Usuarios, cambios que chocan', () => {
  async function openAssign() {
    const screen = await renderPage(ELENA);
    await screen.press(panel.assign);
    await screen.reply('POST', `${URL}/profiles/preview`, PREVIEW);
    return screen;
  }

  it('mirar a alguien no revisa sus perfiles: eso empieza al abrir la ventana', async () => {
    const { http } = await renderPage(ELENA);
    http.expectNone(`${URL}/profiles/preview`);
  });

  it('cancelar no deja a medias lo que se quitó', async () => {
    const screen = await openAssign();
    await screen.press('Quitar Administrador');
    await screen.reply('POST', `${URL}/profiles/preview`, PREVIEW);
    await screen.press(texts.users.form.cancel);
    await screen.press(panel.assign);
    await screen.reply('POST', `${URL}/profiles/preview`, PREVIEW);
    expect(screen.button('Quitar Administrador')).toBeDefined();
  });

  it('crear después de cancelar empieza vacío', async () => {
    const screen = await renderPage(ELENA);
    await screen.press(texts.users.create);
    await screen.write('input', 'Carla Quispe');
    await screen.press(texts.users.form.cancel);
    await screen.press(texts.users.create);
    expect(screen.dialog().querySelector('input')?.value).toBe('');
  });

  it.each([
    ['CU-19-E27', 'LAST_ADMINISTRATOR', errors.LAST_ADMINISTRATOR],
    ['CU-19-E28', 'OWN_ACCOUNT', errors.OWN_ACCOUNT],
  ])('%s lo avisa al quitar el perfil y no lo envía', async (_, code, text) => {
    const screen = await openAssign();
    await screen.press('Quitar Administrador');
    await screen.fail('POST', `${URL}/profiles/preview`, 422, {
      code: 'VALIDATION_FAILED',
      errors: [{ field: 'assignments', code, message: 'x' }],
    });
    expect(screen.dialog().querySelector('[role=alert]')?.textContent).toContain(text);
    expect(screen.button(assignDialog.submit).getAttribute('aria-disabled')).toBe('true');
    await screen.write('textarea', 'Ya no administra');
    await screen.press(assignDialog.submit);
    screen.http.expectNone({ method: 'PUT', url: `${URL}/profiles` });
  });

  it.each([
    [409, 'LAST_ADMINISTRATOR', errors.LAST_ADMINISTRATOR],
    [403, 'OWN_ACCOUNT', errors.OWN_ACCOUNT],
  ])('si cambió mientras tanto, el %i al guardar se explica igual', async (status, code, text) => {
    const screen = await openAssign();
    await screen.press('Quitar Administrador');
    await screen.reply('POST', `${URL}/profiles/preview`, PREVIEW);
    await screen.write('textarea', 'Ya no administra');
    await screen.press(assignDialog.submit);
    await screen.fail('PUT', `${URL}/profiles`, status, { code });
    expect(screen.dialog().querySelector('[role=alert]')?.textContent).toContain(text);

    // Al corregirlo, el aviso se va sin esperar a guardar otra vez
    const select = screen.dialog().querySelector('select') as HTMLSelectElement;
    select.value = 'cajero';
    select.dispatchEvent(new Event('change'));
    (screen.dialog().querySelector('[role=switch]') as HTMLElement).click();
    await screen.settle();
    await screen.press(assignDialog.addButton);
    await screen.reply('POST', `${URL}/profiles/preview`, PREVIEW);
    expect(screen.dialog().querySelector('[role=alert]')).toBeNull();
  });

  it('mientras guarda, la ventana no se cierra: la respuesta no puede caer en otra persona', async () => {
    const screen = await openAssign();
    await screen.write('textarea', 'Cubre la caja');
    await screen.press(assignDialog.submit);
    expect(screen.button(texts.users.form.cancel).disabled).toBe(true);
    screen.dialog().dispatchEvent(new Event('cancel', { cancelable: true }));
    await screen.settle();
    expect(screen.dialog()).not.toBeNull();
    await screen.reply('PUT', `${URL}/profiles`, ELENA, '"8"');
    expect(screen.dialog()).toBeNull();
  });

  it('RNF-30 al guardar sus perfiles lo avisa, y no antes', async () => {
    const screen = await openAssign();
    await screen.write('textarea', 'Cubre la caja');
    await screen.press(assignDialog.submit);
    expect(TestBed.inject(Toasts).current()).toBeNull();
    await screen.reply('PUT', `${URL}/profiles`, ELENA, '"8"');
    expect(TestBed.inject(Toasts).current()?.text).toBe('Perfiles de Elena Paredes guardados.');
    // Un cambio de permisos se corrige desde la pantalla, nunca con «Deshacer»
    expect(TestBed.inject(Toasts).current()?.action).toBeUndefined();
  });

  it('RNF-30 al corregir sus datos avisa con el nombre nuevo', async () => {
    const screen = await renderPage(ELENA);
    await screen.press(panel.editData);
    await screen.write('input[type=email]', 'elena@example.com');
    (screen.dialog().querySelector('input[type=radio]') as HTMLElement).click();
    await screen.settle();
    await screen.press(dataDialog.submit);
    await screen.reply('PUT', URL, { ...ELENA, displayName: 'Elena Paredes Ríos' }, '"8"');
    expect(screen.dialog()).toBeNull();
    expect(TestBed.inject(Toasts).current()?.text).toBe('Datos de Elena Paredes Ríos guardados.');
  });

  it('CU-19-E31 al cambiar perfiles dice quién guardó antes y deja cargar su versión', async () => {
    const screen = await openAssign();
    await screen.write('textarea', 'Cubre la caja');
    await screen.press(assignDialog.submit);
    await screen.fail('PUT', `${URL}/profiles`, 409, CONFLICT);
    expect(screen.dialog().querySelector('ts-banner')?.textContent).toContain(
      'Beatriz Luna cambió esta cuenta a las 10:18.',
    );

    // La ventana es larga: el foco lleva hasta el aviso
    expect(document.activeElement).toBe(screen.button('Cargar su versión'));

    await screen.press('Cargar su versión');
    expect(screen.dialog()).toBeNull();
    expect(document.activeElement?.tagName).toBe('H1');
    await screen.reply('GET', `${API}/users`, { items: [ELENA], page: 0, size: 12, total: 1 });
    await screen.reply('GET', URL, { ...ELENA, profiles: [profile('cajero', 'Cajero')] }, '"8"');
    await screen.press(panel.assign);
    await screen.reply('POST', `${URL}/profiles/preview`, PREVIEW);
    expect(screen.button('Quitar Cajero')).toBeDefined();
    expect(screen.dialog().querySelector('ts-banner')).toBeNull();

    await screen.write('textarea', 'Cubre la caja');
    await screen.press(assignDialog.submit);
    const sent = await screen.reply('PUT', `${URL}/profiles`, ELENA, '"9"');
    expect(sent.headers.get('If-Match')).toBe('"8"');
  });

  it('CU-19-E31 lo mismo al corregir sus datos', async () => {
    const screen = await renderPage(ELENA);
    await screen.press(panel.editData);
    await screen.write('input[type=email]', 'elena@example.com');
    (screen.dialog().querySelector('input[type=radio]') as HTMLElement).click();
    await screen.settle();
    await screen.press(dataDialog.submit);
    await screen.fail('PUT', URL, 409, { ...CONFLICT, changedBy: undefined });
    expect(screen.dialog().querySelector('ts-banner')?.textContent).toContain(
      'El sistema cambió esta cuenta a las 10:18.',
    );
    expect(TestBed.inject(Toasts).current()).toBeNull();
    expect(screen.button('Cargar su versión')).toBeDefined();
  });
});
