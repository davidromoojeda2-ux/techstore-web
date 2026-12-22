import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { Paginator } from './paginator';

const meta: Meta = { title: 'Paginador', decorators: [moduleMetadata({ imports: [Paginator] })] };
export default meta;

export const DosPaginas: StoryObj = {
  render: () => ({
    template: `<ts-paginator [page]="0" [size]="12" [total]="14" summary="14 usuarios"
      position="Página 1 de 2" previousLabel="Anterior" nextLabel="Siguiente" />`,
  }),
};
export const UnaPagina: StoryObj = {
  render: () => ({
    template: `<ts-paginator [page]="0" [size]="12" [total]="3" summary="3 usuarios"
      position="Página 1 de 1" previousLabel="Anterior" nextLabel="Siguiente" />`,
  }),
};
