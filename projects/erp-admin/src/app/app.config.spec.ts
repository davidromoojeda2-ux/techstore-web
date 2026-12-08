import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MeService, MyProfile } from '@techstore/api-client';
import { appConfig } from './app.config';

describe('appConfig', () => {
  it('llama a la API con rutas relativas, para que viajen la cookie y el token CSRF', () => {
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, provideHttpClientTesting()],
    });
    const ana: MyProfile = {
      userId: '01940000-0000-7000-8000-000000000001',
      displayName: 'Ana Torres',
      branches: [{ id: '01940000-0000-7000-8000-000000000101', name: 'Miraflores' }],
    };
    let received: MyProfile | undefined;

    TestBed.inject(MeService)
      .getMyProfile()
      .subscribe((profile) => (received = profile));
    TestBed.inject(HttpTestingController).expectOne('/api/me').flush(ana);

    expect(received).toEqual(ana);
  });
});
