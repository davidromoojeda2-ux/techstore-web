import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideApi, UserDetail, UserPage } from '@techstore/api-client';
import { vi } from 'vitest';
import { UsuariosStore } from './usuarios.store';

const MIRAFLORES = '01940000-0000-7000-8000-000000000101';
const CAJERO = '01940000-0000-7000-8000-000000000201';
const ROCIO = '01940000-0000-7000-8000-000000000301';

const page: UserPage = {
  items: [{ id: ROCIO, displayName: 'Rocío Salinas', status: 'ACTIVE', profiles: [] }],
  page: 0,
  size: 12,
  total: 1,
};

const rocio: UserDetail = {
  id: ROCIO,
  displayName: 'Rocío Salinas',
  username: 'rsalinas',
  status: 'PHONE_PENDING',
  profiles: [],
  modules: [],
  allowedActions: ['EDIT_DATA', 'ASSIGN'],
};

describe('UsuariosStore', () => {
  let http: HttpTestingController;
  let store: UsuariosStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClientTesting(), provideApi(''), UsuariosStore],
    });
    http = TestBed.inject(HttpTestingController);
    store = TestBed.inject(UsuariosStore);
  });

  afterEach(() => {
    vi.useRealTimers();
    http.verify();
  });

  function openRocio(version = '"7"') {
    store.choose(ROCIO);
    http.expectOne(`/api/users/${ROCIO}`).flush(rocio, { headers: { ETag: version } });
  }

  it('CU-19-E2 lista con la búsqueda, la sucursal y la página que pidió', () => {
    vi.useFakeTimers();
    store.search('  ros ');
    store.filterBranch(MIRAFLORES);
    const request = http.expectOne((r) => r.url === '/api/users');
    expect(request.request.params.get('q')).toBe('ros');
    expect(request.request.params.get('branchId')).toBe(MIRAFLORES);
    expect(request.request.params.get('page')).toBe('0');
    expect(request.request.params.get('size')).toBe('12');
    request.flush(page);
    // La búsqueda que esperaba a que dejara de escribir ya no repite la consulta
    vi.advanceTimersByTime(300);
    http.expectOne((r) => r.url === '/api/users').flush(page);
    expect(store.list()).toEqual({ status: 'ready', page });
  });

  it('la ficha guarda la versión que vio, y la usa al corregir (FR-030)', async () => {
    openRocio();
    const saving = store.updateData({ displayName: 'Rocío Salinas', email: null, reason: 'Typo' });
    const request = http.expectOne({ method: 'PUT', url: `/api/users/${ROCIO}` });
    expect(request.request.headers.get('If-Match')).toBe('"7"');
    request.flush({ ...rocio, email: null }, { headers: { ETag: '"8"' } });

    expect((await saving).ok).toBe(true);
    http.expectOne((r) => r.url === '/api/users').flush(page);
    const detail = store.detail();
    expect(detail.status === 'ready' && detail.version).toBe('"8"');
  });

  it('CU-19-E22 crea con la clave del formulario y envía las sucursales como lista', async () => {
    const creating = store.create(
      {
        displayName: 'Rocío Salinas',
        username: 'rsalinas',
        email: null,
        assignment: { profileId: CAJERO, allBranches: false, branchIds: [MIRAFLORES] },
      },
      'clave-del-formulario',
    );
    const request = http.expectOne('/api/users');
    expect(request.request.headers.get('Idempotency-Key')).toBe('clave-del-formulario');
    expect(request.request.body.assignment).toEqual({
      profileId: CAJERO,
      allBranches: false,
      branchIds: [MIRAFLORES],
    });
    request.flush({ user: rocio, temporaryPassword: 'cable-mesa', expiresAt: null });

    const outcome = await creating;
    http.expectOne((r) => r.url === '/api/users').flush(page);
    http.expectOne(`/api/users/${ROCIO}`).flush(rocio, { headers: { ETag: '"1"' } });
    expect(outcome.ok && outcome.value.temporaryPassword).toBe('cable-mesa');
    expect(store.selectedId()).toBe(ROCIO);
  });

  it('un 422 queda en cada campo, con su código', async () => {
    openRocio();
    const saving = store.replaceProfiles(
      [{ profileId: CAJERO, allBranches: false, branchIds: [] }],
      ' ',
    );
    http.expectOne(`/api/users/${ROCIO}/profiles`).flush(
      {
        code: 'VALIDATION_FAILED',
        traceId: 'a',
        errors: [
          { field: 'reason', code: 'REQUIRED', message: 'x' },
          { field: 'assignments[0].branchIds', code: 'REQUIRED', message: 'x' },
        ],
      },
      { status: 422, statusText: 'Unprocessable' },
    );
    const outcome = await saving;
    expect(!outcome.ok && outcome.rejection.fields).toEqual({
      reason: 'REQUIRED',
      'assignments[0].branchIds': 'REQUIRED',
    });
  });

  it('pide la vista previa de los perfiles sin guardar nada', async () => {
    openRocio();
    const previewing = store.preview([
      { profileId: CAJERO, allBranches: false, branchIds: [MIRAFLORES] },
    ]);
    http
      .expectOne(`/api/users/${ROCIO}/profiles/preview`)
      .flush({ newModules: [{ code: 'sales', name: 'Ventas' }], needsCode: true });
    expect(await previewing).toEqual({
      ok: true,
      value: { newModules: [{ code: 'sales', name: 'Ventas' }], needsCode: true },
    });
  });

  it('solo deja los perfiles encendidos para asignar (FR-017)', () => {
    store.loadProfiles();
    http.expectOne('/api/profiles').flush([
      { id: CAJERO, name: 'Cajero', active: true },
      { id: 'apagado', name: 'Antiguo', active: false },
    ]);
    expect(store.profiles()).toEqual([{ id: CAJERO, name: 'Cajero' }]);
  });

  it('CU-19-E21 el usuario ocupado se corrige en su campo', async () => {
    const saving = store.create(
      {
        displayName: 'José Ramos',
        username: 'JRamos',
        email: null,
        assignment: { profileId: CAJERO, allBranches: false, branchIds: [MIRAFLORES] },
      },
      'clave',
    );
    http
      .expectOne({ method: 'POST', url: '/api/users' })
      .flush({ code: 'USERNAME_TAKEN', traceId: 't' }, { status: 409, statusText: 'Conflict' });
    expect(await saving).toMatchObject({
      ok: false,
      rejection: { fields: { username: 'USERNAME_TAKEN' } },
    });
  });

  describe('cuidar la cuenta (CU-19 historia 6)', () => {
    const url = `/api/users/${ROCIO}`;
    const reply = async (request: TestRequest, body: object) => {
      request.flush(body, { headers: { ETag: '"8"' } });
      await new Promise((resolve) => setTimeout(resolve));
    };
    const version = () => {
      const detail = store.detail();
      return detail.status === 'ready' ? detail.version : null;
    };

    it.each([
      ['CU-19-E39 desbloquea', 'unlock', () => store.unlock(), null],
      ['CU-19-E41 cierra sus sesiones', 'close-sessions', () => store.closeSessions(), null],
      [
        'CU-19-E36 quita su celular',
        'remove-phone',
        () => store.removePhone('Lo perdió'),
        { identityChecked: true, reason: 'Lo perdió' },
      ],
    ])('%s y muestra la ficha como quedó', async (_, path, act, body) => {
      openRocio();
      const acting = act();
      const request = http.expectOne({ method: 'POST', url: `${url}/${path}` });
      expect(request.request.body).toEqual(body);
      await reply(request, rocio);
      expect((await acting).ok).toBe(true);
      http.expectOne((r) => r.url === '/api/users').flush(page);
      expect(version()).toBe('"8"');
    });

    it('CU-19-E42 da de baja con el motivo y la versión que vio', async () => {
      openRocio();
      const acting = store.deactivate('Dejó la empresa');
      const request = http.expectOne({ method: 'POST', url: `${url}/deactivate` });
      expect(request.request.headers.get('If-Match')).toBe('"7"');
      expect(request.request.body).toEqual({ reason: 'Dejó la empresa' });
      await reply(request, { ...rocio, status: 'INACTIVE' });
      expect((await acting).ok).toBe(true);
      http.expectOne((r) => r.url === '/api/users').flush(page);
      expect(version()).toBe('"8"');
    });

    it('CU-19-E40 da una contraseña y la devuelve para mostrarla una vez', async () => {
      openRocio();
      const acting = store.givePassword();
      const request = http.expectOne({ method: 'POST', url: `${url}/temporary-password` });
      await reply(request, { user: rocio, temporaryPassword: 'cable-mesa', expiresAt: null });
      const outcome = await acting;
      http.expectOne((r) => r.url === '/api/users').flush(page);
      expect(outcome.ok && outcome.value.temporaryPassword).toBe('cable-mesa');
      expect(version()).toBe('"8"');
      expect(JSON.stringify(store.detail())).not.toContain('cable-mesa');
    });

    it('CU-19-E43 reactiva con la versión que vio y devuelve la contraseña nueva', async () => {
      openRocio();
      const acting = store.reactivate();
      const request = http.expectOne({ method: 'POST', url: `${url}/reactivate` });
      expect(request.request.headers.get('If-Match')).toBe('"7"');
      await reply(request, { user: rocio, temporaryPassword: 'cable-mesa', expiresAt: null });
      const outcome = await acting;
      http.expectOne((r) => r.url === '/api/users').flush(page);
      expect(outcome.ok && outcome.value.temporaryPassword).toBe('cable-mesa');
    });

    it('si mientras tanto eligió a otra persona, su ficha no se reemplaza', async () => {
      openRocio();
      const acting = store.unlock();
      const request = http.expectOne({ method: 'POST', url: `${url}/unlock` });
      store.choose('otra');
      http.expectOne('/api/users/otra').flush({ ...rocio, id: 'otra' });
      await reply(request, rocio);
      expect((await acting).ok).toBe(true);
      http.expectOne((r) => r.url === '/api/users').flush(page);
      const detail = store.detail();
      expect(detail.status === 'ready' && detail.user.id).toBe('otra');
    });
  });
});
