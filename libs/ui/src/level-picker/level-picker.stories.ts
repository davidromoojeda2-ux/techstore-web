import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LevelPicker } from './level-picker';

const meta: Meta = {
  title: 'Nivel de acceso',
  decorators: [moduleMetadata({ imports: [LevelPicker] })],
};
export default meta;

const options = [
  { value: 'none', label: 'Sin acceso' },
  { value: 'view', label: 'Solo ver' },
  { value: 'all', label: 'Todo' },
  { value: 'custom', label: 'A medida', disabled: true },
];
const template = `<ts-level-picker
  label="Nivel de acceso a Ventas" [options]="options" [value]="value" (choose)="value = $event" />`;

export const SoloVer: StoryObj = {
  render: () => ({ props: { options, value: 'view' }, template }),
};
export const Apagado: StoryObj = {
  render: () => ({
    props: { options: options.map((o) => ({ ...o, disabled: true })), value: 'all' },
    template,
  }),
};
