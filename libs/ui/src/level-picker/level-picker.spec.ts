import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LevelPicker } from '@techstore/ui';

@Component({
  imports: [LevelPicker],
  template: `<ts-level-picker
      label="Nivel de acceso a Compras"
      [options]="options()"
      [value]="value()"
      (choose)="value.set($event)"
    />
    <ts-level-picker label="Nivel de acceso a Ventas" [options]="options()" value="none" />`,
})
class Host {
  readonly value = signal('custom');
  readonly options = signal([
    { value: 'none', label: 'Sin acceso' },
    { value: 'view', label: 'Solo ver' },
    { value: 'all', label: 'Todo', disabled: true },
    { value: 'custom', label: 'A medida' },
  ]);
}

describe('LevelPicker', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const [group, other] = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('[role=radiogroup]'),
    );
    const radio = (name: string) =>
      Array.from(group.querySelectorAll('label'))
        .find((label) => label.textContent?.trim() === name)
        ?.querySelector('input') as HTMLInputElement;
    return { fixture, group, other, radio };
  }

  it('es un grupo con nombre que dice qué nivel está puesto', async () => {
    const { group, radio } = await render();
    expect(group.getAttribute('aria-label')).toBe('Nivel de acceso a Compras');
    expect(radio('A medida').checked).toBe(true);
    expect(radio('Solo ver').checked).toBe(false);
  });

  it('avisa el nivel que se elige y sigue el que recibe', async () => {
    const { fixture, radio } = await render();
    radio('Solo ver').click();
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe('view');
    fixture.componentInstance.value.set('none');
    await fixture.whenStable();
    expect(radio('Sin acceso').checked).toBe(true);
  });

  it('el nivel que no se puede dar queda apagado', async () => {
    const { fixture, radio } = await render();
    expect(radio('Todo').disabled).toBe(true);
    radio('Todo').click();
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe('custom');
  });

  it('dos grupos en la misma pantalla no se mezclan: las flechas quedan en el suyo', async () => {
    const { group, other } = await render();
    const nameOf = (host: HTMLElement) => (host.querySelector('input') as HTMLInputElement).name;
    expect(nameOf(group)).not.toBe(nameOf(other));
  });
});
