import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Paginator } from '@techstore/ui';

@Component({
  imports: [Paginator],
  template: `<ts-paginator
    [page]="page()"
    [size]="12"
    [total]="total()"
    summary="14 usuarios"
    position="Página 1 de 2"
    previousLabel="Anterior"
    nextLabel="Siguiente"
    (pageChange)="page.set($event)"
  />`,
})
class Host {
  readonly page = signal(0);
  readonly total = signal(14);
}

describe('Paginator', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    return { fixture, host: fixture.nativeElement as HTMLElement };
  }

  it('pasa de página sin salirse de los límites', async () => {
    const { fixture, host } = await render();
    const [previous, next] = host.querySelectorAll('button');
    expect(previous.disabled).toBe(true);
    next.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.page()).toBe(1);
    expect(next.disabled).toBe(true);
    expect(previous.disabled).toBe(false);
  });

  it('si todo cabe en una página, solo dice cuántos hay', async () => {
    const { fixture, host } = await render();
    fixture.componentInstance.total.set(3);
    await fixture.whenStable();
    expect(host.querySelectorAll('button').length).toBe(0);
    expect(host.textContent).toContain('14 usuarios');
  });
});
