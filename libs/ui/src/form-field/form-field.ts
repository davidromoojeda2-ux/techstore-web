import {
  booleanAttribute,
  Component,
  computed,
  Directive,
  inject,
  input,
  ViewEncapsulation,
} from '@angular/core';

let next = 0;

/**
 * Un dato con su etiqueta, su ayuda y su error junto al campo (RNF-29). El campo va dentro, con
 * `tsControl`, y recibe solo el id, la descripción y el estado inválido.
 */
@Component({
  selector: 'ts-form-field',
  template: `
    <label class="ts-form-field-label" [class.ts-form-field-label-hidden]="hideLabel()" [for]="id">
      {{ label() }}
    </label>
    <ng-content />
    @if (hint(); as text) {
      <p class="ts-form-field-hint" [id]="hintId">{{ text }}</p>
    }
    @if (error(); as text) {
      <p class="ts-form-field-error" [id]="errorId">{{ text }}</p>
    }
  `,
  styleUrl: './form-field.scss',
  // Los estilos llegan al campo que pone quien lo usa
  encapsulation: ViewEncapsulation.None,
  host: { class: 'ts-form-field' },
})
export class FormField {
  readonly label = input.required<string>();
  readonly hint = input<string>();
  /** El texto del error, o nada si el dato está bien. */
  readonly error = input<string | null>();
  /** Solo si algo a la vista ya dice qué es, como en la barra de filtros. */
  readonly hideLabel = input(false, { transform: booleanAttribute });

  readonly id = `ts-field-${++next}`;
  readonly hintId = `${this.id}-hint`;
  readonly errorId = `${this.id}-error`;
  readonly describedBy = computed(
    () =>
      [this.error() ? this.errorId : '', this.hint() ? this.hintId : '']
        .filter(Boolean)
        .join(' ') || null,
  );
}

@Directive({
  selector: 'input[tsControl], select[tsControl], textarea[tsControl]',
  host: {
    class: 'ts-control',
    '[id]': 'field.id',
    '[attr.aria-describedby]': 'field.describedBy()',
    '[attr.aria-invalid]': 'field.error() ? true : null',
  },
})
export class FieldControl {
  protected readonly field = inject(FormField);
}
