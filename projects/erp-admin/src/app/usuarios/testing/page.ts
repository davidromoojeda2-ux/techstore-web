import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Access } from '@techstore/auth';
import { UserDetail } from '../models';
import { UsuariosPage } from '../pages/usuarios.page';

// jsdom no trae showModal ni close: lo justo para la prueba
export function dialogsInJsdom(): void {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute('open');
  };
}

const MIRAFLORES = { id: 'mira', name: 'Miraflores' };
export const profile = (id: string, name: string, everywhere = false) => ({
  profileId: id,
  name,
  active: true,
  allBranches: everywhere,
  branches: everywhere ? [] : [MIRAFLORES],
});
export const ELENA: UserDetail = {
  id: 'elena',
  displayName: 'Elena Paredes',
  username: 'elena',
  email: null,
  status: 'ACTIVE',
  profiles: [profile('admin', 'Administrador', true)],
  modules: [],
  allowedActions: ['EDIT_DATA', 'ASSIGN'],
};
/** Adonde apunta el cliente generado si nadie lo configura. */
export const API = 'http://localhost/api';
/** La pantalla con una sola persona en la lista y su ficha ya abierta. */
export async function renderPage(user: UserDetail) {
  TestBed.configureTestingModule({
    imports: [UsuariosPage],
    providers: [
      provideHttpClientTesting(),
      {
        provide: Access,
        useValue: { can: () => true, authorization: () => ({ branches: [MIRAFLORES] }) },
      },
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const fixture = TestBed.createComponent(UsuariosPage);
  const host = fixture.nativeElement as HTMLElement;
  document.body.append(host);
  const settle = async () => {
    // Las respuestas del servidor pasan por promesas antes de llegar a la pantalla
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };
  const dialog = () => host.querySelector('dialog[open]') as HTMLElement;
  const button = (name: string) =>
    Array.from(host.querySelectorAll('button')).find(
      (node) => (node.getAttribute('aria-label') ?? node.textContent?.trim()) === name,
    ) as HTMLButtonElement;
  const screen = {
    http,
    host,
    settle,
    dialog,
    button,
    reply: async (method: string, url: string, body: object, version = '"7"') => {
      const request = http.expectOne((r) => r.method === method && r.url === url);
      request.flush(body, { headers: { ETag: version } });
      await settle();
      return request.request;
    },
    fail: async (method: string, url: string, status: number, body: object) => {
      http
        .expectOne({ method, url })
        .flush({ traceId: 't', ...body }, { status, statusText: 'Error' });
      await settle();
    },
    press: async (name: string) => {
      button(name).click();
      await settle();
    },
    write: async (selector: string, text: string) => {
      const field = dialog().querySelector(selector) as HTMLInputElement;
      field.value = text;
      field.dispatchEvent(new Event('input'));
      await settle();
    },
  };
  await settle();
  await screen.reply('GET', `${API}/users`, { items: [user], page: 0, size: 12, total: 1 });
  await screen.reply('GET', `${API}/profiles`, [
    { id: 'admin', name: 'Administrador', active: true },
    { id: 'cajero', name: 'Cajero', active: true },
  ]);
  await screen.press(user.displayName);
  await screen.reply('GET', `${API}/users/${user.id}`, user);
  return screen;
}
