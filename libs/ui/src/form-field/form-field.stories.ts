import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { FieldControl, FormField } from './form-field';

const meta: Meta = {
  title: 'Campo',
  decorators: [moduleMetadata({ imports: [FormField, FieldControl] })],
};
export default meta;

export const ConAyuda: StoryObj = {
  render: () => ({
    template: `<ts-form-field label="Usuario" hint="Con él entra; no se puede cambiar después.">
      <input tsControl value="rsalinas" />
    </ts-form-field>`,
  }),
};
export const ConError: StoryObj = {
  render: () => ({
    template: `<ts-form-field label="Usuario" error="Ese usuario ya existe. Elige otro.">
      <input tsControl value="jramos" />
    </ts-form-field>`,
  }),
};
export const Lista: StoryObj = {
  render: () => ({
    template: `<ts-form-field label="Perfil">
      <select tsControl><option>Cajero</option><option>Vendedor</option></select>
    </ts-form-field>`,
  }),
};
export const Motivo: StoryObj = {
  render: () => ({
    template: `<ts-form-field label="Motivo" hint="Queda en el historial.">
      <textarea tsControl rows="2"></textarea>
    </ts-form-field>`,
  }),
};
