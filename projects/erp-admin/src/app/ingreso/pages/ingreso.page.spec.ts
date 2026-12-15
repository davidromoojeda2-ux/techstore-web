import { TestBed } from '@angular/core/testing';
import { Session } from '@techstore/auth';
import texts from '@techstore/i18n';
import { IngresoPage } from './ingreso.page';

describe('/ingreso', () => {
  const session = { signIn: vi.fn() };

  beforeEach(() => {
    session.signIn.mockReset();
    TestBed.configureTestingModule({ providers: [{ provide: Session, useValue: session }] });
  });

  async function open(error?: string) {
    const fixture = TestBed.createComponent(IngresoPage);
    fixture.componentRef.setInput('error', error);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('H1-E13 sin un error abre directamente la página de ingreso', async () => {
    const page = await open();
    expect(session.signIn).toHaveBeenCalledOnce();
    expect(page.querySelector('[role=alert]')).toBeNull();
  });

  it.each(Object.entries(texts.session.notices))(
    '%s explica qué pasó y espera a la persona para volver a entrar',
    async (code, notice) => {
      const page = await open(code);
      const alert = page.querySelector('[role=alert]');
      expect(alert?.textContent).toContain(notice.heading);
      expect(alert?.textContent).toContain(notice.message);
      expect(session.signIn).not.toHaveBeenCalled();

      const button = alert?.querySelector('button');
      expect(button?.textContent).toBe(notice.action);
      button?.click();
      expect(session.signIn).toHaveBeenCalledOnce();
    },
  );

  it.each(['OTRO', 'constructor', '__proto__', ''])(
    'un código desconocido (%j) no repite lo que llegó en la dirección',
    async (code) => {
      const page = await open(code);
      expect(page.querySelector('h2')?.textContent).toBe(
        texts.session.notices.LOGIN_FAILED.heading,
      );
      expect(session.signIn).not.toHaveBeenCalled();
    },
  );
});
