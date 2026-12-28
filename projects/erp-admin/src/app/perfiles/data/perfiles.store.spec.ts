import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideApi } from '@techstore/api-client';
import { CATALOG, JEFE } from '../testing/prototipo';
import { PerfilesStore } from './perfiles.store';

const URL = `/api/profiles/${JEFE.id}`;
const VERSION = '"7"';
const open = { profile: JEFE, version: VERSION };

describe('PerfilesStore', () => {
  let http: HttpTestingController;
  let store: PerfilesStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClientTesting(), provideApi(''), PerfilesStore],
    });
    http = TestBed.inject(HttpTestingController);
    store = TestBed.inject(PerfilesStore);
  });

  afterEach(() => http.verify());

  const answer = (url: string, method = 'GET') => http.expectOne({ method, url });

  it('CU-19-E8 trae los perfiles como los da el servidor', () => {
    const rows = [
      {
        id: JEFE.id,
        name: JEFE.name,
        initial: false,
        active: true,
        modules: [{ code: 'sales', name: 'Ventas' }],
        userCount: 2,
        blockedActions: [],
      },
    ];
    store.load();
    expect(store.list().status).toBe('loading');
    answer('/api/profiles').flush(rows);
    expect(store.list()).toEqual({ status: 'ready', rows });
  });

  it('si la lista no llega, dice por qué', () => {
    store.load();
    answer('/api/profiles').error(new ProgressEvent('error'));
    expect(store.list()).toMatchObject({
      status: 'failed',
      failure: { reason: 'unreachable' },
    });
  });

  it('abre un perfil con su versión y el catálogo', () => {
    store.open(JEFE.id);
    answer(URL).flush(JEFE, { headers: { ETag: VERSION } });
    expect(store.editor().status).toBe('loading');
    answer('/api/permission-catalog').flush(CATALOG);
    expect(store.editor()).toEqual({ status: 'ready', open, catalog: CATALOG });
  });

  it('abrir otro perfil deja sin efecto la respuesta del anterior', () => {
    store.open('otro');
    const old = answer('/api/profiles/otro');
    const oldCatalog = answer('/api/permission-catalog');
    store.open(JEFE.id);
    expect(old.cancelled && oldCatalog.cancelled).toBe(true);
    answer(URL).flush(JEFE, { headers: { ETag: VERSION } });
    answer('/api/permission-catalog').flush(CATALOG);
    expect(store.editor()).toMatchObject({ status: 'ready', open });
  });

  it('CU-19-E9 crea copiando otro perfil', async () => {
    const saving = store.create({ name: 'Cajero de campaña', copyFromId: JEFE.id });
    const request = answer('/api/profiles', 'POST');
    expect(request.request.body).toEqual({ name: 'Cajero de campaña', copyFromId: JEFE.id });
    request.flush({ ...JEFE, id: 'nuevo' }, { status: 201, statusText: 'Created' });
    expect(await saving).toEqual({ ok: true, value: 'nuevo' });
  });

  it('CU-19-E10 el nombre repetido se corrige en su campo', async () => {
    const saving = store.create({ name: 'jefe de tienda', copyFromId: null });
    const request = answer('/api/profiles', 'POST');
    expect(request.request.body).toEqual({ name: 'jefe de tienda' });
    request.flush(
      { code: 'PROFILE_NAME_EXISTS', traceId: 't' },
      { status: 409, statusText: 'Conflict' },
    );
    expect(await saving).toMatchObject({
      ok: false,
      rejection: { fields: { name: 'PROFILE_NAME_EXISTS' } },
    });
  });

  it('CU-19-E14 guarda con el motivo, la versión que vio y los permisos como lista', async () => {
    store.open(JEFE.id);
    answer(URL).flush(JEFE, { headers: { ETag: VERSION } });
    answer('/api/permission-catalog').flush(CATALOG);
    const content = { permissions: ['sales:view'], limits: { ...JEFE.limits, discountPct: 20 } };

    const saving = store.save(open, content, 'Revisan las compras');
    const request = answer(URL, 'PUT');
    expect(request.request.headers.get('If-Match')).toBe(VERSION);
    expect(request.request.body).toEqual({
      name: 'Jefe de tienda',
      ...content,
      reason: 'Revisan las compras',
    });
    request.flush({ ...JEFE, ...content }, { headers: { ETag: '"8"' } });
    expect((await saving).ok).toBe(true);
    expect(store.editor()).toMatchObject({
      status: 'ready',
      open: { version: '"8"', profile: { permissions: ['sales:view'] } },
    });
  });

  it('CU-19-E13 pide al servidor lo que cambiaría, con los permisos como lista', async () => {
    const asking = store.preview(JEFE);
    const request = answer(`${URL}/preview`, 'POST');
    expect(request.request.body).toEqual({ permissions: JEFE.permissions, limits: JEFE.limits });
    const preview = {
      gained: [],
      lost: [],
      limits: [],
      modules: [],
      affectedUsers: JEFE.users,
      usersNeedingCode: [],
      warnings: [],
    };
    request.flush(preview);
    expect(await asking).toEqual({ ok: true, value: preview });
  });

  it('CU-19-E17 apagar pide motivo y encender no; los dos envían la versión', async () => {
    const off = store.deactivate(open, 'Ya no se usa');
    const first = answer(`${URL}/deactivate`, 'POST');
    expect(first.request.headers.get('If-Match')).toBe(VERSION);
    expect(first.request.body).toEqual({ reason: 'Ya no se usa' });
    first.flush({ ...JEFE, active: false }, { headers: { ETag: '"8"' } });
    expect(await off).toMatchObject({ ok: true, value: { version: '"8"' } });

    const back = store.activate({ ...open, version: '"8"' });
    const second = answer(`${URL}/activate`, 'POST');
    expect(second.request.headers.get('If-Match')).toBe('"8"');
    second.flush(JEFE, { headers: { ETag: '"9"' } });
    expect(await back).toMatchObject({ ok: true, value: { version: '"9"' } });
  });

  it('CU-19-E17 solo nombra a quien sigue en la tienda', async () => {
    const profile = { ...JEFE, users: [...JEFE.users, { id: 'u-baja', name: 'Marco Huamán' }] };
    const asking = store.affectedBy({ ...open, profile });
    answer(`${URL}/preview`, 'POST').flush({ affectedUsers: JEFE.users });
    expect(await asking).toEqual(JEFE.users);

    // Sin permiso para editar no hay vista previa: quedan los de la ficha
    const without = store.affectedBy({ ...open, profile });
    answer(`${URL}/preview`, 'POST').flush(
      { code: 'ACCESS_DENIED', traceId: 't' },
      { status: 403, statusText: 'Forbidden' },
    );
    expect(await without).toEqual(profile.users);
  });
});
