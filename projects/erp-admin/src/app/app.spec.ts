import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Browser } from '@techstore/auth';
import texts from '@techstore/i18n';
import { Subject } from 'rxjs';
import { App } from './app';
import { appConfig } from './app.config';

@Component({ template: '' })
class Blank {}

describe('arranque', () => {
  it('mientras no se sabe qué pantalla abrir, dice que está cargando', async () => {
    const allowed = new Subject<boolean>();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: '**',
            canMatch: [() => allowed],
            component: Blank,
          },
        ]),
      ],
    });
    const fixture = TestBed.createComponent(App);
    const page = fixture.nativeElement as HTMLElement;
    const started = TestBed.inject(Router).navigateByUrl('/');
    await vi.waitFor(() =>
      expect(page.querySelector('[role=status]')?.textContent).toBe(texts.access.checking),
    );

    allowed.next(true);
    await started;
    fixture.detectChanges();
    expect(page.querySelector(':scope > ts-loading')).toBeNull();
  });
});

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
    // El menú no adelanta módulos: Inicio es de todos
    expect(page?.querySelector('nav')?.getAttribute('aria-label')).toBe(texts.menu.label);

    TestBed.inject(HttpTestingController)
      .expectOne('/api/me/authorization')
      .flush({ code: 'UNAUTHENTICATED' }, { status: 401, statusText: 'Unauthorized' });
    expect(browser.replace).toHaveBeenCalledExactlyOnceWith('/oauth2/start');
  });

  it.each([
    ['/', texts.home.tab],
    ['/ingreso?error=LOGIN_UNAVAILABLE', texts.session.tab],
    ['/sesion/vencida', texts.session.tabs.expired],
    ['/sesion/sin-acceso', texts.session.tabs.noAccess],
  ])('%s tiene su propio nombre en la pestaña', async (url, title) => {
    await RouterTestingHarness.create(url);
    expect(TestBed.inject(Title).getTitle()).toBe(title);
  });

  it.each([
    ['/ingreso?error=LOGIN_UNAVAILABLE', texts.session.notices.LOGIN_UNAVAILABLE],
    ['/sesion/vencida', texts.session.notices.SESSION_EXPIRED],
    ['/sesion/sin-acceso', texts.session.notices.NO_ACCESS],
  ])('%s no muestra el menú ni pide datos', async (url, notice) => {
    const harness = await RouterTestingHarness.create(url);
    const page = harness.routeNativeElement;
    expect(page?.textContent).toContain(notice.heading);
    expect(page?.querySelector('nav')).toBeNull();
    TestBed.inject(HttpTestingController).verify();
  });
});
