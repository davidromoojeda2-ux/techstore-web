import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import texts from '@techstore/i18n';
import { UserData, UserDetail } from '../models';
import { UserDataForm } from './user-data-form';

const errors = texts.users.errors;
const rocio: UserDetail = {
  id: '1',
  displayName: 'Rocío Salinas',
  username: 'rsalinas',
  email: null,
  profiles: [],
  modules: [],
  allowedActions: ['EDIT_DATA'],
};

@Component({
  imports: [UserDataForm],
  template: `<erp-user-data-form [user]="user" (submitted)="sent.push($event)" />`,
})
class Host {
  readonly user = rocio;
  readonly sent: UserData[] = [];
}

describe('UserDataForm', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const input = (label: string) =>
      [...host.querySelectorAll('ts-form-field')]
        .find((node) => node.querySelector('label')?.textContent?.trim() === label)
        ?.querySelector('input, textarea') as HTMLInputElement;
    const fill = async (field: HTMLInputElement, value: string) => {
      field.value = value;
      field.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    const pick = async (choice: string) => {
      const radio = [...host.querySelectorAll('input[type=radio]')].find(
        (node) => node.parentElement?.textContent?.trim() === choice,
      ) as HTMLInputElement;
      radio.click();
      await fixture.whenStable();
    };
    const submit = async () => {
      host.querySelector('form')?.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
    };
    return { fixture, host, input, fill, pick, submit };
  }

  it('el usuario se ve y no se puede cambiar (FR-016)', async () => {
    const { input } = await render();
    const username = input(texts.users.dataDialog.username);
    expect(username.value).toBe('rsalinas');
    expect(username.readOnly).toBe(true);
  });

  it('sin cambios ni motivo lo dice y no envía nada', async () => {
    const { fixture, host, submit } = await render();
    await submit();
    expect(host.textContent).toContain(errors.unchanged);
    expect(host.textContent).toContain(errors.reasonPick);
    expect(fixture.componentInstance.sent).toEqual([]);
  });

  it('con un motivo de un toque envía el correo nuevo', async () => {
    const { fixture, input, fill, pick, submit } = await render();
    await fill(input(texts.users.dataDialog.email), ' rsalinas@ejemplo.pe ');
    await pick('Cambió de correo');
    await submit();
    expect(fixture.componentInstance.sent).toEqual([
      { displayName: 'Rocío Salinas', email: 'rsalinas@ejemplo.pe', reason: 'Cambió de correo' },
    ]);
  });

  it('«Otro» pide escribir el motivo', async () => {
    const { fixture, host, input, fill, pick, submit } = await render();
    await fill(input(texts.users.form.displayName), 'Rocío Salinas Paz');
    await pick(texts.users.form.reasonOther);
    await submit();
    expect(host.textContent).toContain(errors.reason);
    await fill(input(texts.users.form.reasonWrite), 'Se casó');
    await submit();
    expect(fixture.componentInstance.sent.at(-1)?.reason).toBe('Se casó');
  });

  it('un correo sin dominio completo se marca en su campo', async () => {
    const { host, input, fill, submit } = await render();
    await fill(input(texts.users.dataDialog.email), 'rsalinas@ejemplo');
    await submit();
    expect(host.textContent).toContain(errors.email);
  });
});
