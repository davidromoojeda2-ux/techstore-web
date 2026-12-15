import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Browser } from '@techstore/auth';
import texts from '@techstore/i18n';
import { appConfig } from './app.config';

describe('direcciones del ERP', () => {
  const browser = { go: vi.fn(), replace: vi.fn(), reload: vi.fn() };

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: Browser, useValue: browser },
      ],
    });
  });

  it.each(['/', '/ventas/123'])('H1-E1 %s sin sesión lleva al ingreso', async (url) => {
    const harness = await RouterTestingHarness.create(url);
    const page = harness.routeNativeElement;
    expect(page?.querySelector('nav')?.getAttribute('aria-label')).toBe(texts.menu.label);

    TestBed.inject(HttpTestingController)
      .expectOne('/api/me')
      .flush({ code: 'UNAUTHENTICATED' }, { status: 401, statusText: 'Unauthorized' });
    expect(browser.replace).toHaveBeenCalledExactlyOnceWith('/oauth2/start');
  });

  it('la sesión vencida cambia Inicio por el aviso, sin el menú', async () => {
    const harness = await RouterTestingHarness.create('/');
    TestBed.inject(HttpTestingController)
      .expectOne('/api/me')
      .flush({ code: 'SESSION_EXPIRED' }, { status: 401, statusText: 'Unauthorized' });
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/ingreso?error=SESSION_EXPIRED');
    const page = harness.routeNativeElement;
    expect(page?.textContent).toContain(texts.session.notices.SESSION_EXPIRED.heading);
    expect(page?.querySelector('nav')).toBeNull();
  });
});
