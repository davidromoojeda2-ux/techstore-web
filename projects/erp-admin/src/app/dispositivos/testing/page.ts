import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Access } from '@techstore/auth';
import { DeviceDetail, DeviceRow } from '../models';
import { DispositivosPage } from '../pages/dispositivos.page';

// jsdom no trae showModal ni close: lo justo para la prueba
export function dialogsInJsdom(): void {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute('open');
  };
}

export const CENTRO = { id: 'cen', name: 'Centro' };
export const SAN_ISIDRO = { id: 'sis', name: 'San Isidro' };
export const CAJA_1: DeviceDetail = {
  id: 'caja1',
  name: 'Caja 1',
  branch: CENTRO,
  status: 'ACTIVE',
  model: 'Samsung Galaxy Tab A9',
  owner: null,
  words: null,
  lastSeenAt: '2027-02-22T15:19:00Z',
  codeCreated: { by: 'Elena Paredes', at: '2027-02-08T14:00:00Z' },
  registeredAt: '2027-02-08T14:05:00Z',
  decided: { by: 'Beatriz Luna', at: '2027-02-08T14:10:00Z' },
  allowedActions: [],
};
export const CAJA_3: DeviceDetail = {
  ...CAJA_1,
  id: 'caja3',
  name: 'Caja 3',
  status: 'PENDING',
  words: ['nube', 'papel', 'tren'],
  lastSeenAt: '2027-02-22T15:16:00Z',
  codeCreated: { by: 'Elena Paredes', at: '2027-02-22T15:12:00Z' },
  registeredAt: '2027-02-22T15:16:00Z',
  decided: null,
  allowedActions: ['APPROVE', 'REJECT'],
};
/** Adonde apunta el cliente generado si nadie lo configura. */
export const API = 'http://localhost/api';
export const pageOf = (items: readonly DeviceRow[]) => ({
  items,
  page: 0,
  size: 12,
  total: items.length,
});

/** Lo que cada persona puede hacer, y en qué sucursales. */
export type Permissions = Readonly<Record<string, readonly string[]>>;
const EVERYTHING: Permissions = {
  cen: ['device:view', 'device:create', 'device:approve'],
  sis: ['device:view', 'device:create', 'device:approve'],
};

/** La pantalla con su lista ya cargada. */
export async function renderPage(devices: readonly DeviceRow[], permissions?: Permissions) {
  const screen = await renderLoading(permissions);
  await screen.reply('GET', '/devices', pageOf(devices));
  return screen;
}

/** La pantalla mientras la lista todavía no llega. */
export async function renderLoading(permissions: Permissions = EVERYTHING) {
  const branches = [SAN_ISIDRO, CENTRO].filter(({ id }) => id in permissions);
  TestBed.configureTestingModule({
    imports: [DispositivosPage],
    providers: [
      provideHttpClientTesting(),
      {
        provide: Access,
        useValue: {
          can: (permission: string, branchId?: string) =>
            branches.some(
              ({ id }) =>
                (branchId === undefined || id === branchId) && permissions[id].includes(permission),
            ),
          authorization: () => ({ branches }),
        },
      },
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const fixture = TestBed.createComponent(DispositivosPage);
  const host = fixture.nativeElement as HTMLElement;
  document.body.append(host);
  const settle = async () => {
    // Las respuestas del servidor pasan por promesas antes de llegar a la pantalla
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };
  const field = (label: string) => {
    const node = Array.from(host.querySelectorAll('label')).find(
      (item) => item.textContent?.trim() === label,
    );
    return host.querySelector(`#${node?.htmlFor}`) as HTMLInputElement & HTMLSelectElement;
  };
  const screen = {
    http,
    host,
    settle,
    field,
    dialog: () => host.querySelector('dialog[open]') as HTMLElement,
    button: (name: string) =>
      Array.from(host.querySelectorAll('button')).find(
        (node) => node.textContent?.trim() === name,
      ) as HTMLButtonElement,
    request: (method: string, path: string): TestRequest =>
      http.expectOne((r) => r.method === method && r.url === `${API}${path}`),
    reply: async (method: string, path: string, body: object) => {
      const request = screen.request(method, path);
      request.flush(body);
      await settle();
      return request.request;
    },
    fail: async (method: string, path: string, status: number, body: object) => {
      screen
        .request(method, path)
        .flush({ traceId: 't', ...body }, { status, statusText: 'Error' });
      await settle();
    },
    press: async (name: string) => {
      screen.button(name).click();
      await settle();
    },
    /** Escribe o elige, según el campo. */
    fill: async (label: string, value: string) => {
      const control = field(label);
      control.value = value;
      control.dispatchEvent(new Event(control.tagName === 'SELECT' ? 'change' : 'input'));
      await settle();
    },
    /** El error que se lee junto al campo. */
    errorOf: (label: string) =>
      field(label).closest('ts-form-field')?.querySelector('.ts-form-field-error')?.textContent ??
      null,
  };
  await settle();
  return screen;
}
