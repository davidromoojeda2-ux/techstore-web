import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import texts from '@techstore/i18n';
import { AssignmentDraft, ProfilesPreview, UserDetail } from '../models';
import { AssignProfilesForm } from './assign-profiles-form';

const carla: UserDetail = {
  id: '1',
  displayName: 'Carla Quispe',
  username: 'cquispe',
  profiles: [
    {
      profileId: 'cajero',
      name: 'Cajero',
      active: true,
      allBranches: false,
      branches: [{ id: 'mira', name: 'Miraflores' }],
    },
  ],
  modules: [],
  allowedActions: ['ASSIGN'],
};

@Component({
  imports: [AssignProfilesForm],
  template: `<erp-assign-profiles-form
    [user]="user"
    [profiles]="[
      { id: 'cajero', name: 'Cajero' },
      { id: 'vendedor', name: 'Vendedor' },
    ]"
    [branches]="[
      { id: 'mira', name: 'Miraflores' },
      { id: 'isidro', name: 'San Isidro' },
    ]"
    [preview]="preview()"
    (changed)="changes.push($event)"
    (submitted)="sent.push($event)"
  />`,
})
class Host {
  readonly user = carla;
  readonly preview = signal<ProfilesPreview | null | undefined>(null);
  readonly changes: (readonly AssignmentDraft[])[] = [];
  readonly sent: { assignments: readonly AssignmentDraft[]; reason: string }[] = [];
}

describe('AssignProfilesForm', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const button = (name: string) =>
      [...host.querySelectorAll('button')].find(
        (node) => (node.getAttribute('aria-label') ?? node.textContent?.trim()) === name,
      ) as HTMLButtonElement;
    const submit = async () => {
      host.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
      await fixture.whenStable();
    };
    return { fixture, host, button, submit };
  }

  it('Angular toma el formulario: el navegador no lo envía por su cuenta', async () => {
    const { host } = await render();
    const event = new Event('submit', { cancelable: true });
    host.querySelector('form')?.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('sin motivo no guarda y lo dice junto al campo (FR-036)', async () => {
    const { fixture, host, submit } = await render();
    await submit();
    expect(host.textContent).toContain(texts.users.errors.reason);
    expect(fixture.componentInstance.sent).toEqual([]);
  });

  it('quitar un perfil cambia la lista y pide revisar a qué entrará', async () => {
    const { fixture, button } = await render();
    expect(fixture.componentInstance.changes.at(-1)).toEqual([
      { profileId: 'cajero', allBranches: false, branchIds: ['mira'] },
    ]);
    button('Quitar Cajero').click();
    await fixture.whenStable();
    expect(fixture.componentInstance.changes.at(-1)).toEqual([]);
  });

  it('dice lo que abre el cambio antes de guardar (CU-19-E23)', async () => {
    const { fixture, host } = await render();
    fixture.componentInstance.preview.set({ newModules: [{ name: 'Ventas' }], needsCode: true });
    await fixture.whenStable();
    expect(host.querySelector('[role="status"]')?.textContent).toContain('Ventas');
    expect(host.querySelector('[role="status"]')?.textContent).toContain(
      texts.users.assignDialog.needsCode,
    );
  });
});
