import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Switch } from '@techstore/ui';

@Component({
  imports: [Switch],
  template: `<ts-switch label="Miraflores" [(checked)]="on" />`,
})
class Host {
  readonly on = signal(false);
}

@Component({
  imports: [Switch],
  template: `<ts-switch
    label="Cajero activo"
    hideLabel
    waits
    [checked]="on()"
    (asked)="asked.push($event)"
  />`,
})
class Waiting {
  readonly on = signal(true);
  readonly asked: boolean[] = [];
}

describe('Switch', () => {
  it('es un interruptor con nombre que se prende con el teclado o el ratón', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const input = (fixture.nativeElement as HTMLElement).querySelector('input') as HTMLInputElement;
    expect(input.getAttribute('role')).toBe('switch');
    expect(input.closest('label')?.textContent?.trim()).toBe('Miraflores');
    input.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.on()).toBe(true);
  });

  it('el lector de pantalla lee la frase de debajo', async () => {
    const fixture = TestBed.createComponent(Switch);
    fixture.componentRef.setInput('label', 'Pedir código');
    fixture.componentRef.setInput('note', 'Tu perfil lo necesita');
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const id = host.querySelector('input')?.getAttribute('aria-describedby');
    expect(host.querySelector(`#${id}`)?.textContent).toBe('Tu perfil lo necesita');
  });

  it('si primero hay que confirmar, avisa y no cambia hasta que se lo digan', async () => {
    const fixture = TestBed.createComponent(Waiting);
    await fixture.whenStable();
    const input = (fixture.nativeElement as HTMLElement).querySelector('input') as HTMLInputElement;
    input.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.asked).toEqual([false]);
    expect(input.checked).toBe(true);

    fixture.componentInstance.on.set(false);
    await fixture.whenStable();
    expect(input.checked).toBe(false);
  });

  it('se le puede llevar el teclado, para señalar que falta', async () => {
    const fixture = TestBed.createComponent(Switch);
    fixture.componentRef.setInput('label', 'Miraflores');
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    fixture.componentInstance.focus();
    expect(document.activeElement).toBe(host.querySelector('input'));
  });

  it('dice qué falta y lo une al interruptor', async () => {
    const fixture = TestBed.createComponent(Switch);
    fixture.componentRef.setInput('label', 'Ya lo confirmé');
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const input = host.querySelector('input') as HTMLInputElement;
    expect(input.hasAttribute('aria-invalid')).toBe(false);

    fixture.componentRef.setInput('error', 'Confirma primero.');
    await fixture.whenStable();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const message = host.querySelector(`#${input.getAttribute('aria-describedby')}`);
    expect(message?.textContent).toBe('Confirma primero.');
    expect(message?.getAttribute('role')).toBe('alert');
  });

  it('sin nombre a la vista, el lector de pantalla lo sigue diciendo', async () => {
    const fixture = TestBed.createComponent(Waiting);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('input')?.getAttribute('aria-label')).toBe('Cajero activo');
    expect(host.textContent?.trim()).toBe('');
  });
});
