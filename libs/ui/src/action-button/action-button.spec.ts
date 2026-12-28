import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActionButton } from '@techstore/ui';

@Component({
  imports: [ActionButton],
  template: `<button
    ts-action-button
    busyLabel="Creando"
    [busy]="busy()"
    (click)="clicks = clicks + 1"
  >
    Crear usuario
  </button>`,
})
class Host {
  readonly busy = signal(false);
  clicks = 0;
}

describe('ActionButton', () => {
  it('mientras espera dice qué hace y no se pulsa otra vez', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector(
      'button',
    ) as HTMLButtonElement;
    expect(button.type).toBe('button');
    button.click();
    fixture.componentInstance.busy.set(true);
    await fixture.whenStable();
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.textContent).toContain('Creando');
    button.click();
    expect(fixture.componentInstance.clicks).toBe(1);
  });

  it.each([
    ['primary', ''],
    ['pay', 'pay'],
    ['danger', 'danger'],
  ] as const)('la variante %s se distingue de las demás', async (variant, expected) => {
    const fixture = TestBed.createComponent(ActionButton);
    fixture.componentRef.setInput('busyLabel', 'Guardando');
    fixture.componentRef.setInput('variant', variant);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).className).toBe(expected);
  });

  it('si falta un dato se ve apagado, pero se puede tocar para saber cuál', async () => {
    const fixture = TestBed.createComponent(ActionButton);
    fixture.componentRef.setInput('busyLabel', 'Guardando');
    fixture.componentRef.setInput('incomplete', true);
    await fixture.whenStable();
    const button = fixture.nativeElement as HTMLButtonElement;
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.disabled).toBe(false);

    fixture.componentRef.setInput('incomplete', false);
    await fixture.whenStable();
    expect(button.hasAttribute('aria-disabled')).toBe(false);
  });
});
