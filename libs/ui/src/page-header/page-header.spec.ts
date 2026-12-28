import { Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FilterBar, PageHeader } from '@techstore/ui';

@Component({
  imports: [PageHeader, FilterBar],
  template: `<ts-page-header heading="Usuarios">
    <a headerBack href="/">Volver</a>
    <ts-filter-bar label="Buscar usuario" [(query)]="query" />
  </ts-page-header>`,
})
class Host {
  readonly header = viewChild.required(PageHeader);
  query = '';
}

describe('PageHeader y FilterBar', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    return { fixture, host: fixture.nativeElement as HTMLElement };
  }

  it('el título recibe el foco cuando se lo piden', async () => {
    const { fixture, host } = await render();
    fixture.componentInstance.header().focus();
    expect(document.activeElement).toBe(host.querySelector('h1'));
  });

  it('la búsqueda tiene nombre y avisa lo escrito', async () => {
    const { fixture, host } = await render();
    const input = host.querySelector('input') as HTMLInputElement;
    expect(input.closest('label')?.textContent?.trim()).toBe('Buscar usuario');
    input.value = 'ramos';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(fixture.componentInstance.query).toBe('ramos');
    expect(input.maxLength).toBe(80);
  });

  it('el enlace para volver va antes del título', async () => {
    const { host } = await render();
    expect(host.querySelector('h1')?.previousElementSibling?.textContent).toBe('Volver');
  });
});
