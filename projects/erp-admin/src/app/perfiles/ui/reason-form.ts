import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import texts from '@techstore/i18n';
import { ActionButton, Banner, Button, FieldControl, FormField } from '@techstore/ui';

/** El motivo que piden editar y desactivar (FR-036), debajo de lo que va a pasar. */
@Component({
  selector: 'erp-reason-form',
  imports: [ActionButton, Banner, Button, FieldControl, FormField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './reason-form.html',
  styleUrl: './forms.scss',
})
export class ReasonForm {
  private readonly field = viewChild.required<ElementRef<HTMLTextAreaElement>>('field');

  readonly example = input.required<string>();
  readonly submitLabel = input.required<string>();
  readonly busyLabel = input.required<string>();
  readonly variant = input<'primary' | 'danger'>('primary');
  readonly busy = input(false);
  /** Si el servidor rechazó el motivo. */
  readonly rejected = input(false);
  /** Lo que no es del motivo, ya en palabras. */
  readonly problem = input<string | null>(null);
  readonly submitted = output<string>();
  readonly cancelled = output();

  protected readonly texts = texts.profiles;
  protected readonly reason = signal('');
  protected readonly left = signal(false);
  protected readonly missing = computed(() => !this.reason().trim());
  protected readonly error = computed(() =>
    this.rejected() || (this.left() && this.missing()) ? this.texts.errors.reason : null,
  );

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.missing()) {
      this.left.set(true);
      this.field().nativeElement.focus();
    } else {
      this.submitted.emit(this.reason().trim());
    }
  }
}
