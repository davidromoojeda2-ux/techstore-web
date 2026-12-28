import { booleanAttribute, Component, input, model, output } from '@angular/core';

/** Encendido o apagado, con el nombre a su izquierda (docs/04: interruptores, no casillas). */
@Component({
  selector: 'ts-switch',
  templateUrl: './switch.html',
  styleUrls: ['./switch.scss', './on-header.scss'],
})
export class Switch {
  readonly label = input.required<string>();
  readonly checked = model(false);
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Solo si algo a la vista ya dice qué es, como el título de una columna. */
  readonly hideLabel = input(false, { transform: booleanAttribute });
  /** Primero hay que confirmar: al tocarlo avisa en `asked` y no cambia hasta que cambie `checked`. */
  readonly waits = input(false, { transform: booleanAttribute });
  readonly asked = output<boolean>();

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
