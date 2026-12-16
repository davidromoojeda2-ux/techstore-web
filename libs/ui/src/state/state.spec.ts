import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { EmptyState, ErrorState, Loading } from '@techstore/ui';

@Component({
  imports: [EmptyState, ErrorState, Loading],
  template: `
    <ts-loading label="Cargando tus sucursales" />
    <ts-empty-state
      icon="store"
      heading="Aún no tienes sucursal"
      message="Avisa al administrador"
      [page]="page()"
    >
      <a href="/ayuda">Pedir ayuda</a>
    </ts-empty-state>
    <ts-error-state
      heading="No se pudo cargar"
      message="Vuelve a intentarlo"
      retryLabel="Reintentar"
      codeLabel="Código"
      [page]="page()"
      [code]="code()"
      (retry)="retries.set(retries() + 1)"
    />
  `,
})
class Host {
  readonly code = signal<string | undefined>('4bf92f35');
  readonly retries = signal(0);
  readonly page = signal(false);
}

describe('estados', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const find = (selector: string) =>
      (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(selector);
    return { fixture, find };
  }

  it('la carga se anuncia sin interrumpir', async () => {
    const { find } = await render();
    expect(find('ts-loading [role=status]')?.textContent?.trim()).toBe('Cargando tus sucursales');
  });

  it('el estado vacío explica qué pasa y ofrece la acción siguiente', async () => {
    const { find } = await render();
    expect(find('ts-empty-state h2')?.textContent).toBe('Aún no tienes sucursal');
    expect(find('ts-empty-state p')?.textContent).toBe('Avisa al administrador');
    expect(find('ts-empty-state a')?.textContent).toBe('Pedir ayuda');
    expect(find('ts-empty-state [role=alert]')).toBeNull();
  });

  it('el error se anuncia, muestra su código y permite reintentar', async () => {
    const { fixture, find } = await render();
    const alert = find('ts-error-state [role=alert]');
    expect(alert?.querySelector('h2')?.textContent).toBe('No se pudo cargar');
    expect(alert?.querySelector('.code')?.textContent?.trim()).toBe('Código 4bf92f35');

    find('ts-error-state button')?.click();
    expect(fixture.componentInstance.retries()).toBe(1);
  });

  it('si ocupa toda la página, su título es el de la página', async () => {
    const { fixture, find } = await render();
    expect(find('h1')).toBeNull();

    fixture.componentInstance.page.set(true);
    await fixture.whenStable();
    expect(find('ts-empty-state h1')?.textContent).toBe('Aún no tienes sucursal');
    expect(find('ts-error-state h1')?.textContent).toBe('No se pudo cargar');
    expect(find('h2')).toBeNull();
  });

  it('sin código no deja la etiqueta suelta', async () => {
    const { fixture, find } = await render();
    fixture.componentInstance.code.set(undefined);
    await fixture.whenStable();
    expect(find('ts-error-state .code')).toBeNull();
  });
});
