import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import texts from '@techstore/i18n';
import { NewUser } from '../models';
import { CreateUserForm } from './create-user-form';

const errors = texts.users.errors;

@Component({
  imports: [CreateUserForm],
  template: `<erp-create-user-form
    [profiles]="[{ id: 'cajero', name: 'Cajero' }]"
    [branches]="[
      { id: 'mira', name: 'Miraflores' },
      { id: 'centro', name: 'Centro' },
    ]"
    [serverErrors]="server()"
    (submitted)="sent.push($event)"
  />`,
})
class Host {
  readonly server = signal<Record<string, string>>({});
  readonly sent: NewUser[] = [];
}

describe('CreateUserForm', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const field = (label: string) =>
      [...host.querySelectorAll('ts-form-field')].find((node) =>
        node.querySelector('label')?.textContent?.includes(label),
      ) as HTMLElement;
    const control = (label: string) =>
      field(label).querySelector('input, select') as HTMLInputElement;
    const type = async (label: string, value: string) => {
      const input = control(label);
      input.value = value;
      input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input'));
      input.dispatchEvent(new Event('blur'));
      await fixture.whenStable();
    };
    const submit = async () => {
      host.querySelector('form')?.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
    };
    return { fixture, host, field, control, type, submit };
  }

  it('RNF-29 al guardar vacío, cada dato que falta dice qué hacer y no se envía nada', async () => {
    const { fixture, field, host, submit } = await render();
    await submit();
    expect(fixture.componentInstance.sent).toEqual([]);
    expect(field(texts.users.form.displayName).textContent).toContain(errors.displayName);
    expect(field(texts.users.form.username).textContent).toContain(errors.required);
    expect(field(texts.users.form.profile).textContent).toContain(errors.profile);
    expect(host.textContent).toContain(errors.branches);
  });

  it('el usuario sigue el patrón del contrato al salir del campo', async () => {
    const { field, control, type } = await render();
    await type(texts.users.form.username, 'r s');
    expect(field(texts.users.form.username).textContent).toContain(errors.username);
    expect(control(texts.users.form.username).getAttribute('aria-invalid')).toBe('true');
  });

  it('con todo en regla envía los datos limpios y las sucursales encendidas', async () => {
    const { fixture, host, type, submit } = await render();
    await type(texts.users.form.displayName, '  Rocío Salinas ');
    await type(texts.users.form.username, 'rsalinas');
    await type(texts.users.form.profile, 'cajero');
    const miraflores = [...host.querySelectorAll('ts-switch')].find((node) =>
      node.textContent?.includes('Miraflores'),
    );
    miraflores?.querySelector('input')?.click();
    await fixture.whenStable();
    await submit();

    expect(fixture.componentInstance.sent).toEqual([
      {
        displayName: 'Rocío Salinas',
        username: 'rsalinas',
        email: null,
        assignment: { profileId: 'cajero', allBranches: false, branchIds: ['mira'] },
      },
    ]);
  });

  it('el rechazo del servidor aparece en su campo (422 y 409)', async () => {
    const { fixture, field, host } = await render();
    fixture.componentInstance.server.set({
      username: 'USERNAME_TAKEN',
      'assignment.allBranches': 'ONLY_ADMINISTRATOR',
    });
    await fixture.whenStable();
    expect(field(texts.users.form.username).textContent).toContain(errors.USERNAME_TAKEN);
    expect(host.textContent).toContain(errors.ONLY_ADMINISTRATOR);
  });
});
