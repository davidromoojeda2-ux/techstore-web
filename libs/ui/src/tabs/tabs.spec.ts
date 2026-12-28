import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Tabs } from '@techstore/ui';

@Component({
  imports: [Tabs],
  template: `<ts-tabs
    label="Secciones"
    [items]="[
      { label: 'Perfiles', link: '/perfiles' },
      { label: 'Comparar', link: '/perfiles/comparar' },
    ]"
  />`,
})
class Host {}

describe('Tabs', () => {
  it('cada sección tiene su dirección y dice cuál está abierta', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'perfiles', component: Host },
          { path: 'perfiles/comparar', component: Host },
        ]),
      ],
    });
    const harness = await RouterTestingHarness.create('/perfiles/comparar?perfil=cajero');
    await harness.fixture.whenStable();
    const host = harness.routeNativeElement as HTMLElement;
    expect(host.querySelector('nav')?.getAttribute('aria-label')).toBe('Secciones');
    const links = Array.from(host.querySelectorAll('a'));
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/perfiles',
      '/perfiles/comparar',
    ]);
    // «Perfiles» también empieza así: solo cuenta la dirección exacta
    expect(links.map((link) => link.getAttribute('aria-current'))).toEqual([null, 'page']);
  });
});
