import { TestBed } from '@angular/core/testing';
import { NewProfile, ProfileRow, Ref } from '../models';
import { CreateProfileForm } from './create-profile-form';

const row = (id: string, name: string, active = true): ProfileRow => ({
  id,
  name,
  active,
  modules: [],
  userCount: 0,
  blockedActions: [],
});
const PROFILES = [
  row('cajero', 'Cajero'),
  row('jefe', 'Jefe de tienda'),
  row('practicante', 'Practicante', false),
];

describe('CreateProfileForm', () => {
  async function render(source: Ref | null = null) {
    const fixture = TestBed.createComponent(CreateProfileForm);
    fixture.componentRef.setInput('profiles', PROFILES);
    fixture.componentRef.setInput('source', source);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const sent: NewProfile[] = [];
    fixture.componentInstance.submitted.subscribe((profile) => sent.push(profile));
    const name = host.querySelector('input') as HTMLInputElement;
    const copy = host.querySelector('select') as HTMLSelectElement;
    const submit = host.querySelector('button[type=submit]') as HTMLButtonElement;
    const write = async (text: string) => {
      name.value = text;
      name.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    return { fixture, host, sent, name, copy, submit, write };
  }

  it('CU-19-E9 crea uno que copia a Cajero', async () => {
    const { copy, sent, submit, write } = await render();
    expect(Array.from(copy.options).map((option) => option.text.trim())).toEqual([
      'Ninguno, empezar vacío',
      'Cajero',
      'Jefe de tienda',
    ]);
    await write(' Cajero de campaña ');
    copy.value = 'cajero';
    copy.dispatchEvent(new Event('change'));
    submit.click();
    expect(sent).toEqual([{ name: 'Cajero de campaña', copyFromId: 'cajero' }]);
  });

  it('CU-19-E10 el nombre repetido se señala al salir del campo y no se envía', async () => {
    const { fixture, host, name, sent, submit, write } = await render();
    await write('jéfe de  TIENDA');
    expect(host.textContent).not.toContain('Ya existe');
    name.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(host.textContent).toContain('Ya existe el perfil Jefe de tienda.');
    expect(submit.getAttribute('aria-disabled')).toBe('true');
    submit.click();
    expect(sent).toEqual([]);
  });

  it('CU-19-E10 también muestra el rechazo del servidor en el nombre', async () => {
    const { fixture, host, submit, write } = await render();
    await write('Cajero de campaña');
    submit.click();
    fixture.componentRef.setInput('serverErrors', { name: 'PROFILE_NAME_EXISTS' });
    await fixture.whenStable();
    const field = host.querySelector('ts-form-field') as HTMLElement;
    expect(field.textContent).toContain('Ya existe un perfil con ese nombre.');
    // Al corregirlo, el error se va
    await write('Cajero de verano');
    expect(field.textContent).not.toContain('Ya existe');
  });

  it('sin nombre, tocar el botón dice qué falta', async () => {
    const { fixture, host, sent, submit } = await render();
    submit.click();
    await fixture.whenStable();
    expect(host.textContent).toContain('Escribe el nombre del perfil.');
    expect(sent).toEqual([]);
  });

  it('duplicar propone el nombre y copia ese perfil, aunque esté apagado', async () => {
    const { copy, name, sent, submit } = await render({ id: 'practicante', name: 'Practicante' });
    expect(name.value).toBe('Copia de Practicante');
    expect(copy.value).toBe('practicante');
    submit.click();
    expect(sent).toEqual([{ name: 'Copia de Practicante', copyFromId: 'practicante' }]);
  });
});
