import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { Button } from '../button/button';
import { FilterBar } from '../filter-bar/filter-bar';
import { PageHeader } from './page-header';

const meta: Meta = {
  title: 'Encabezado y filtros',
  decorators: [moduleMetadata({ imports: [PageHeader, FilterBar, Button] })],
};
export default meta;

export const ConFiltrosYAccion: StoryObj = {
  render: () => ({
    template: `<ts-page-header heading="Usuarios">
      <ts-filter-bar label="Buscar usuario" placeholder="Busca un nombre o un perfil" />
      <button ts-button>Crear usuario</button>
    </ts-page-header>`,
  }),
};
export const ConAccionSecundaria: StoryObj = {
  render: () => ({
    template: `<ts-page-header heading="Hola, Ana Torres">
      <button ts-button variant="secondary">Cerrar sesión</button>
    </ts-page-header>`,
  }),
};
export const SoloTitulo: StoryObj = {
  render: () => ({ template: '<ts-page-header heading="Perfiles y permisos" />' }),
};
