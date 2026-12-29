import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { ReasonForm } from './reason-form';

const meta: Meta = {
  title: 'Motivo',
  decorators: [moduleMetadata({ imports: [ReasonForm] })],
};
export default meta;

const LABELS = 'label="Motivo" missingText="Escribe el motivo." cancelLabel="Cancelar"';

export const Peligro: StoryObj = {
  render: () => ({
    template: `<ts-reason-form ${LABELS} example="Por ejemplo, ya no se usa" submitLabel="Desactivar perfil" busyLabel="Desactivando" variant="danger" style="max-width: 500px">
      <p>Ana Torres y Luis Rojas perderán estos permisos.</p>
    </ts-reason-form>`,
  }),
};
export const Rechazado: StoryObj = {
  render: () => ({
    template: `<ts-reason-form ${LABELS} example="Por ejemplo, ya no se usa" submitLabel="Desactivar perfil" busyLabel="Desactivando" problem="El sistema no responde. Inténtalo de nuevo." [rejected]="true" style="max-width: 500px" />`,
  }),
};
