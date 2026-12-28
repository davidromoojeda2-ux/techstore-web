import { inject, provideEnvironmentInitializer } from '@angular/core';
import {
  applicationConfig,
  moduleMetadata,
  type Meta,
  type StoryObj,
} from '@storybook/angular-vite';
import { Toaster } from './toaster';
import { ToastAction, Toasts } from './toasts';

const meta: Meta = {
  title: 'Aviso de resultado',
  decorators: [moduleMetadata({ imports: [Toaster] })],
};
export default meta;

const shows = (text: string, action?: ToastAction): StoryObj => ({
  decorators: [
    applicationConfig({
      providers: [provideEnvironmentInitializer(() => inject(Toasts).show(text, action))],
    }),
  ],
  render: () => ({ template: '<ts-toaster />' }),
});
const undo: ToastAction = { label: 'Deshacer', run: () => undefined };

export const Hecho: StoryObj = shows('Perfil guardado.');
export const ConDeshacer: StoryObj = shows('Pediste Audífonos JBL Tune 520BT.', undo);
export const FraseLarga: StoryObj = shows(
  'Pediste 12 unidades de Cargador Samsung 25 W USB-C para la tienda de Miraflores.',
  undo,
);
