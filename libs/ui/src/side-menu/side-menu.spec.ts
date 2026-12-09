import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { MenuItem, SideMenu } from '@techstore/ui';

@Component({
  imports: [SideMenu],
  template: `<ts-side-menu
    brand="TechStore"
    label="Módulos"
    [items]="items"
    [account]="account"
  />`,
})
class Host {
  readonly items: MenuItem[] = [
    { icon: 'home', label: 'Inicio', link: '/inicio' },
    { icon: 'reports', label: 'Reportes', link: '/reportes' },
  ];
  readonly account: MenuItem = { icon: 'person', label: 'Ana Torres', link: '/mi-cuenta' };
}

describe('SideMenu', () => {
  async function render(url: string) {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', component: Host }])],
    });
    const harness = await RouterTestingHarness.create(url);
    await harness.fixture.whenStable();
    const nav = harness.routeNativeElement?.querySelector('nav') as HTMLElement;
    return { harness, nav, links: [...nav.querySelectorAll('a')] };
  }

  it('muestra los módulos recibidos y la cuenta, cada uno con su nombre', async () => {
    const { nav, links } = await render('/inicio');
    expect(nav.getAttribute('aria-label')).toBe('Módulos');
    expect(links.map((link) => link.textContent?.trim())).toEqual([
      'Inicio',
      'Reportes',
      'Ana Torres',
    ]);
  });

  it('marca solo el módulo abierto, también en sus páginas internas', async () => {
    const { links } = await render('/reportes/ventas');
    expect(links.map((link) => link.getAttribute('aria-current'))).toEqual([null, 'page', null]);
  });

  it('Escape oculta el nombre y al volver a entrar aparece otra vez (WCAG 1.4.13)', async () => {
    const { harness, nav, links } = await render('/inicio');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await harness.fixture.whenStable();
    expect(nav.classList).toContain('names-hidden');

    links[1].dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await harness.fixture.whenStable();
    expect(nav.classList).not.toContain('names-hidden');
  });
});
