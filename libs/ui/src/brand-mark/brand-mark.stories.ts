import type { Meta, StoryObj } from '@storybook/angular-vite';
import { BrandMark } from './brand-mark';

const meta: Meta<BrandMark> = { title: 'Marca', component: BrandMark };
export default meta;
type Story = StoryObj<BrandMark>;

export const SobreBlanco: Story = {
  render: () => ({ template: '<ts-brand-mark style="width: 96px; height: 96px" />' }),
};
export const EnElMenu: Story = {
  render: () => ({
    template: `<span style="display: inline-flex; padding: 12px; border-radius: 32px; background: var(--etiqueta)">
      <span style="display: inline-flex; padding: 14px; border-radius: var(--radio-fila); background: var(--papel)">
        <ts-brand-mark style="width: 27px; height: 27px" />
      </span>
    </span>`,
  }),
};
