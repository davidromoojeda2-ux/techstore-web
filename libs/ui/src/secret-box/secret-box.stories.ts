import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { SecretBox } from './secret-box';

const meta: Meta = {
  title: 'Secreto',
  decorators: [moduleMetadata({ imports: [SecretBox] })],
};
export default meta;

export const ContrasenaTemporal: StoryObj = {
  render: () => ({
    template: `<div style="max-width: 492px">
      <ts-secret-box value="cable-mesa-lima-sol-74" copyLabel="Copiar" copiedLabel="Copiada"
        copyFailedLabel="No se pudo copiar: léela en voz alta." />
    </div>`,
  }),
};

export const CodigoCorto: StoryObj = {
  render: () => ({
    template: `<ts-secret-box large value="K7M4 92QX" copyLabel="Copiar" copiedLabel="Copiado"
      copyFailedLabel="No se pudo copiar: díctalo." />`,
  }),
};
