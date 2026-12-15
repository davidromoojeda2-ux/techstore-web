import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Failure, Session } from '@techstore/auth';
import texts from '@techstore/i18n';
import { InicioState, InicioStore } from '../data/inicio.store';
import { InicioPage } from './inicio.page';

const ana: InicioState = {
  status: 'ready',
  name: 'Ana Torres',
  branches: [
    { id: '01940000-0000-7000-8000-000000000101', name: 'Miraflores' },
    { id: '01940000-0000-7000-8000-000000000102', name: 'San Isidro' },
  ],
};

describe('Inicio', () => {
  const state = signal<InicioState>({ status: 'loading' });
  const store = { state, load: vi.fn() };
  const closing = signal(false);
  const closeFailure = signal<Failure | undefined>(undefined);
  const session = { closing, closeFailure, close: vi.fn(), keepOpen: vi.fn() };
  let fixture: ComponentFixture<InicioPage>;
  let page: HTMLElement;

  beforeEach(async () => {
    state.set({ status: 'loading' });
    closing.set(false);
    closeFailure.set(undefined);
    vi.resetAllMocks();
    TestBed.configureTestingModule({ providers: [{ provide: Session, useValue: session }] });
    TestBed.overrideComponent(InicioPage, {
      set: { providers: [{ provide: InicioStore, useValue: store }] },
    });
    fixture = TestBed.createComponent(InicioPage);
    page = fixture.nativeElement as HTMLElement;
    document.body.append(page);
    await fixture.whenStable();
  });

  async function show(next: InicioState) {
    state.set(next);
    await fixture.whenStable();
  }

  const names = () => [...page.querySelectorAll('li')].map((item) => item.textContent?.trim());
  const alert = () => page.querySelector('[role=alert]')?.textContent;
  const status = () => page.querySelector('[role=status]')?.textContent;
  const button = (label: string) =>
    [...page.querySelectorAll('button')].find((item) => item.textContent?.trim() === label);

  it('pide los datos al abrir y avisa que está cargando', () => {
    expect(store.load).toHaveBeenCalledOnce();
    expect(status()).toBe(texts.home.loading);
    expect(page.querySelector('h1')?.textContent?.trim()).toBe(texts.home.title);
  });

  it('H1-E2 muestra el nombre y las sucursales', async () => {
    await show(ana);
    expect(page.querySelector('h1')?.textContent).toContain('Ana Torres');
    expect(names()).toEqual(['Miraflores', 'San Isidro']);
    expect(page.querySelector('ts-loading')).toBeNull();
  });

  it('H1-E6 a quien no tiene sucursal le dice que avise al administrador', async () => {
    await show({ status: 'ready', name: 'Rocío Salinas', branches: [] });
    const empty = page.querySelector('ts-empty-state')?.textContent;
    expect(page.querySelector('h1')?.textContent).toContain('Rocío Salinas');
    expect(empty).toContain(texts.home.noBranches.heading);
    expect(empty).toContain(texts.home.noBranches.message);
    expect(names()).toEqual([]);
  });

  it('si el servidor no responde, «Reintentar» vuelve a pedir los datos', async () => {
    await show({ status: 'failed', failure: { reason: 'unreachable' } });
    expect(alert()).toContain(texts.failures.unreachable.heading);
    expect(alert()).not.toContain(texts.failures.code);

    button(texts.failures.retry)?.click();
    expect(store.load).toHaveBeenCalledTimes(2);
    // El botón desaparece: sin esto el teclado volvería al principio de la página
    expect(document.activeElement).toBe(page.querySelector('h1'));
  });

  it('un error inesperado muestra el código de la solicitud (H1-E25)', async () => {
    const traceId = '4bf92f3577b34da6a3ce929d0e0e4736';
    await show({ status: 'failed', failure: { reason: 'unexpected', traceId } });
    expect(alert()).toContain(texts.failures.unexpected.heading);
    expect(alert()).toContain(traceId);
  });

  it('H1-E13 al cerrar la sesión los datos salen de la pantalla', async () => {
    await show(ana);
    button(texts.session.close)?.click();
    expect(session.close).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(page.querySelector('h1'));

    closing.set(true);
    await fixture.whenStable();
    expect(page.textContent).not.toContain('Ana Torres');
    expect(page.textContent).not.toContain('Miraflores');
    expect(status()).toBe(texts.session.closing);
  });

  it('si el cierre falla lo dice, sin datos, y permite repetir o volver', async () => {
    await show(ana);
    closeFailure.set({ reason: 'unreachable' });
    await fixture.whenStable();
    expect(alert()).toContain(texts.session.closeFailed.heading);
    expect(page.textContent).not.toContain('Ana Torres');
    expect(page.textContent).not.toContain('Miraflores');

    button(texts.failures.retry)?.click();
    expect(session.close).toHaveBeenCalledOnce();
    button(texts.session.keepOpen)?.click();
    expect(session.keepOpen).toHaveBeenCalledOnce();
    // La respuesta pudo perderse con la sesión ya cerrada: los datos se piden otra vez
    expect(store.load).toHaveBeenCalledTimes(2);
    expect(document.activeElement).toBe(page.querySelector('h1'));
  });

  it('también se puede cerrar la sesión cuando los datos no llegan', async () => {
    await show({ status: 'failed', failure: { reason: 'unreachable' } });
    button(texts.session.close)?.click();
    expect(session.close).toHaveBeenCalledOnce();
  });
});
