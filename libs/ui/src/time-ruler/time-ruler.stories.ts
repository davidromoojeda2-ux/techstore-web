import type { Meta, StoryObj } from '@storybook/angular-vite';
import { TimeRuler } from './time-ruler';

const meta: Meta<TimeRuler> = {
  title: 'Regla de tiempo',
  component: TimeRuler,
  args: { total: 30, elapsed: 12, step: 5, startLabel: '0 min', endLabel: '30 min' },
};
export default meta;
type Story = StoryObj<TimeRuler>;

export const EnCurso: Story = {};
export const Cumplida: Story = { args: { elapsed: 30 } };
