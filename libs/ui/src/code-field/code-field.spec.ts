import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CodeField } from '@techstore/ui';

@Component({
  imports: [CodeField],
  template: `<ts-code-field
    label="Código de 6 números"
    hint="Si ya no lo tienes, pide ayuda."
    [error]="error()"
    [(value)]="code"
  />`,
})
class Host {
  readonly field = viewChild.required(CodeField);
  readonly code = signal('');
  readonly error = signal<string | null>(null);
}

describe('CodeField', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    const host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    await fixture.whenStable();
    const input = host.querySelector('input') as HTMLInputElement;
    const write = async (text: string) => {
      input.value = text;
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    return { fixture, host, input, write, code: () => fixture.componentInstance.code() };
  }

  it('abre el teclado de números y deja que el equipo proponga el código', async () => {
    const { input } = await render();
    expect(input.inputMode).toBe('numeric');
    expect(input.autocomplete).toBe('one-time-code');
  });

  it('al pegar «123 456» quedan los seis números', async () => {
    const { input, write, code } = await render();
    await write(' 123 456\n');
    expect(code()).toBe('123456');
    expect(input.value).toBe('123456');
  });

  it('no acepta letras ni un séptimo número, aunque el valor no cambie', async () => {
    const { input, write, code } = await render();
    await write('12a3456');
    await write('1234567');
    expect(code()).toBe('123456');
    expect(input.value).toBe('123456');
  });

  it('el lector de pantalla lee su nombre, el error y la ayuda', async () => {
    const { fixture, host, input } = await render();
    fixture.componentInstance.error.set('Escribe los 6 números.');
    await fixture.whenStable();
    expect(input.labels?.[0].textContent?.trim()).toBe('Código de 6 números');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const read = (input.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .map((id) => host.querySelector(`#${id}`)?.textContent);
    expect(read).toEqual(['Escribe los 6 números.', 'Si ya no lo tienes, pide ayuda.']);
  });

  it('se puede llevar el teclado al campo, con el código elegido para escribir otro', async () => {
    const { fixture, input, write } = await render();
    await write('123456');
    fixture.componentInstance.field().focus();
    expect(document.activeElement).toBe(input);
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 6]);
  });
});
