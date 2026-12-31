import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';

let next = 0;

/** Encendido o apagado, con el nombre a su izquierda (docs/04: interruptores, no casillas). */
@Component({
  selector: 'ts-switch',
  templateUrl: './switch.html',
  styleUrls: ['./switch.scss', './on-header.scss'],
})
export class Switch {
  private readonly control = viewChild.required<ElementRef<HTMLInputElement>>('control');

  readonly label = input.required<string>();
  readonly checked = model(false);
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Una frase corta debajo del nombre. */
  readonly note = input<string>();
  /** Qué falta, ya en palabras. */
  readonly error = input<string | null>(null);
  /** Solo si algo a la vista ya dice qué es, como el título de una columna. */
  readonly hideLabel = input(false, { transform: booleanAttribute });
  /** Primero hay que confirmar: al tocarlo avisa en `asked` y no cambia hasta que cambie `checked`. */
  readonly waits = input(false, { transform: booleanAttribute });
  readonly asked = output<boolean>();

  protected readonly errorId = `ts-switch-error-${++next}`;
  protected readonly noteId = `${this.errorId}-note`;
  protected readonly describedBy = computed(
    () =>
      [this.error() ? this.errorId : '', this.note() ? this.noteId : '']
        .filter(Boolean)
        .join(' ') || null,
  );

  focus(): void {
    this.control().nativeElement.focus();
  }

  protected onChange(event: Event): void {
    const element = event.target as HTMLInputElement;
    const wanted = element.checked;
    if (this.waits()) {
      element.checked = !wanted;
      this.asked.emit(wanted);
    } else {
      this.checked.set(wanted);
    }
  }
}
