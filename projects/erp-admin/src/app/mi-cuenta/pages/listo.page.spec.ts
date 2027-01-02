import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Access } from '@techstore/auth';
import texts from '@techstore/i18n';
import { Toasts } from '@techstore/ui';
import { ListoPage } from './listo.page';

@Component({ template: 'Mi cuenta' })
class Account {}

const { back } = texts.account;

describe('el regreso de la página de ingreso', () => {
  const renew = vi.fn(() => Promise.resolve());
  let http: HttpTestingController;
  let page: HTMLElement;

  beforeEach(async () => {
    renew.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClientTesting(),
        { provide: Access, useValue: { renew } },
        provideRouter([
          { path: 'mi-cuenta/listo', component: ListoPage },
          { path: 'mi-cuenta', component: Account },
        ]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create('/mi-cuenta/listo');
    page = harness.fixture.nativeElement as HTMLElement;
    document.body.append(page);
  });

  afterEach(() => http.verify());

  const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
  const ask = () => http.expectOne('http://localhost/api/me/account-changes/settle');
  const answer = async (...changes: string[]) => {
    ask().flush({ changes });
    await settle();
  };
  const url = () => TestBed.inject(Router).url;
  const toast = () => TestBed.inject(Toasts).current()?.text;
  const press = (label: string) =>
    [...page.querySelectorAll<HTMLElement>('button, a')]
      .find((item) => item.textContent?.trim() === label)
      ?.click();

  it('mientras pregunta, no dice que se guardó', async () => {
    expect(page.querySelector('[role=status]')?.textContent).toBe(back.checking);
    expect(toast()).toBeUndefined();
    await answer();
  });

  it.each(['PASSWORD_CHANGED', 'PHONE_CHANGED', 'PHONE_CONNECTED'] as const)(
    'CU-08-E35, E38 y E40 con %s lo cuenta y sigue a Mi cuenta',
    async (change) => {
      await answer(change);
      expect(url()).toBe('/mi-cuenta');
      expect(toast()).toBe(back.changes[change]);
    },
  );

  it('CU-08-E59 tras cambiar algo pregunta otra vez por el aviso, antes de mostrar Mi cuenta', async () => {
    let arrives: (() => void) | undefined;
    renew.mockReturnValueOnce(new Promise((resolve) => (arrives = resolve)));
    await answer('PASSWORD_CHANGED');
    expect(url()).toBe('/mi-cuenta/listo');
    arrives?.();
    await settle();
    expect(url()).toBe('/mi-cuenta');
  });

  it('CU-08-E39 si canceló, vuelve a Mi cuenta sin decir nada', async () => {
    await answer();
    expect(url()).toBe('/mi-cuenta');
    expect(toast()).toBeUndefined();
  });

  it('un celular que se borró se queda a la vista, con el camino para hacerlo bien', async () => {
    await answer('PHONE_DISCARDED');
    expect(page.textContent).toContain(back.discarded.heading);
    expect(toast()).toBeUndefined();
    press(back.discarded.action);
    await settle();
    expect(url()).toBe('/mi-cuenta');
  });

  it('con 503 dice que falta terminar y «Reintentar» pregunta otra vez', async () => {
    ask().flush(
      { code: 'IDENTITY_PROVIDER_UNAVAILABLE', traceId: 't-1' },
      { status: 503, statusText: 'Error' },
    );
    await settle();
    const alert = page.querySelector('[role=alert]')?.textContent;
    expect(alert).toContain(back.failed.heading);
    expect(alert).not.toContain('t-1');

    press(texts.failures.retry);
    await settle();
    expect(document.activeElement).toBe(page.querySelector('h1'));
    await answer('PASSWORD_CHANGED');
    expect(url()).toBe('/mi-cuenta');
    expect(toast()).toBe(back.changes.PASSWORD_CHANGED);
  });
});
