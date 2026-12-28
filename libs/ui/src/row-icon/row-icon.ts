import { Component, input } from '@angular/core';
import { Icon, IconName } from '../icon/icon';

/**
 * El dibujo de una fila: igual en todas las listas, y amarillo solo en la fila elegida, la que lleva
 * `aria-current="true"`. Así el color de la lista queda para los estados (docs/04, «Jerarquía del
 * color»). Es decorativo: el nombre lo dice la fila.
 */
@Component({
  selector: 'ts-row-icon',
  imports: [Icon],
  template: '<ts-icon [name]="name()" />',
  styleUrl: './row-icon.scss',
})
export class RowIcon {
  readonly name = input.required<IconName>();
}
