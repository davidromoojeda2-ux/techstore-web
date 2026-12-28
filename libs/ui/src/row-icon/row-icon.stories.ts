import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { Badge } from '../badge/badge';
import { RowIcon } from './row-icon';

const meta: Meta = {
  title: 'Dibujo de fila',
  decorators: [moduleMetadata({ imports: [Badge, RowIcon] })],
};
export default meta;

const FILA =
  'display: flex; align-items: center; gap: 16px; padding: 12px; border-radius: var(--radio-fila)';

export const UnaElegida: StoryObj = {
  render: () => ({
    template: `<ul style="padding: 12px; border-radius: var(--radio-caja); background: var(--papel)">
      <li style="${FILA}"><ts-row-icon name="store" />Centro <ts-badge>Activa</ts-badge></li>
      <li style="${FILA}; background: var(--etiqueta-suave)" aria-current="true">
        <ts-row-icon name="store" />Miraflores <ts-badge>Activa</ts-badge>
      </li>
    </ul>`,
  }),
};
