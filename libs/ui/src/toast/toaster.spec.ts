import { TestBed } from '@angular/core/testing';
import { Toaster, Toasts } from '@techstore/ui';

describe('Toaster', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });

  afterEach(() => {
    vi.useRealTimers();
    document.querySelectorAll('.before').forEach((element) => element.remove());
  });

  function render() {
    const fixture = TestBed.createComponent(Toaster);
    const host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    const toasts = TestBed.inject(Toasts);
    fixture.detectChanges();
    const pass = (seconds: number) => {
      vi.advanceTimersByTime(seconds * 1000);
      fixture.detectChanges();
    };
    return {
      fixture,
      host,
      toasts,
      pass,
      show: (text: string, action?: { label: string; run: () => void }) => {
        toasts.show(text, action);
        fixture.detectChanges();
      },
      text: () => host.querySelector('p')?.textContent?.trim() ?? null,
      button: () => host.querySelector('button') as HTMLButtonElement,
      send: (event: Event) => {
        (event.bubbles ? host.querySelector('.toast') : host)?.dispatchEvent(event);
        fixture.detectChanges();
      },
    };
  }

  /** Un control de la pantalla que tenía el teclado antes de llegar al aviso. */
  function previous(): HTMLButtonElement {
    const button = document.createElement('button');
    button.className = 'before';
    document.body.append(button);
    button.focus();
    return button;
  }

  it('el lector de pantalla lo lee: la zona existe antes que el aviso', () => {
    const screen = render();
    const zone = screen.host.querySelector('[role=status]');
    expect(zone).not.toBeNull();
    screen.show('Perfil guardado.');
    expect(zone?.textContent).toContain('Perfil guardado.');
  });

  it('se va solo a los 6 segundos', () => {
    const screen = render();
    screen.show('Perfil guardado.');
    screen.pass(5.9);
    expect(screen.text()).toBe('Perfil guardado.');
    screen.pass(0.2);
    expect(screen.text()).toBeNull();
  });

  it('con botón dura 10 segundos', () => {
    const screen = render();
    screen.show('Pediste Audífonos JBL.', { label: 'Deshacer', run: () => undefined });
    screen.pass(9.9);
    expect(screen.text()).toBe('Pediste Audífonos JBL.');
    screen.pass(0.2);
    expect(screen.text()).toBeNull();
  });

  it('uno a la vez: el nuevo reemplaza al anterior y empieza su propio tiempo', () => {
    const screen = render();
    screen.show('Datos guardados.');
    screen.pass(5);
    screen.show('Perfil guardado.');
    expect(screen.host.querySelectorAll('.toast')).toHaveLength(1);
    screen.pass(5);
    expect(screen.text()).toBe('Perfil guardado.');
  });

  it('repetir la misma frase la vuelve a leer, sin quejas de Angular', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const screen = render();
    screen.show('Datos guardados.');
    const first = screen.host.querySelector('.toast');
    screen.show('Datos guardados.');
    expect(screen.host.querySelector('.toast')).not.toBe(first);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('espera mientras tenga el mouse encima', () => {
    const screen = render();
    screen.show('Perfil guardado.');
    screen.send(new Event('pointerover', { bubbles: true }));
    screen.pass(60);
    expect(screen.text()).toBe('Perfil guardado.');
    screen.send(new Event('pointerleave'));
    screen.pass(6.1);
    expect(screen.text()).toBeNull();
  });

  it('espera mientras tenga el teclado', () => {
    const screen = render();
    screen.show('Pediste Audífonos JBL.', { label: 'Deshacer', run: () => undefined });
    screen.button().focus();
    screen.fixture.detectChanges();
    screen.pass(60);
    expect(screen.text()).toBe('Pediste Audífonos JBL.');
    screen.button().blur();
    screen.fixture.detectChanges();
    screen.pass(10.1);
    expect(screen.text()).toBeNull();
  });

  it('que uno se fuera con el mouse encima no deja fijo al siguiente', () => {
    const screen = render();
    screen.show('Datos guardados.');
    screen.send(new Event('pointerover', { bubbles: true }));
    screen.show('Perfil guardado.');
    screen.pass(6.1);
    expect(screen.text()).toBeNull();
  });

  it('el botón actúa una vez, cierra el aviso y devuelve el teclado', () => {
    const screen = render();
    const before = previous();
    const run = vi.fn();
    screen.show('Pediste Audífonos JBL.', { label: 'Deshacer', run });
    screen.button().focus();
    screen.button().click();
    screen.fixture.detectChanges();
    expect(run).toHaveBeenCalledOnce();
    expect(screen.text()).toBeNull();
    expect(document.activeElement).toBe(before);
  });

  it('lo que avisa el botón al terminar queda a la vista', () => {
    const screen = render();
    screen.show('Pediste Audífonos JBL.', {
      label: 'Deshacer',
      run: () => screen.toasts.show('Listo, ya no se pide.'),
    });
    screen.button().click();
    screen.fixture.detectChanges();
    expect(screen.text()).toBe('Listo, ya no se pide.');
  });

  it('Escape lo cierra sin hacer nada y devuelve el teclado', () => {
    const screen = render();
    const before = previous();
    const run = vi.fn();
    screen.show('Pediste Audífonos JBL.', { label: 'Deshacer', run });
    screen.button().focus();
    screen.button().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    screen.fixture.detectChanges();
    expect(run).not.toHaveBeenCalled();
    expect(screen.text()).toBeNull();
    expect(document.activeElement).toBe(before);
  });

  it('si la pantalla entera sale, el aviso no reaparece al volver', () => {
    const screen = render();
    screen.show('Datos de Lucía Paredes guardados.');
    screen.fixture.destroy();
    expect(screen.toasts.current()).toBeNull();
  });
});
