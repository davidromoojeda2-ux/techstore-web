import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { DeviceDetail, DevicePage, DeviceRow, provideApi } from '@techstore/api-client';
import { vi } from 'vitest';
import { DispositivosStore } from './dispositivos.store';

const CENTRO = { id: 'cen', name: 'Centro' };
const CODE = { id: 'caja3', code: 'K7M492QX', expiresAt: '2027-02-22T15:33:00Z' };
const row: DeviceRow = {
  id: 'caja3',
  name: 'Caja 3',
  branch: CENTRO,
  use: 'CAJA',
  status: 'PENDING',
  lastSeenAt: null,
};
const caja3: DeviceDetail = {
  ...row,
  model: 'Samsung Galaxy Tab A9',
  owner: null,
  words: ['nube', 'papel', 'tren'],
  codeCreated: { by: 'Elena Paredes', at: '2027-02-22T15:18:00Z' },
  registeredAt: '2027-02-22T15:20:00Z',
  decided: null,
  removed: null,
  removalReason: null,
  allowedActions: ['APPROVE', 'REJECT'],
};
const pageOf = (...items: DeviceRow[]): DevicePage => ({
  items,
  page: 0,
  size: 12,
  total: items.length,
});

describe('DispositivosStore', () => {
  let http: HttpTestingController;
  let store: DispositivosStore;

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2027-02-22T15:18:00Z') });
    TestBed.configureTestingModule({
      providers: [provideHttpClientTesting(), provideApi(''), DispositivosStore],
    });
    http = TestBed.inject(HttpTestingController);
    store = TestBed.inject(DispositivosStore);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    http.verify();
  });

  const list = () => http.expectOne((r) => r.url === '/api/devices');
  const seen = (state: DocumentVisibilityState) => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
    document.dispatchEvent(new Event('visibilitychange'));
  };

  it('CU-08-E3 lista en el orden del servidor, por páginas', () => {
    store.goTo(1);
    const request = list();
    expect(request.request.params.get('page')).toBe('1');
    expect(request.request.params.get('size')).toBe('12');
    request.flush(pageOf(row));
    expect(store.list()).toEqual({ status: 'ready', page: pageOf(row) });
  });

  it('CU-08-E1 genera el código sin dueño si no es el celular de una persona', async () => {
    const created = store.create({ branchId: 'cen', use: 'CAJA', name: 'Caja 3', ownerId: null });
    const request = http.expectOne('/api/device-codes');
    expect(request.request.body).toEqual({ branchId: 'cen', use: 'CAJA', name: 'Caja 3' });
    request.flush(CODE);
    expect(await created).toEqual({ ok: true, value: CODE });
  });

  it('CU-08-E9 envía de quién es el celular', () => {
    void store.create({ branchId: 'cen', use: 'CELULAR', name: 'Celular', ownerId: 'diego' });
    const request = http.expectOne('/api/device-codes');
    expect(request.request.body.ownerId).toBe('diego');
    request.flush(CODE);
  });

  it.each([
    ['DEVICE_NAME_TAKEN', 'name'],
    ['BRANCH_INACTIVE', 'branchId'],
    ['DEVICE_OWNER_NOT_ALLOWED', 'ownerId'],
  ])('CU-08-E2 %s se corrige en su campo', async (code, field) => {
    const created = store.create({ branchId: 'cen', use: 'CAJA', name: 'caja 1', ownerId: null });
    http.expectOne('/api/device-codes').flush({ code }, { status: 409, statusText: 'Conflict' });
    const outcome = await created;
    expect(outcome.ok ? null : outcome.rejection.fields).toEqual({ [field]: code });
  });

  it('CU-08-E3 mientras el código se ve, pregunta cada 5 segundos hasta que un equipo lo usa', () => {
    store.watch(CODE);
    http.expectNone(() => true);
    vi.advanceTimersByTime(5_000);
    list().flush(pageOf());
    expect(store.arrived()).toBeNull();
    vi.advanceTimersByTime(5_000);
    list().flush(pageOf(row));
    http.expectOne('/api/devices/caja3').flush(caja3);
    // La lista de atrás también lo muestra
    list().flush(pageOf(row));
    expect(store.arrived()).toEqual(caja3);
    expect(store.selectedId()).toBe('caja3');
    vi.advanceTimersByTime(60_000);
    http.expectNone(() => true);
  });

  it('una consulta que falla no detiene las siguientes', () => {
    store.watch(CODE);
    vi.advanceTimersByTime(5_000);
    list().error(new ProgressEvent('error'));
    vi.advanceTimersByTime(5_000);
    list().flush(pageOf());
  });

  it('deja de preguntar cuando el código vence, después de mirar una última vez', () => {
    store.watch({ ...CODE, expiresAt: '2027-02-22T15:18:07Z' });
    vi.advanceTimersByTime(5_000);
    list().flush(pageOf());
    vi.advanceTimersByTime(5_000);
    list().flush(pageOf());
    vi.advanceTimersByTime(60_000);
    http.expectNone(() => true);
  });

  it('deja de preguntar al cerrar la ventana y al salir de la pantalla', () => {
    store.watch(CODE);
    store.stopWatching();
    vi.advanceTimersByTime(60_000);
    http.expectNone(() => true);
    store.watch(CODE);
    TestBed.resetTestingModule();
    vi.advanceTimersByTime(60_000);
    http.expectNone(() => true);
  });

  it('con la pestaña oculta no pregunta, para no alargar la sesión, y al volver mira al momento', () => {
    store.watch(CODE);
    seen('hidden');
    vi.advanceTimersByTime(60_000);
    http.expectNone(() => true);
    seen('visible');
    const requests = http.match((r) => r.url === '/api/devices');
    expect(requests.length).toBeGreaterThan(0);
    requests.forEach((request) => request.flush(pageOf()));
  });

  it('al volver a la pestaña actualiza la lista y la ficha sin vaciarlas', () => {
    store.load();
    list().flush(pageOf(row));
    store.choose('caja3');
    http.expectOne('/api/devices/caja3').flush(caja3);
    seen('visible');
    expect(store.list().status).toBe('ready');
    expect(store.detail().status).toBe('ready');
    list().flush(pageOf({ ...row, status: 'ACTIVE' }));
    http
      .expectOne('/api/devices/caja3')
      .flush({ ...caja3, status: 'ACTIVE', words: null, allowedActions: [] });
    const detail = store.detail();
    expect(detail.status === 'ready' && detail.device.status).toBe('ACTIVE');
  });

  it('CU-08-E4 aprobar deja la ficha como la devolvió el servidor y actualiza la lista', async () => {
    store.choose('caja3');
    http.expectOne('/api/devices/caja3').flush(caja3);
    const decided = store.decide('approve');
    http.expectOne('/api/devices/caja3/approve').flush({ ...caja3, status: 'ACTIVE' });
    expect((await decided).ok).toBe(true);
    list().flush(pageOf(row));
    const detail = store.detail();
    expect(detail.status === 'ready' && detail.device.status).toBe('ACTIVE');
  });

  it('si falla al volver a pedir la lista cuando aún cargaba, lo dice', async () => {
    store.choose('caja3');
    http.expectOne('/api/devices/caja3').flush(caja3);
    const decided = store.decide('approve');
    store.goTo(1);
    const loading = list();
    http.expectOne('/api/devices/caja3/approve').flush(caja3);
    await decided;
    expect(loading.cancelled).toBe(true);
    list().error(new ProgressEvent('error'));
    expect(store.list().status).toBe('failed');
  });

  it('CU-08-E5 rechazar usa su propia operación', async () => {
    store.choose('caja3');
    http.expectOne('/api/devices/caja3').flush(caja3);
    const decided = store.decide('reject');
    http.expectOne('/api/devices/caja3/reject').flush({ ...caja3, status: 'REJECTED' });
    await decided;
    list().flush(pageOf(row));
  });

  it('si otra persona decidió antes, vuelve a pedir la ficha y la lista', async () => {
    store.load();
    list().flush(pageOf(row));
    store.choose('caja3');
    http.expectOne('/api/devices/caja3').flush(caja3);
    const decided = store.decide('approve');
    http
      .expectOne('/api/devices/caja3/approve')
      .flush(
        { code: 'DEVICE_ALREADY_DECIDED', changedBy: 'Omar Díaz' },
        { status: 409, statusText: 'Conflict' },
      );
    expect((await decided).ok).toBe(false);
    list().flush(pageOf(row));
    http.expectOne('/api/devices/caja3').flush({ ...caja3, status: 'REJECTED' });
  });

  it('si el código que se anula ya se usó, busca al equipo en ese momento', async () => {
    store.watch(CODE);
    const cancelled = store.cancelCode('caja3');
    http
      .expectOne('/api/device-codes/caja3/cancel')
      .flush({ code: 'DEVICE_CODE_USED' }, { status: 409, statusText: 'Conflict' });
    expect((await cancelled).ok).toBe(false);
    list().flush(pageOf(row));
    http.expectOne('/api/devices/caja3').flush(caja3);
    list().flush(pageOf(row));
    expect(store.arrived()).toEqual(caja3);
  });

  it('CU-08-E9 pide las personas de la sucursal, y por nombre si son muchas', () => {
    const people = Array.from({ length: 20 }, (_, n) => ({ id: `p${n}`, name: `Persona ${n}` }));
    store.loadOwners('cen');
    expect(store.owners().status).toBe('loading');
    const first = http.expectOne((r) => r.url === '/api/device-owners');
    expect(first.request.params.get('branchId')).toBe('cen');
    first.flush({ items: people });
    expect(store.owners()).toEqual({ status: 'ready', items: people, many: true });
    store.searchOwners('cen', ' die ');
    vi.advanceTimersByTime(300);
    const second = http.expectOne((r) => r.url === '/api/device-owners');
    expect(second.request.params.get('q')).toBe('die');
    second.flush({ items: [{ id: 'diego', name: 'Diego Ramos' }] });
    // Sigue el buscador: sin él no podría volver a la lista completa
    expect(store.owners().many).toBe(true);
  });
});
