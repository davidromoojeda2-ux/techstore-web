import { TestBed } from '@angular/core/testing';
import { ProfileRow } from '../models';
import { ProfileList } from './profile-list';

const row = (name: string, modules: readonly string[], more: Partial<ProfileRow> = {}) => ({
  id: name,
  name,
  active: true,
  modules: modules.map((module) => ({ code: module, name: module })),
  userCount: 1,
  blockedActions: [],
  ...more,
});
const ROWS: readonly ProfileRow[] = [
  row('Administrador', ['Usuarios', 'Perfiles'], { userCount: 2 }),
  row('Técnico', ['Garantías', 'Servicio técnico']),
  row('Practicante de ventas', [], { active: false, userCount: 0 }),
  ...Array.from({ length: 11 }, (_, i) => row(`Perfil ${i + 1}`, ['Ventas'])),
];

describe('ProfileList', () => {
  async function render(query = '', canSwitch = true, rows = ROWS) {
    const fixture = TestBed.createComponent(ProfileList);
    fixture.componentRef.setInput('state', { status: 'ready', rows });
    fixture.componentRef.setInput('query', query);
    fixture.componentRef.setInput('canSwitch', canSwitch);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const lines = () =>
      Array.from(host.querySelectorAll('tbody tr')).map((line) =>
        Array.from(line.children).map((cell) => cell.textContent?.replace(/\s+/g, ' ').trim()),
      );
    const toggle = (name: string) =>
      host.querySelector(`input[aria-label="${name} activo"]`) as HTMLInputElement;
    return { fixture, host, lines, toggle };
  }

  it('CU-19-E8 dice a qué entra cada perfil, cuántos lo usan y si está activo', async () => {
    const { host, lines, toggle } = await render();
    expect(lines()[0]).toEqual(['Administrador', 'Usuarios y Perfiles', '2 usuarios', '']);
    expect(lines()[2]).toEqual([
      'Practicante de ventas',
      'Todavía a ningún módulo.',
      '0 usuarios',
      '',
    ]);
    expect(toggle('Administrador').checked).toBe(true);
    expect(toggle('Practicante de ventas').checked).toBe(false);
    expect(lines()).toHaveLength(12);
    expect(host.textContent).toContain('14 perfiles');
    expect(host.textContent).toContain('Página 1 de 2');
  });

  it('busca por perfil o por módulo, sin tildes, y vuelve a la primera página', async () => {
    const { fixture, host, lines } = await render();
    const next = Array.from(host.querySelectorAll('button')).at(-1) as HTMLButtonElement;
    next.click();
    await fixture.whenStable();
    expect(lines()).toHaveLength(2);
    fixture.componentRef.setInput('query', 'garantias');
    await fixture.whenStable();
    expect(lines().map(([name]) => name)).toEqual(['Técnico']);
    fixture.componentRef.setInput('query', 'zzz');
    await fixture.whenStable();
    expect(host.textContent).toContain('Ningún perfil coincide.');
  });

  it('CU-19-E17 el interruptor avisa sin cambiar ni abrir el perfil', async () => {
    const { fixture, host, toggle } = await render();
    const asked: unknown[] = [];
    const opened: string[] = [];
    fixture.componentInstance.switched.subscribe(({ profile, on }) =>
      asked.push([profile.name, on]),
    );
    fixture.componentInstance.choose.subscribe((id) => opened.push(id));
    toggle('Técnico').click();
    await fixture.whenStable();
    expect(asked).toEqual([['Técnico', false]]);
    expect(toggle('Técnico').checked).toBe(true);
    expect(opened).toEqual([]);

    (host.querySelectorAll('tbody th button')[1] as HTMLElement).click();
    expect(opened).toEqual(['Técnico']);
  });

  it('quien no puede apagar perfiles, o no ese, ve el interruptor apagado', async () => {
    expect((await render('', false)).toggle('Técnico').disabled).toBe(true);
    const blocked = [row('Cajero', [], { blockedActions: [{ action: 'DEACTIVATE' }] })];
    expect((await render('', true, blocked)).toggle('Cajero').disabled).toBe(true);
  });
});
