import { Injectable, signal } from '@angular/core';

export interface ToastAction {
  readonly label: string;
  readonly run: () => void;
}

export interface Toast {
  /** Distinto en cada aviso, aunque la frase se repita. */
  readonly id: number;
  readonly text: string;
  readonly action?: ToastAction;
}

/**
 * Cuenta algo que ya pasó, desde cualquier pantalla (docs/04, regla 9). Un error, una pregunta o lo
 * que haya que corregir no van aquí: se quedan a la vista.
 */
@Injectable({ providedIn: 'root' })
export class Toasts {
  private readonly shown = signal<Toast | null>(null);
  private last = 0;

  /** Uno a la vez: el nuevo reemplaza al anterior. */
  readonly current = this.shown.asReadonly();

  /** @param action un solo botón: «Deshacer», si el servidor puede, o el paso que sigue */
  show(text: string, action?: ToastAction): void {
    this.shown.set({ id: ++this.last, text, action });
  }

  dismiss(): void {
    this.shown.set(null);
  }
}
