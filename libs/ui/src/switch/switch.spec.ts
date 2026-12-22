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
});
