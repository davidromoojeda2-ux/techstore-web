import {
  booleanAttribute,
  Component,
  effect,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';

let next = 0;

/**
 * Ventana sobre la pantalla con el `<dialog>` del navegador: deja el teclado dentro, cierra con
 * Esc y devuelve el foco a lo que la abrió. Quien la usa decide cuándo está abierta.
 */
@Component({
  selector: 'ts-dialog',
  templateUrl: './dialog.html',
  styleUrl: './dialog.scss',
})
export class Dialog {
  private readonly element = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  readonly heading = input.required<string>();
  readonly open = input(false, { transform: booleanAttribute });
  readonly wide = input(false, { transform: booleanAttribute });
  /** Pidió cerrar con Esc: quien la usa pone `open` en falso. */
  readonly closed = output();

  protected readonly headingId = `ts-dialog-${++next}`;

  constructor() {
    effect(() => {
      const dialog = this.element().nativeElement;
      if (this.open() && !dialog.open) {
        dialog.showModal();
      } else if (!this.open() && dialog.open) {
        dialog.close();
        // Si ya no está lo que la abrió, el navegador tarda en soltar el foco de la ventana cerrada
        dialog.blur();
      }
    });
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    this.closed.emit();
  }

  /** Al insistir con Esc, el navegador la cierra sin permiso: si sigue pedida, vuelve a abrirse. */
  protected onClose(): void {
    const dialog = this.element().nativeElement;
    if (this.open() && !dialog.open) {
      dialog.showModal();
    }
  }
}
