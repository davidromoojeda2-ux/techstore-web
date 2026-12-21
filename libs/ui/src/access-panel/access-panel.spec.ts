import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AccessPanel } from '@techstore/ui';

@Component({
  imports: [AccessPanel],
  template: `
    <ts-access-panel
      brand="Tech Solutions"
      note="Cuida tu clave"
      heading="Cerrada"
      [message]="message()"
    >
      <button>Entrar</button>
    </ts-access-panel>
  `,
})
class Host {
  readonly message = signal<string | undefined>('Pasó el tiempo');
}

describe('AccessPanel', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    return { fixture, page: fixture.nativeElement as HTMLElement };
  }

  it('el aviso es el único título y trae su acción', async () => {
    const { page } = await render();
    expect([...page.querySelectorAll('h1')].map((h) => h.textContent)).toEqual(['Cerrada']);
    expect(page.querySelector('main h1 + p')?.textContent).toBe('Pasó el tiempo');
    expect(page.querySelector('main button')?.textContent).toBe('Entrar');
  });

  it('el dibujo no se lee en voz alta', async () => {
    const { page } = await render();
    expect(page.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(page.querySelector('aside')?.textContent).toContain('Cuida tu clave');
  });

  it('sin explicación no deja un párrafo vacío', async () => {
    const { fixture, page } = await render();
    fixture.componentInstance.message.set(undefined);
    await fixture.whenStable();
    expect(page.querySelector('h1 + p')).toBeNull();
  });
});
