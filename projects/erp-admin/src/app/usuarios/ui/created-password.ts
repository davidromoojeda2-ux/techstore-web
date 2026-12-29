import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';
import texts from '@techstore/i18n';
import { Button, SecretBox } from '@techstore/ui';
import { IssuedPassword } from '../models';

/**
 * La contraseña temporal, una sola vez (FR-021). Si un reintento encontró la cuenta ya creada, el
 * servidor no la repite: se dice eso en su lugar.
 */
@Component({
  selector: 'erp-created-password',
  imports: [Button, SecretBox],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #news class="news" tabindex="-1">
      @if (intro(); as text) {
        <p>{{ text }}</p>
      }
      <p>{{ result().temporaryPassword ? texts.message : texts.repeated }}</p>
    </div>
    @if (result().temporaryPassword; as password) {
      <ts-secret-box
        [value]="password"
        [copyLabel]="texts.copy"
        [copiedLabel]="texts.copied"
        [copyFailedLabel]="texts.copyFailed"
      />
      <div>
        <button ts-button (click)="done.emit()">{{ texts.done }}</button>
      </div>
    } @else {
      <div>
        <button ts-button (click)="done.emit()">{{ texts.close }}</button>
      </div>
    }
  `,
  styleUrl: './created-password.scss',
})
export class CreatedPassword {
  private readonly news = viewChild.required<ElementRef<HTMLElement>>('news');

  readonly result = input.required<IssuedPassword>();
  /** Lo que pasó antes de dar la contraseña, si hay que contarlo. */
  readonly intro = input<string | null>(null);
  readonly done = output();

  protected readonly texts = texts.users.created;

  constructor() {
    // Llega con la ventana ya abierta: con el foco aquí, el lector de pantalla la anuncia
    afterNextRender(() => this.news().nativeElement.focus());
  }
}
