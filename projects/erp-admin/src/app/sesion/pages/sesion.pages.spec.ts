import { TestBed } from '@angular/core/testing';
import { Session } from '@techstore/auth';
import texts from '@techstore/i18n';
import { SesionVencidaPage } from './sesion-vencida.page';
import { SinAccesoPage } from './sin-acceso.page';

const { SESSION_EXPIRED, NO_ACCESS } = texts.session.notices;

describe('avisos de sesión', () => {
  const session = { signIn: vi.fn() };

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({ providers: [{ provide: Session, useValue: session }] });
  });

  it.each([
    { name: 'H1-E16 sesión vencida', page: SesionVencidaPage, notice: SESSION_EXPIRED },
    { name: 'cuenta sin acceso', page: SinAccesoPage, notice: NO_ACCESS },
  ])('$name: explica qué pasó y espera a la persona', async ({ page, notice }) => {
    const fixture = TestBed.createComponent<unknown>(page);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toBe(notice.heading);
    expect(element.textContent).toContain(notice.message);
    // Si volviera sola, quien no tiene acceso quedaría dando vueltas
    expect(session.signIn).not.toHaveBeenCalled();

    const button = element.querySelector('button');
    expect(button?.textContent.trim()).toBe(notice.action);
    button?.click();
    expect(session.signIn).toHaveBeenCalledOnce();
  });

  it('la regla muestra los 30 minutos completos', async () => {
    const fixture = TestBed.createComponent(SesionVencidaPage);
    await fixture.whenStable();
    const ruler = (fixture.nativeElement as HTMLElement).querySelector('ts-time-ruler');
    expect(ruler?.querySelectorAll('.tick')).toHaveLength(31);
    expect(ruler?.classList).toContain('over');
  });
});
