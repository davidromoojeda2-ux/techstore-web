import { TestBed } from '@angular/core/testing';
import { ProfileDraft } from '../draft';
import { Profile } from '../models';
import { CATALOG, EVERY, JEFE } from '../testing/prototipo';
import { ModuleEditor } from './module-editor';

describe('ModuleEditor', () => {
  async function render(code: string, profile: Partial<Profile> = {}) {
    const draft = new ProfileDraft({ ...JEFE, ...profile }, CATALOG);
    const module = CATALOG.modules.find((m) => m.code === code);
    const fixture = TestBed.createComponent(ModuleEditor);
    fixture.componentRef.setInput('draft', draft);
    fixture.componentRef.setInput('module', module);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    const labelled = (text: string, kind: string) =>
      Array.from(host.querySelectorAll('label'))
        .find((label) => label.textContent?.trim() === text)
        ?.querySelector(`input[${kind}]`) as HTMLInputElement;
    const action = (name: string) => labelled(name, 'role=switch');
    const level = () =>
      (host.querySelector('[role=radiogroup] input:checked') as HTMLInputElement).value;
    const limit = (name: string) => {
      const label = Array.from(host.querySelectorAll('label')).find(
        (l) => l.textContent?.trim() === name,
      ) as HTMLLabelElement;
      return host.querySelector(`#${label.htmlFor}`) as HTMLInputElement;
    };
    return {
      fixture,
      host,
      draft,
      action,
      level,
      limit,
      pick: (name: string) => labelled(name, 'type=radio'),
      write: async (name: string, text: string) => {
        const input = limit(name);
        input.value = text;
        input.dispatchEvent(new Event('input'));
        input.dispatchEvent(new Event('blur'));
        await fixture.whenStable();
      },
    };
  }

  it('CU-19-E11 encender «Crear» enciende «Ver» y pasa a «A medida»', async () => {
    const { fixture, action, level } = await render('purchasing');
    expect(level()).toBe('none');
    action('Crear').click();
    await fixture.whenStable();
    expect(action('Ver').checked).toBe(true);
    expect(level()).toBe('custom');
    action('Aprobar').click();
    await fixture.whenStable();
    action('Ver').click();
    await fixture.whenStable();
    expect(action('Crear').checked || action('Aprobar').checked).toBe(false);
    expect(level()).toBe('none');
  });

  it('CU-19-E12 el nivel enciende y apaga las acciones', async () => {
    const { fixture, host, action, level, pick } = await render('purchasing');
    const on = () => host.querySelectorAll('[role=switch]:checked').length;
    pick('Todo').click();
    await fixture.whenStable();
    expect(on()).toBe(8);
    pick('Solo ver').click();
    await fixture.whenStable();
    expect(on()).toBe(1);
    expect(action('Ver').checked).toBe(true);
    action('Imprimir').click();
    await fixture.whenStable();
    expect(level()).toBe('custom');
  });

  it('señala lo que se gana y lo que se pierde', async () => {
    const { fixture, action } = await render('customers');
    action('Exportar').click();
    action('Eliminar').click();
    await fixture.whenStable();
    expect(action('Exportar').closest('.gained')).not.toBeNull();
    expect(action('Eliminar').closest('.lost')).not.toBeNull();
    expect(action('Editar').closest('.gained, .lost')).toBeNull();
  });

  it('CU-19-E16 el límite mal escrito dice cómo corregirlo junto al campo', async () => {
    const { host, limit, write } = await render('sales');
    expect(limit('Descuento máximo').value).toBe('15');
    expect(limit('Anulación hasta').value).toBe('5 000');
    await write('Descuento máximo', '101');
    expect(limit('Descuento máximo').getAttribute('aria-invalid')).toBe('true');
    expect(host.textContent).toContain('Escribe un número de 0 a 100.');
    await write('Descuento máximo', '20');
    expect(limit('Descuento máximo').hasAttribute('aria-invalid')).toBe(false);
    await write('Anulación hasta', 'mil');
    expect(host.textContent).toContain('Escribe un monto sin céntimos, de 0 a 999 999.');
  });

  it('CU-19-E16 con 0 se lee «No puede»', async () => {
    const { host, write } = await render('sales');
    expect(host.textContent).not.toContain('No puede');
    await write('Descuento máximo', '0');
    expect(host.textContent).toContain('No puede');
  });

  it('cada límite sale solo en su módulo', async () => {
    expect((await render('purchasing')).host.textContent).toContain('Aprobar órdenes hasta');
    expect((await render('customers')).host.querySelector('input[inputmode]')).toBeNull();
  });

  it('dice qué accesos piden código del celular', async () => {
    expect((await render('finance')).host.textContent).toContain('Pide código del celular');
    const { host, action } = await render('marketing');
    expect(host.textContent).not.toContain('Pide código del celular');
    expect(action('Configurar el bot (pide código)')).toBeTruthy();
    expect(action('Atender leads')).toBeTruthy();
  });

  it('lo que no se puede dar queda apagado y dice por qué', async () => {
    const shop = await render('profiles');
    expect(shop.action('Designar a otros').disabled).toBe(true);
    expect(shop.host.textContent).toContain('Solo el Administrador puede tener: Designar a otros.');
    const administrator = await render('profiles', {
      administrator: true,
      permissions: EVERY,
      grantablePermissions: EVERY.filter((code) => !code.startsWith('profiles:')),
    });
    expect(administrator.action('Ver').disabled).toBe(true);
    expect(administrator.host.textContent).toContain(
      'El Administrador siempre conserva estos permisos.',
    );
  });

  it('lleva el foco al límite que falta corregir', async () => {
    const { fixture, limit } = await render('sales');
    fixture.componentInstance.focusLimit('returnAmount');
    expect(document.activeElement).toBe(limit('Devolución hasta'));
  });
});
