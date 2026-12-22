import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FieldControl, FormField } from '@techstore/ui';

@Component({
  imports: [FormField, FieldControl],
  template: `<ts-form-field label="Usuario" hint="Con él entra" [error]="error()">
    <input tsControl />
  </ts-form-field>`,
})
class Host {
  readonly error = signal<string | null>(null);
}

describe('FormField', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    return { fixture, host, input: host.querySelector('input') as HTMLInputElement };
  }

  it('une la etiqueta y la ayuda con el campo', async () => {
    const { host, input } = await render();
    const label = host.querySelector('label') as HTMLLabelElement;
    expect(label.htmlFor).toBe(input.id);
    expect(host.querySelector(`#${input.getAttribute('aria-describedby')}`)?.textContent).toBe(
      'Con él entra',
    );
    expect(input.hasAttribute('aria-invalid')).toBe(false);
  });

  it('el error se lee junto al campo y lo marca inválido (RNF-29)', async () => {
    const { fixture, host, input } = await render();
    fixture.componentInstance.error.set('Ese usuario ya existe.');
    await fixture.whenStable();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const [errorId] = (input.getAttribute('aria-describedby') ?? '').split(' ');
    expect(host.querySelector(`#${errorId}`)?.textContent).toBe('Ese usuario ya existe.');
  });
});
