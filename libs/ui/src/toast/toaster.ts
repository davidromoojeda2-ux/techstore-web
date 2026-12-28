import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  linkedSignal,
} from '@angular/core';
import { Icon } from '../icon/icon';
import { Toast, Toasts } from './toasts';

const SECONDS = 6;
/** Con un botón hace falta más tiempo para leer y decidir. */
const SECONDS_WITH_ACTION = 10;

/** El lugar de los avisos de resultado. El marco de la aplicación lo pone una sola vez. */
@Component({
  selector: 'ts-toaster',
  imports: [Icon],
  templateUrl: './toaster.html',
  styleUrl: './toaster.scss',
  host: {
    '(pointerover)': 'hovered.set(true)',
    '(pointerleave)': 'hovered.set(false)',
    '(focusin)': 'enter($event)',
    '(focusout)': 'focused.set(false)',
    '(keydown.escape)': 'close()',
  },
})
export class Toaster {
  private readonly toasts = inject(Toasts);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Lo que tenía el teclado antes de llegar al aviso. */
  private previous: HTMLElement | null = null;

  protected readonly toast = this.toasts.current;
  /** Con @for, un aviso igual al anterior se dibuja de nuevo y se vuelve a leer. */
  protected readonly shown = computed(() => [this.toast()].filter((toast) => toast !== null));
  // Vuelven a falso con cada aviso: el que se va no avisa que el mouse salió de él
  protected readonly hovered = linkedSignal({ source: this.toast, computation: () => false });
  protected readonly focused = linkedSignal({ source: this.toast, computation: () => false });

  constructor() {
    effect((onCleanup) => {
      const toast = this.toast();
      if (toast && !this.hovered() && !this.focused()) {
        const seconds = toast.action ? SECONDS_WITH_ACTION : SECONDS;
        const timer = setTimeout(() => this.toasts.dismiss(), seconds * 1000);
        onCleanup(() => clearTimeout(timer));
      }
    });
    // Puede nombrar a una persona: si la pantalla sale, no espera a quien entre después
    inject(DestroyRef).onDestroy(() => this.toasts.dismiss());
  }

  protected enter(event: FocusEvent): void {
    const from = event.relatedTarget;
    if (from instanceof HTMLElement && !this.host.contains(from)) {
      this.previous = from;
    }
    this.focused.set(true);
  }

  protected run(toast: Toast): void {
    this.close();
    toast.action?.run();
  }

  protected close(): void {
    if (this.host.contains(document.activeElement)) {
      this.previous?.focus();
    }
    this.toasts.dismiss();
  }
}
