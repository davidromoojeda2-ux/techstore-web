import { provideRouter } from '@angular/router';
import {
  applicationConfig,
  moduleMetadata,
  type Meta,
  type StoryObj,
} from '@storybook/angular-vite';
import { PageHeader } from '../page-header/page-header';
import { Switch } from '../switch/switch';
import { Tabs } from './tabs';

const meta: Meta = {
  title: 'Secciones',
  decorators: [
    moduleMetadata({ imports: [Tabs, PageHeader, Switch] }),
    applicationConfig({ providers: [provideRouter([{ path: '**', children: [] }])] }),
  ],
};
export default meta;

const props = {
  items: [
    // Storybook abre cada historia en iframe.html
    { label: 'Perfiles', link: '/iframe.html' },
    { label: 'Comparar', link: '/comparar' },
    { label: 'Historial', link: '/historial' },
  ],
};

export const EnLaPagina: StoryObj = {
  render: () => ({ props, template: '<ts-tabs label="Secciones" [items]="items" />' }),
};
export const EnElEncabezado: StoryObj = {
  render: () => ({
    props,
    template: `<ts-page-header heading="Perfiles y permisos">
      <ts-tabs label="Secciones" [items]="items" />
      <ts-switch label="Activo, 2 usuarios" [checked]="true" />
    </ts-page-header>`,
  }),
};
