import { Component, computed, ElementRef, input, output, signal, viewChild } from '@angular/core';
import { ActionButton } from '../action-button/action-button';
import { Banner } from '../banner/banner';
import { Button } from '../button/button';
import { FieldControl, FormField } from '../form-field/form-field';

/**
 * Lo que va a pasar y, debajo, el motivo obligatorio. Si lo de arriba también hay que completarlo,
 * `pending` deja el botón apagado y `tried` avisa que lo tocaron, para marcar qué falta.
 */
@Component({
  selector: 'ts-reason-form',
  imports: [ActionButton, Banner, Button, FieldControl, FormField],
  templateUrl: './reason-form.html',
  styleUrl: './reason-form.scss',
})
export class ReasonForm {
  private readonly field = viewChild.required<ElementRef<HTMLTextAreaElement>>('field');

  readonly label = input.required<string>();
  /** La frase del campo si falta el motivo o el servidor lo rechazó. */
  readonly missingText = input.required<string>();
  readonly cancelLabel = input.required<string>();
  readonly example = input.required<string>();
  readonly submitLabel = input.required<string>();
  readonly busyLabel = input.required<string>();
  readonly variant = input<'primary' | 'danger'>('primary');
  readonly busy = input(false);
  /** Si el servidor rechazó el motivo. */
  readonly rejected = input(false);
  /** Lo que no es del motivo, ya en palabras. */
  readonly problem = input<string | null>(null);
  /** Falta algo de lo que va encima del motivo. */
  readonly pending = input(false);
  /** Tocaron el botón, falte algo o no. */
  readonly tried = output();
  readonly submitted = output<string>();
  readonly cancelled = output();

  protected readonly reason = signal('');
  protected readonly left = signal(false);
  protected readonly missing = computed(() => !this.reason().trim());
  protected readonly error = computed(() =>
    this.rejected() || (this.left() && this.missing()) ? this.missingText() : null,
  );

  protected submit(event: Event): void {
    event.preventDefault();
    this.tried.emit();
    if (this.missing()) {
      this.left.set(true);
      // Lo de arriba va primero: quien lo puso lleva el teclado ahí
      if (!this.pending()) {
        this.field().nativeElement.focus();
      }
    } else if (!this.pending()) {
      this.submitted.emit(this.reason().trim());
    }
  }
}
