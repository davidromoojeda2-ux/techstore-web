import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { ActionButton } from './action-button';

const meta: Meta = {
  title: 'Botón de acción',
  decorators: [moduleMetadata({ imports: [ActionButton] })],
};
export default meta;

export const Listo: StoryObj = {
  render: () => ({
    template: '<button ts-action-button busyLabel="Creando">Crear usuario</button>',
  }),
};
export const Esperando: StoryObj = {
  render: () => ({
    template:
      '<button ts-action-button busyLabel="Guardando" [busy]="true">Guardar perfiles</button>',
  }),
};
export const Cobra: StoryObj = {
  render: () => ({
    template:
      '<button ts-action-button variant="pay" busyLabel="Cobrando">Cobrar S/ 3,499.00</button>',
  }),
};
export const Peligro: StoryObj = {
  render: () => ({
    template:
      '<button ts-action-button variant="danger" busyLabel="Quitando">Quitar celular</button>',
  }),
};
export const FaltaUnDato: StoryObj = {
  render: () => ({
    template:
      '<button ts-action-button busyLabel="Guardando" [incomplete]="true">Guardar perfil</button>',
  }),
};
