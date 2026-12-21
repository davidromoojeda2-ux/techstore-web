import { provideRouter } from '@angular/router';
import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { SideMenu } from './side-menu';

const meta: Meta<SideMenu> = {
  title: 'Menú lateral',
  component: SideMenu,
  decorators: [applicationConfig({ providers: [provideRouter([{ path: '**', children: [] }])] })],
  parameters: { layout: 'fullscreen' },
  render: (args) => ({
    props: args,
    template: `<ts-side-menu style="height: 100vh; padding: 20px" [brand]="brand" [label]="label" [items]="items" [account]="account" />`,
  }),
  args: {
    brand: 'Tech Solutions',
    label: 'Módulos',
    items: [
      // Storybook abre cada historia en iframe.html
      { icon: 'home', label: 'Inicio', link: '/iframe.html' },
      { icon: 'campaigns', label: 'Campañas', link: '/campanas' },
      { icon: 'reports', label: 'Reportes', link: '/reportes' },
      { icon: 'person', label: 'Usuarios', link: '/usuarios', group: 'Administración' },
    ],
    account: { icon: 'person', label: 'Ana Torres', link: '/mi-cuenta' },
  },
};
export default meta;
type Story = StoryObj<SideMenu>;

export const VariosModulos: Story = {};
export const SoloInicio: Story = {
  args: { items: [{ icon: 'home', label: 'Inicio', link: '/iframe.html' }], account: undefined },
};
