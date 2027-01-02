import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Dialog } from '@techstore/ui';

@Component({
  imports: [Dialog],
  template: `<button (click)="open.set(true)">Crear usuario</button>
    <ts-dialog heading="Crear usuario" [open]="open()" (closed)="open.set(false)">
      <input aria-label="Nombre" />
    </ts-dialog>`,
})
class Host {
  readonly open = signal(false);
}

// jsdom no trae showModal ni close: lo justo para la prueba
beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute('open');
  };
});

describe('Dialog', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    return { fixture, host, dialog: host.querySelector('dialog') as HTMLDialogElement };
  }

  it('se abre con su título y lo cierra quien la usa', async () => {
    const { fixture, host, dialog } = await render();
    expect(dialog.open).toBe(false);
    expect(host.querySelector('h2')).toBeNull();

    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    expect(dialog.open).toBe(true);
    const heading = host.querySelector('h2') as HTMLElement;
    expect(dialog.getAttribute('aria-labelledby')).toBe(heading.id);
    expect(heading.textContent).toBe('Crear usuario');

    fixture.componentInstance.open.set(false);
    await fixture.whenStable();
    expect(dialog.open).toBe(false);
  });

  it('si el navegador la cierra con otro Esc, vuelve a abrirse mientras siga pedida', async () => {
    const { fixture, dialog } = await render();
    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    dialog.close();
    dialog.dispatchEvent(new Event('close'));
    expect(dialog.open).toBe(true);

    fixture.componentInstance.open.set(false);
    await fixture.whenStable();
    dialog.dispatchEvent(new Event('close'));
    expect(dialog.open).toBe(false);
  });

  it('cerrada no se queda con el foco si ya no está lo que la abrió', async () => {
    const { fixture, dialog } = await render();
    document.body.append(fixture.nativeElement);
    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    dialog.tabIndex = -1;
    dialog.focus();
    expect(document.activeElement).toBe(dialog);

    fixture.componentInstance.open.set(false);
    await fixture.whenStable();
    expect(document.activeElement).toBe(document.body);
  });

  it('Esc pide cerrar y no la cierra por su cuenta', async () => {
    const { fixture, dialog } = await render();
    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    const cancel = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(cancel);
    await fixture.whenStable();
    expect(cancel.defaultPrevented).toBe(true);
    expect(fixture.componentInstance.open()).toBe(false);
  });
});
