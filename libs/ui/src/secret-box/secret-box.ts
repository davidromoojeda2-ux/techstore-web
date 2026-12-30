import { booleanAttribute, Component, input, signal } from '@angular/core';
import { Button } from '../button/button';

/**
 * Un secreto que se ve una sola vez, como la contraseña temporal: grande, para leerlo frente a la
 * persona, y con su botón para copiarlo.
 */
@Component({
  selector: 'ts-secret-box',
  imports: [Button],
  templateUrl: './secret-box.html',
  styleUrl: './secret-box.scss',
  host: { '[class.large]': 'large()' },
})
export class SecretBox {
  readonly value = input.required<string>();
  readonly copyLabel = input.required<string>();
  readonly copiedLabel = input.required<string>();
  readonly copyFailedLabel = input.required<string>();
  /** Más grande y sin caja, para un código corto que alguien copia a mano en otro equipo. */
  readonly large = input(false, { transform: booleanAttribute });

  protected readonly notice = signal('');

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.value());
      this.notice.set(this.copiedLabel());
    } catch {
      this.notice.set(this.copyFailedLabel());
    }
  }
}
