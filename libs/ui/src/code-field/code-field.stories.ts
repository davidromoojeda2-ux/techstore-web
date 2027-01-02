import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { CodeField } from './code-field';

const meta: Meta = {
  title: 'Código del celular',
  decorators: [moduleMetadata({ imports: [CodeField] })],
};
export default meta;

const story = (attributes: string): StoryObj => ({
  render: () => ({
    template: `<div style="max-width: 320px">
      <ts-code-field label="Código de 6 números" ${attributes} />
    </div>`,
  }),
});

export const Vacio: StoryObj = story('hint="Si ya no lo tienes, pide ayuda al administrador."');
export const Escrito: StoryObj = story('value="408117"');
export const Incorrecto: StoryObj = story(
  'value="408117" error="Código incorrecto. Espera el siguiente."',
);
