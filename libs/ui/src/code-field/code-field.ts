import { Component, ElementRef, input, model, output, viewChild } from '@angular/core';
import { FieldControl, FormField } from '../form-field/form-field';

const LENGTH = 6;

/**
 * El código de seis números del celular (CU-08). Es un solo campo: se puede pegar con espacios, el
 * teléfono puede proponerlo y el lector de pantalla lo lee como un dato y no como seis.
 */
@Component({
  selector: 'ts-code-field',
  imports: [FieldControl, FormField],
  template: `<ts-form-field [label]="label()" [hint]="hint()" [error]="error()">
    <input
      #field
      tsControl
      type="text"
      inputmode="numeric"
      autocomplete="one-time-code"
      [value]="value()"
      (input)="write()"
      (blur)="left.emit()"
    />
  </ts-form-field>`,
  styleUrl: './code-field.scss',
})
export class CodeField {
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  readonly label = input.required<string>();
  readonly hint = input<string>();
  readonly error = input<string | null>(null);
  readonly value = model('');
  /** Salió del campo: desde aquí se puede decir qué falta. */
  readonly left = output();

  focus(): void {
    const field = this.field().nativeElement;
    field.focus();
    field.select();
  }

  protected write(): void {
    const field = this.field().nativeElement;
    const digits = field.value.replace(/\D/g, '').slice(0, LENGTH);
    // Aquí y no por el enlace: si el valor no cambia, Angular no vuelve a escribir el campo
    if (field.value !== digits) {
      field.value = digits;
    }
    this.value.set(digits);
  }
}
