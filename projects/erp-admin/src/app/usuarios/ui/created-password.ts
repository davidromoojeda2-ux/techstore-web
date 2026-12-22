import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import texts from '@techstore/i18n';
import { Button, SecretBox } from '@techstore/ui';
import { CreatedUser } from '../models';

/**
 * La contraseña temporal, una sola vez (FR-021). Si un reintento encontró la cuenta ya creada, el
 * servidor no la repite: se dice eso en su lugar.
 */
@Component({
  selector: 'erp-created-password',
  imports: [Button, SecretBox],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (result().temporaryPassword; as password) {
      <p>{{ texts.message }}</p>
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
      <p>{{ texts.repeated }}</p>
      <div>
        <button ts-button (click)="done.emit()">{{ texts.close }}</button>
      </div>
    }
  `,
  styleUrl: './created-password.scss',
})
export class CreatedPassword {
  readonly result = input.required<CreatedUser>();
  readonly done = output();

  protected readonly texts = texts.users.created;
}
