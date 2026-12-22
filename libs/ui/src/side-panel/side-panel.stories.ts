import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { Badge } from '../badge/badge';
import { Button } from '../button/button';
import { SidePanel } from './side-panel';

const meta: Meta = {
  title: 'Ficha y estados',
  decorators: [moduleMetadata({ imports: [SidePanel, Badge, Button] })],
};
export default meta;

export const Ficha: StoryObj = {
  render: () => ({
    template: `<ts-side-panel label="Usuario elegido" heading="Jorge Ramos" style="max-width: 400px; min-height: 480px">
      <ts-badge panelStatus>Activo</ts-badge>
      <p>jramos, entró el 04/02 a las 08:05</p>
      <p><b>Comprador</b><br />Miraflores</p>
      <button ts-button variant="secondary" panelActions>Cambiar perfiles</button>
    </ts-side-panel>`,
  }),
};
export const Estados: StoryObj = {
  render: () => ({
    template: `<div style="display: flex; gap: 12px; flex-wrap: wrap">
      <ts-badge>Activo</ts-badge>
      <ts-badge tone="attention">Falta su celular</ts-badge>
      <ts-badge tone="failure">Bloqueado</ts-badge>
      <ts-badge tone="off">De baja</ts-badge>
      <ts-badge tone="info">Código del celular</ts-badge>
    </div>`,
  }),
};
