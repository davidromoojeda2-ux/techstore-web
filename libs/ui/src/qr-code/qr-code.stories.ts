import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { QrCode } from './qr-code';

const meta: Meta = {
  title: 'Cuadro QR',
  decorators: [moduleMetadata({ imports: [QrCode] })],
};
export default meta;

export const CodigoDeUnEquipo: StoryObj = {
  render: () => ({
    template: `<div style="display: inline-block">
      <ts-qr-code value="TECHSTORE:EQUIPO:K7M492QX" label="Cuadro QR con el mismo código" />
    </div>`,
  }),
};
