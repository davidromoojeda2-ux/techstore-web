import {
  componentWrapperDecorator,
  moduleMetadata,
  type Meta,
  type StoryObj,
} from '@storybook/angular-vite';
import { Button } from '../button/button';
import { EmptyState } from './empty-state';
import { ErrorState } from './error-state';
import { Loading } from './loading';

const meta: Meta = {
  title: 'Estados',
  decorators: [
    moduleMetadata({ imports: [Button, EmptyState, ErrorState, Loading] }),
    // En las pantallas, los estados van sobre el panel blanco
    componentWrapperDecorator(
      (story) =>
        `<div style="border-radius: var(--radio-caja); background: var(--papel)">${story}</div>`,
    ),
  ],
};
export default meta;

export const Carga: StoryObj = {
  render: () => ({ template: '<ts-loading label="Cargando tus sucursales" />' }),
};
export const Vacio: StoryObj = {
  render: () => ({
    template: `
      <ts-empty-state
        icon="store"
        heading="Aún no tienes una sucursal"
        message="Avisa al administrador para que te asigne una."
      />
    `,
  }),
};
export const VacioConAccion: StoryObj = {
  render: () => ({
    template: `
      <ts-empty-state
        icon="campaigns"
        heading="Todavía no hay campañas"
        message="Crea la primera y copia su enlace en tus anuncios."
      >
        <button ts-button>Nueva campaña</button>
      </ts-empty-state>
    `,
  }),
};
export const PaginaCompleta: StoryObj = {
  render: () => ({
    template: `
      <ts-empty-state
        page
        icon="lock"
        heading="Sin acceso"
        message="Si necesitas esta página, pídela al administrador."
      >
        <a ts-button href="/">Ir al inicio</a>
      </ts-empty-state>
    `,
  }),
};
export const Error: StoryObj = {
  render: () => ({
    template: `
      <ts-error-state
        heading="No se pudieron cargar tus datos"
        message="Vuelve a intentarlo. Si sigue igual, da este código al equipo."
        retryLabel="Reintentar"
        codeLabel="Código"
        code="4bf92f3577b34da6a3ce929d0e0e4736"
      />
    `,
  }),
};
export const SinConexion: StoryObj = {
  render: () => ({
    template: `
      <ts-error-state
        heading="No hay conexión"
        message="Revisa tu internet y vuelve a intentarlo."
        retryLabel="Reintentar"
        codeLabel="Código"
      />
    `,
  }),
};
