import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { Button } from '../button/button';
import { Banner } from './banner';

const meta: Meta = {
  title: 'Aviso',
  decorators: [moduleMetadata({ imports: [Banner, Button] })],
};
export default meta;

export const Informa: StoryObj = {
  render: () => ({
    template:
      '<ts-banner>Hugo Salas y Patricia León necesitarán un código del celular para entrar.</ts-banner>',
  }),
};
export const Cuidado: StoryObj = {
  render: () => ({
    template:
      '<ts-banner tone="attention">Cuidado: la misma persona podrá crear y aprobar órdenes de compra.</ts-banner>',
  }),
};
export const Fallo: StoryObj = {
  render: () => ({
    template: `<ts-banner tone="failure">Beatriz Luna cambió este perfil a las 10:18.
      <button ts-button variant="secondary" bannerAction>Cargar su versión</button></ts-banner>`,
  }),
};
