import { Component, input, output } from '@angular/core';

export interface LevelOption {
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean;
}

let next = 0;

/**
 * Pocas opciones a la vista de las que rige una, como el nivel de acceso a un módulo. Son botones
 * de opción del navegador: Tab entra al grupo y las flechas cambian de opción.
 */
@Component({
  selector: 'ts-level-picker',
  templateUrl: './level-picker.html',
  styleUrl: './level-picker.scss',
})
export class LevelPicker {
  readonly label = input.required<string>();
  readonly options = input.required<readonly LevelOption[]>();
  readonly value = input.required<string>();
  readonly choose = output<string>();

  protected readonly name = `ts-level-${++next}`;
}
