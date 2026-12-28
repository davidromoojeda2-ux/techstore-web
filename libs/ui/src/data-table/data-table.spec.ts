import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DataTable, TableCells } from '@techstore/ui';

interface Person {
  readonly id: string;
  readonly name: string;
  readonly profile: string;
}

@Component({
  imports: [DataTable, TableCells],
  template: `<ts-data-table
    label="Usuarios"
    emptyText="Ningún usuario coincide."
    [columns]="[{ label: 'Nombre' }, { label: 'Perfiles' }]"
    [rows]="rows()"
    [rowId]="id"
    [primary]="name"
    [selectedId]="selected()"
    (choose)="selected.set($event.id)"
  >
    <ng-template tsCells let-person
      ><td role="cell">{{ person.profile }}</td></ng-template
    >
  </ts-data-table>`,
})
class Host {
  readonly rows = signal<Person[]>([
    { id: 'a', name: 'Jorge Ramos', profile: 'Comprador' },
    { id: 'b', name: 'Rocío Salinas', profile: 'Cajero' },
  ]);
  readonly selected = signal<string | null>('a');
  readonly id = (person: Person) => person.id;
  readonly name = (person: Person) => person.name;
}

describe('DataTable', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    return { fixture, host: fixture.nativeElement as HTMLElement };
  }

  it('cada fila se elige con su botón y la elegida lo dice', async () => {
    const { fixture, host } = await render();
    const buttons = host.querySelectorAll<HTMLButtonElement>('tbody button');
    expect([...buttons].map((button) => button.textContent?.trim())).toEqual([
      'Jorge Ramos',
      'Rocío Salinas',
    ]);
    expect(host.querySelectorAll('tbody td')[1].textContent).toBe('Cajero');

    buttons[1].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.selected()).toBe('b');
    expect(host.querySelectorAll('tbody tr')[1].getAttribute('aria-current')).toBe('true');
    expect(host.querySelectorAll('tbody tr')[0].hasAttribute('aria-current')).toBe(false);
  });

  it('las flechas pasan de una fila a otra', async () => {
    const { host } = await render();
    const buttons = host.querySelectorAll<HTMLButtonElement>('tbody button');
    buttons[0].focus();
    buttons[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(buttons[1]);
    buttons[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(buttons[1]);
  });

  it('dice que es una tabla aunque los estilos la muestren como fichas', async () => {
    const { host } = await render();
    const roles = [...host.querySelectorAll('table, thead, tbody, tr, th, td')].map((element) =>
      element.getAttribute('role'),
    );
    expect(roles).not.toContain(null);
    expect(host.querySelector('tbody th')?.getAttribute('role')).toBe('rowheader');
  });

  it('sin filas lo dice', async () => {
    const { fixture, host } = await render();
    fixture.componentInstance.rows.set([]);
    await fixture.whenStable();
    expect(host.querySelector('tbody td')?.textContent).toBe('Ningún usuario coincide.');
  });
});
