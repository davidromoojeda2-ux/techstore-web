import { booleanAttribute, Component, input, model } from '@angular/core';

/** Encendido o apagado, con el nombre a su izquierda (docs/04: interruptores, no casillas). */
@Component({
  selector: 'ts-switch',
  templateUrl: './switch.html',
  styleUrl: './switch.scss',
})
export class Switch {
  readonly label = input.required<string>();
  readonly checked = model(false);
  readonly disabled = input(false, { transform: booleanAttribute });

  protected onChange(event: Event): void {
    this.checked.set((event.target as HTMLInputElement).checked);
  }
}
