import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { Button } from '../button/button';
import { Dialog } from './dialog';

const meta: Meta = {
  title: 'Ventana',
  decorators: [moduleMetadata({ imports: [Dialog, Button] })],
  parameters: { layout: 'fullscreen' },
};
export default meta;

export const Abierta: StoryObj = {
  render: () => ({
    template: `<ts-dialog heading="Contraseña de Rocío" [open]="true">
      <p>Entrégala en persona: vence en 24 horas y no la verás otra vez.</p>
      <div><button ts-button>Ya la entregué</button></div>
    </ts-dialog>`,
  }),
};
