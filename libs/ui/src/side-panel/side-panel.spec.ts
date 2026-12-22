import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Badge, SidePanel } from '@techstore/ui';

@Component({
  imports: [SidePanel, Badge],
  template: `<ts-side-panel label="Usuario elegido" heading="Jorge Ramos">
    <ts-badge panelStatus>Activo</ts-badge>
    <p>jramos</p>
    <button panelActions>Cambiar perfiles</button>
  </ts-side-panel>`,
})
class Host {}

describe('SidePanel y Badge', () => {
  it('pone el estado junto al nombre y las acciones al final', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const aside = host.querySelector('aside') as HTMLElement;
    expect(aside.getAttribute('aria-label')).toBe('Usuario elegido');
    expect(host.querySelector('header')?.textContent).toContain('Activo');
    expect(aside.lastElementChild?.textContent).toContain('Cambiar perfiles');
  });
});

@Component({
  imports: [Badge],
  template: `<ts-badge tone="failure">Bloqueado</ts-badge><ts-badge>Activo</ts-badge>`,
})
class Badges {}

describe('Badge', () => {
  it('cada tono tiene su clase y el normal ninguna extra', async () => {
    const fixture = TestBed.createComponent(Badges);
    await fixture.whenStable();
    const [locked, active] = (fixture.nativeElement as HTMLElement).querySelectorAll('ts-badge');
    expect(locked.classList).toContain('failure');
    expect(active.classList).toContain('normal');
  });
});
