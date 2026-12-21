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
    template: `<span style="display: inline-flex; padding: 12px; border-radius: 18px; background: var(--grafito-suave)">
      <ts-brand-mark background="suave" />
    </span>`,
  }),
};
