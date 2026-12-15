import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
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

  it.each([
    ['/', texts.home.tab],
    ['/ingreso?error=SESSION_EXPIRED', texts.session.tab],
  ])('%s tiene su propio nombre en la pestaña', async (url, title) => {
    await RouterTestingHarness.create(url);
    expect(TestBed.inject(Title).getTitle()).toBe(title);
  });

  it('el aviso de sesión vencida no muestra el menú', async () => {
    const harness = await RouterTestingHarness.create('/ingreso?error=SESSION_EXPIRED');
    const page = harness.routeNativeElement;
    expect(page?.textContent).toContain(texts.session.notices.SESSION_EXPIRED.heading);
    expect(page?.querySelector('nav')).toBeNull();
  });
});
