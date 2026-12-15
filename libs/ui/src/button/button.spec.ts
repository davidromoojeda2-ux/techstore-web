import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Button } from '@techstore/ui';

@Component({
  imports: [Button],
  template: `
    <button ts-button>Guardar</button>
    <button ts-button variant="secondary" type="submit">Filtrar</button>
    <a ts-button href="/ingreso">Ingresar</a>
  `,
})
class Host {}

describe('Button', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    return { buttons: host.querySelectorAll('button'), link: host.querySelector('a') };
  }

  it('no envía un formulario si nadie lo pide', async () => {
    const { buttons } = await render();
    expect(buttons[0].type).toBe('button');
    expect(buttons[1].type).toBe('submit');
  });

  it('un enlace con forma de botón no lleva type', async () => {
    const { link } = await render();
    expect(link?.hasAttribute('type')).toBe(false);
    expect(link?.textContent).toBe('Ingresar');
  });

  it('distingue la acción secundaria', async () => {
    const { buttons } = await render();
    expect(buttons[0].classList).not.toContain('secondary');
    expect(buttons[1].classList).toContain('secondary');
  });
});
