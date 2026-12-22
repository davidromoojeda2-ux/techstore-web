import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { Badge } from '../badge/badge';
import { DataTable, TableCells } from './data-table';

interface Person {
  readonly id: string;
  readonly name: string;
  readonly profile: string;
  readonly branches: string;
  readonly state: string;
}

const props = {
  people: [
    { id: '1', name: 'Mario Huamán', profile: 'Vendedor', branches: 'Centro', state: 'Bloqueado' },
    { id: '2', name: 'Jorge Ramos', profile: 'Comprador', branches: 'Miraflores', state: 'Activo' },
    { id: '3', name: 'Rocío Salinas', profile: 'Cajero', branches: 'San Isidro', state: 'Activo' },
  ] satisfies Person[],
  id: (person: Person) => person.id,
  name: (person: Person) => person.name,
};

const meta: Meta = {
  title: 'Tabla',
  decorators: [moduleMetadata({ imports: [DataTable, TableCells, Badge] })],
};
export default meta;

export const ConUnaElegida: StoryObj = {
  render: () => ({
    props,
    template: `<ts-data-table label="Usuarios" emptyText="Ningún usuario coincide."
      [columns]="[{ label: 'Nombre', size: 'wide' }, { label: 'Perfiles' }, { label: 'Sucursales' }, { label: 'Estado', size: 'narrow' }]"
      [rows]="people" [rowId]="id" [primary]="name" selectedId="2">
      <ng-template tsCells let-p>
        <td>{{ p.profile }}</td>
        <td>{{ p.branches }}</td>
        <td><ts-badge [tone]="p.state === 'Bloqueado' ? 'failure' : 'normal'">{{ p.state }}</ts-badge></td>
      </ng-template>
    </ts-data-table>`,
  }),
};
export const Vacia: StoryObj = {
  render: () => ({
    props,
    template: `<ts-data-table label="Usuarios" emptyText="Ningún usuario coincide."
      [columns]="[{ label: 'Nombre' }, { label: 'Perfiles' }]" [rows]="[]" [rowId]="id" [primary]="name" />`,
  }),
};
