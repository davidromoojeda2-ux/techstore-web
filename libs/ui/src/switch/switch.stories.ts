import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { Switch } from './switch';

const meta: Meta = { title: 'Interruptor', decorators: [moduleMetadata({ imports: [Switch] })] };
export default meta;

export const Sucursales: StoryObj = {
  render: () => ({
    template: `<div style="max-width: 320px">
      <ts-switch label="Centro" />
      <ts-switch label="Miraflores" [checked]="true" />
      <ts-switch label="San Isidro" [disabled]="true" />
      <ts-switch label="Pedir código del celular" note="Tu perfil lo necesita" disabled [checked]="true" />
      <ts-switch label="Cajero activo" hideLabel [checked]="true" />
    </div>`,
  }),
};
