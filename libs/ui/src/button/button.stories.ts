import type { Meta, StoryObj } from '@storybook/angular-vite';
import { Button } from './button';

const meta: Meta<Button> = { title: 'Botón', component: Button };
export default meta;
type Story = StoryObj<Button>;

export const Principal: Story = {
  render: () => ({ template: '<button ts-button>Nueva campaña</button>' }),
};
export const Secundario: Story = {
  render: () => ({ template: '<button ts-button variant="secondary">Limpiar filtros</button>' }),
};
export const Grande: Story = {
  render: () => ({ template: '<button ts-button size="large">Volver a entrar</button>' }),
};
export const Deshabilitado: Story = {
  render: () => ({ template: '<button ts-button disabled>Guardar</button>' }),
};
export const Enlace: Story = {
  render: () => ({ template: '<a ts-button href="#ingreso">Ingresar</a>' }),
};
