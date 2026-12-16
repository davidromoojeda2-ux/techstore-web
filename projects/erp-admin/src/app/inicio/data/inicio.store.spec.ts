import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MyProfile, provideApi } from '@techstore/api-client';
import { InicioStore } from './inicio.store';

const luis: MyProfile = {
  userId: '01940000-0000-7000-8000-000000000002',
  displayName: 'Luis Rojas',
  branches: [{ id: '01940000-0000-7000-8000-000000000101', name: 'Miraflores' }],
};

describe('InicioStore', () => {
  let http: HttpTestingController;
  let store: InicioStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClientTesting(), provideApi(''), InicioStore],
    });
    http = TestBed.inject(HttpTestingController);
    store = TestBed.inject(InicioStore);
  });

  afterEach(() => http.verify());

  it('H1-E4 entrega el nombre y las sucursales tal como llegan', () => {
    store.load();
    expect(store.state()).toEqual({ status: 'loading' });
    http.expectOne('/api/me').flush(luis);

    expect(store.state()).toEqual({
      status: 'ready',
      name: 'Luis Rojas',
      branches: luis.branches,
    });
  });

  it('si se vuelve a pedir antes de que responda, vale solo la última', () => {
    store.load();
    const first = http.expectOne('/api/me');
    store.load();
    http.expectOne('/api/me').flush(luis);
    expect(first.cancelled).toBe(true);
  });

  it('un error no deja los datos anteriores, y volver a pedir empieza de nuevo', () => {
    store.load();
    http.expectOne('/api/me').flush(luis);
    store.load();
    expect(store.state()).toEqual({ status: 'loading' });

    const problem = { code: 'INTERNAL_ERROR', traceId: '4bf92f3577b34da6a3ce929d0e0e4736' };
    http.expectOne('/api/me').flush(problem, { status: 500, statusText: 'Error' });
    expect(store.state()).toEqual({
      status: 'failed',
      failure: { reason: 'unexpected', traceId: problem.traceId },
    });
  });
});
