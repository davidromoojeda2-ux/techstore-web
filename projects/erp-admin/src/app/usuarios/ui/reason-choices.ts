import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import texts from '@techstore/i18n';
import { FieldControl, FormField } from '@techstore/ui';

let next = 0;

/**
 * El motivo con un toque; «Otro» abre dónde escribirlo. Sigue siendo obligatorio (FR-036). Lo que
 * se elige o se escribe es el motivo que se guarda.
 */
@Component({
  selector: 'erp-reason-choices',
  imports: [FormField, FieldControl],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './reason-choices.html',
  styleUrl: './reason-choices.scss',
})
export class ReasonChoices {
  readonly choices = input.required<readonly string[]>();
  readonly error = input<string | null>(null);
  /** El motivo que queda en cada cambio: el elegido o el escrito en «Otro», aunque esté vacío. */
  readonly reasonChange = output<string>();

  protected readonly texts = texts.users.form;
  protected readonly id = `erp-reason-${++next}`;
  protected readonly picked = signal('');
  protected readonly other = computed(() => this.picked() === this.texts.reasonOther);

  protected pick(choice: string): void {
    this.picked.set(choice);
    this.reasonChange.emit(choice === this.texts.reasonOther ? '' : choice);
  }

  protected write(event: Event): void {
    this.reasonChange.emit((event.target as HTMLTextAreaElement).value);
  }
}
