import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { Button } from '../button/button';
import { TimeRuler } from '../time-ruler/time-ruler';
import { AccessPanel } from './access-panel';

const meta: Meta = {
  title: 'Panel de acceso',
  decorators: [moduleMetadata({ imports: [AccessPanel, Button, TimeRuler] })],
  parameters: { layout: 'fullscreen' },
};
export default meta;

export const SesionVencida: StoryObj = {
  render: () => ({
    template: `
      <ts-access-panel
        brand="Tech Solutions"
        note="Nunca des tu contraseña ni tu código."
        heading="Cerramos tu sesión"
        message="Pasaron 30 minutos sin uso."
      >
        <ts-time-ruler [total]="30" [elapsed]="30" startLabel="0 min" endLabel="30 min" />
        <button ts-button size="large">Volver a entrar</button>
      </ts-access-panel>
    `,
  }),
};
